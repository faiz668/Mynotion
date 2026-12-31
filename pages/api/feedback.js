import { Client } from '@notionhq/client'

export const DEFAULT_FEEDBACK_DB_ID = '3d24f4cf-c8e2-8069-a5da-c18db96ddadc'
export const FEEDBACK_BUFFER_KEY = 'feedback:buffered_queue'
export const FEEDBACK_BUFFER_DLQ_KEY = 'feedback:buffered_queue:dlq'
export const MAX_BUFFER_RETRIES = 3
export const DEFAULT_DRAIN_INTERVAL_MS = 350

// 内存滑动窗口限频（单个 IP 5 分钟内最多 3 次）
let rateLimitMap = new Map()

export function resetRateLimit() {
  rateLimitMap.clear()
}

// 支持单测依赖注入 Redis 客户端
let testRedisClient = undefined

export function setRedisClientForTest(client) {
  testRedisClient = client
}

let defaultRedisClient = null

function getRedis() {
  if (testRedisClient !== undefined) {
    return testRedisClient
  }
  if (defaultRedisClient) {
    return defaultRedisClient
  }
  const redisUrl = process.env.REDIS_URL
  if (!redisUrl) {
    return null
  }
  try {
    const Redis = require('ioredis')
    defaultRedisClient = new Redis(redisUrl, {
      maxRetriesPerRequest: 1,
      enableOfflineQueue: false,
      lazyConnect: true,
      retryStrategy(times) {
        if (times > 2) return null
        return Math.min(times * 100, 1000)
      }
    })
    if (defaultRedisClient && typeof defaultRedisClient.on === 'function') {
      defaultRedisClient.on('error', () => {})
    }
    return defaultRedisClient
  } catch (err) {
    console.error('[feedback] 初始化 Redis 失败:', err.message)
    return null
  }
}

/**
 * 判断是否为可重试的 Notion 瞬时故障（429 限频、超时、熔断或 5xx）
 */
export function isTransientNotionError(err) {
  if (!err) return false
  const status = err.status || err.statusCode || err.response?.status
  if (status === 429 || status === 500 || status === 502 || status === 503 || status === 504) {
    return true
  }
  const msg = String(err.message || '').toLowerCase()
  return (
    msg.includes('rate limit') ||
    msg.includes('429') ||
    msg.includes('timeout') ||
    msg.includes('econnreset') ||
    msg.includes('econnrefused') ||
    msg.includes('circuit') ||
    msg.includes('fetch failed')
  )
}

let isDrainingBuffer = false

/**
 * 消费 Redis 缓冲队列并逐个安全回写 Notion
 * 具备毒丸死锁隔离 (DLQ) 与排水平滑流控节流 (drainIntervalMs)
 */
export async function drainFeedbackBuffer(redisInstance, notionInstance, options = {}) {
  if (isDrainingBuffer) return
  isDrainingBuffer = true

  const drainIntervalMs =
    options.drainIntervalMs !== undefined
      ? options.drainIntervalMs
      : DEFAULT_DRAIN_INTERVAL_MS

  try {
    const redis = redisInstance || getRedis()
    if (!redis || typeof redis.lpop !== 'function') return

    const notion =
      notionInstance ||
      new Client({
        auth:
          process.env.NOTION_FEEDBACK_TOKEN ||
          process.env.NOTION_TOKEN ||
          process.env.NOTION_API_KEY
      })

    while (true) {
      const itemJson = await redis.lpop(FEEDBACK_BUFFER_KEY)
      if (!itemJson) break

      let item
      try {
        item = JSON.parse(itemJson)
      } catch {
        continue
      }

      const currentRetries = Number(item.retryCount || 0)

      try {
        await notion.pages.create({
          parent: { database_id: item.databaseId },
          properties: {
            '序号': {
              title: [{ text: { content: String(item.code || '').slice(0, 100) } }]
            },
            '反馈类型': {
              select: { name: item.cleanType }
            },
            '问题/建议': {
              rich_text: [{ text: { content: String(item.cleanContent || '').slice(0, 2000) } }]
            },
            '是否解决': {
              select: { name: '未解决' }
            }
          },
          children: item.children
        })

        // 平滑流控节流：写入成功后等待指定时间间隔，严格贴合 Notion 3 req/s 限制
        if (drainIntervalMs > 0) {
          await new Promise(resolve => setTimeout(resolve, drainIntervalMs))
        }
      } catch (err) {
        const nextRetries = currentRetries + 1
        item.retryCount = nextRetries
        item.lastError = err.message || String(err)

        if (nextRetries >= MAX_BUFFER_RETRIES) {
          // 毒丸死锁隔离：达到最大重试次数，转入死信队列，避免永久阻塞后续正常任务
          console.error(
            `[feedback] 缓冲任务重试达 ${MAX_BUFFER_RETRIES} 次上限，移入死信队列:`,
            item.code
          )
          if (typeof redis.rpush === 'function') {
            await redis.rpush(FEEDBACK_BUFFER_DLQ_KEY, JSON.stringify(item))
          }
          // 毒丸已隔离出主队列，继续消费后续正常任务
          continue
        }

        if (isTransientNotionError(err)) {
          // 瞬态错误（如 429 限频），自增计数后推回主队列头部，退出本轮消费等待下次触发
          if (typeof redis.lpush === 'function') {
            await redis.lpush(FEEDBACK_BUFFER_KEY, JSON.stringify(item))
          }
          break
        } else {
          console.error('[feedback] 放弃不可恢复的非瞬态缓冲项:', err.message)
        }
      }
    }
  } catch (err) {
    console.error('[feedback] 消费缓冲队列异常:', err.message)
  } finally {
    isDrainingBuffer = false
  }
}

function triggerBufferDrainAsync(notionInstance) {
  if (typeof setImmediate === 'function') {
    setImmediate(() => {
      drainFeedbackBuffer(undefined, notionInstance).catch(() => {})
    })
  } else {
    setTimeout(() => {
      drainFeedbackBuffer(undefined, notionInstance).catch(() => {})
    }, 0)
  }
}

/**
 * 意见与问题反馈上报接口
 * POST /api/feedback
 */
export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS')
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization')

  if (req.method === 'OPTIONS') {
    return res.status(200).end()
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ success: false, error: 'Method Not Allowed' })
  }

  // 1. 参数合法性校验（纯同步检查前置，避免手滑输入不合法内容白白消耗限频配额）
  const { type, content, feedbackCode, diagnostics } = req.body || {}
  const cleanContent = typeof content === 'string' ? content.trim().slice(0, 2000) : ''

  if (cleanContent.length < 5) {
    return res.status(400).json({
      success: false,
      error: '反馈内容至少需要 5 个字符，请详细描述您的问题或建议'
    })
  }

  const cleanType = type === 'bug' ? 'bug' : '建议'
  const code =
    feedbackCode ||
    `#FB-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${Math.random().toString(16).slice(2, 6).toUpperCase()}`

  // 2. Notion 凭据与数据库获取（优先支持 NOTION_FEEDBACK_TOKEN）
  const notionToken =
    process.env.NOTION_FEEDBACK_TOKEN ||
    process.env.NOTION_TOKEN ||
    process.env.NOTION_API_KEY

  if (!notionToken) {
    console.error('[feedback] NOTION_TOKEN 未配置')
    return res.status(500).json({
      success: false,
      error: '服务端未配置 Notion 写入凭据'
    })
  }

  const databaseId = process.env.NOTION_FEEDBACK_DB_ID || DEFAULT_FEEDBACK_DB_ID

  // 3. IP 速率限制保护（优先提取 Nginx 反代物理真实 IP，封死伪造头绕过与 TOCTOU 穿透）
  const clientIp =
    (req.headers['x-real-ip'] && String(req.headers['x-real-ip']).trim()) ||
    (req.headers['x-forwarded-for'] && String(req.headers['x-forwarded-for']).split(',').pop().trim()) ||
    req.socket?.remoteAddress ||
    'unknown'
  const now = Date.now()
  const windowMs = 5 * 60 * 1000

  // 内存 Map 容量防膨胀清理
  if (rateLimitMap.size > 500) {
    for (const [ip, list] of rateLimitMap.entries()) {
      const active = list.filter(t => now - t < windowMs)
      if (active.length === 0) {
        rateLimitMap.delete(ip)
      } else {
        rateLimitMap.set(ip, active)
      }
    }
  }

  const timestamps = (rateLimitMap.get(clientIp) || []).filter(t => now - t < windowMs)

  if (timestamps.length >= 3) {
    return res.status(429).json({
      success: false,
      error: 'Too many requests. 提交过于频繁，请 5 分钟后再试'
    })
  }

  // 关键修复：合法请求在进入任何异步操作前立即记录时间戳，彻底阻止并发请求穿透
  rateLimitMap.set(clientIp, [...timestamps, now])

  // 4. 组装正文 Blocks（包含宿主域名，并对超长 URL 防御性截断至 1500 字符以内）
  const children = [
    {
      object: 'block',
      type: 'callout',
      callout: {
        rich_text: [
          {
            text: {
              content: `提交时间: ${new Date().toISOString()} · 扩展版本: v${diagnostics?.extensionVersion || '未知'}`
            }
          }
        ],
        icon: { emoji: 'ℹ️' }
      }
    }
  ]

  if (diagnostics) {
    const rawDomainOrUrl = diagnostics.currentDomain || diagnostics.currentUrl
    if (rawDomainOrUrl) {
      const domainOrUrl = String(rawDomainOrUrl).slice(0, 1500)
      children.push({
        object: 'block',
        type: 'bulleted_list_item',
        bulleted_list_item: {
          rich_text: [
            {
              text: {
                content: `宿主页面: ${domainOrUrl}`
              }
            }
          ]
        }
      })
    }

    if (diagnostics.browser || diagnostics.os) {
      children.push({
        object: 'block',
        type: 'bulleted_list_item',
        bulleted_list_item: {
          rich_text: [
            {
              text: {
                content: `运行环境: ${diagnostics.browser || '未知'} / ${diagnostics.os || '未知'}`
              }
            }
          ]
        }
      })
    }

    if (diagnostics.screenResolution) {
      children.push({
        object: 'block',
        type: 'bulleted_list_item',
        bulleted_list_item: {
          rich_text: [
            {
              text: {
                content: `屏幕分辨率: ${diagnostics.screenResolution}`
              }
            }
          ]
        }
      })
    }

    if (diagnostics.language) {
      children.push({
        object: 'block',
        type: 'bulleted_list_item',
        bulleted_list_item: {
          rich_text: [
            {
              text: {
                content: `界面语言: ${diagnostics.language}`
              }
            }
          ]
        }
      })
    }

    if (diagnostics.userCode || diagnostics.licenseStatus) {
      children.push({
        object: 'block',
        type: 'bulleted_list_item',
        bulleted_list_item: {
          rich_text: [
            {
              text: {
                content: `用户状态: ${diagnostics.userCode || '未绑定'} (${diagnostics.licenseStatus || 'unactivated'})`
              }
            }
          ]
        }
      })
    }
  }

  // 5. 写入 Notion 与 Redis 缓冲兜底
  try {
    const notion = new Client({ auth: notionToken })
    const page = await notion.pages.create({
      parent: { database_id: databaseId },
      properties: {
        '序号': {
          title: [{ text: { content: String(code).slice(0, 100) } }]
        },
        '反馈类型': {
          select: { name: cleanType }
        },
        '问题/建议': {
          rich_text: [{ text: { content: cleanContent.slice(0, 2000) } }]
        },
        '是否解决': {
          select: { name: '未解决' }
        }
      },
      children
    })

    // 成功直写后，顺带异步唤醒消费可能积压的 Redis 缓冲任务
    triggerBufferDrainAsync(notion)

    return res.status(200).json({
      success: true,
      feedbackCode: code,
      pageId: page.id
    })
  } catch (err) {
    console.error('[feedback] 写入 Notion 异常:', err.message || err)

    // 遇 429 限额或网络短融故障时，若 Redis 可用，无损缓冲到 Redis 队列
    const redis = getRedis()
    if (redis && typeof redis.rpush === 'function' && isTransientNotionError(err)) {
      try {
        const itemPayload = JSON.stringify({
          databaseId,
          code,
          cleanType,
          cleanContent,
          children,
          clientIp,
          createdAt: now,
          retryCount: 0
        })
        await redis.rpush(FEEDBACK_BUFFER_KEY, itemPayload)
        return res.status(200).json({
          success: true,
          feedbackCode: code,
          buffered: true,
          message: '反馈已加入缓冲队列，将在服务恢复后自动同步至 Notion'
        })
      } catch (redisErr) {
        console.error('[feedback] Redis 缓冲写入失败:', redisErr.message)
      }
    }

    return res.status(500).json({
      success: false,
      error: '内部服务异常，写入反馈失败，请稍后重试'
    })
  }
}
