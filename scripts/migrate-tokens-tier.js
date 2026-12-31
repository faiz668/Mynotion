/**
 * 存量 Token 审计与权限分层回填迁移脚本
 *
 * 业务目标：
 * 1. 扫描中心 Notion Token 数据库（微信读书token）中的存量记录；
 * 2. 匹配知行OS 订单记录（商品名称）；
 * 3. 区分版本打标：
 *    - 行动先锋版 -> 版本: '行动先锋版', 允许同步: false
 *    - 超级个体版 -> 版本: '超级个体版', 允许同步: true
 *    - 私享进化版 -> 版本: '私享进化版', 允许同步: true
 *    - 孤儿已使用 Token（未在订单表查到） -> 按超级个体版安全兜底，允许同步: true
 *    - 未使用 Token（used: false） -> 保持为空，发货时动态写入
 * 4. 支持 `--dry-run` 预览与 `--execute` 真实写入。
 */

const fs = require('node:fs')
const path = require('node:path')
const { Client } = require('@notionhq/client')
const { withRetry } = require('../lib/with-retry')

function loadEnvFile(envPath) {
  if (!fs.existsSync(envPath)) return
  const lines = fs.readFileSync(envPath, 'utf8').split('\n')
  for (const line of lines) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith('#')) continue
    const eqIdx = trimmed.indexOf('=')
    if (eqIdx > 0) {
      const key = trimmed.slice(0, eqIdx).trim()
      let val = trimmed.slice(eqIdx + 1).trim()
      if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
        val = val.slice(1, -1)
      }
      if (!process.env[key]) {
        process.env[key] = val
      }
    }
  }
}

loadEnvFile(path.resolve(__dirname, '../.env.production'))
loadEnvFile(path.resolve(__dirname, '../.env.local'))

/**
 * 纯逻辑函数：根据 tokens 与 orders 计算需要更新的操作列表
 * @param {Array<{ id: string, token: string, used: boolean, tier: string|null, syncEnabled: boolean|null }>} tokens
 * @param {Array<{ productLink: string, productName: string }>} orders
 * @returns {Array<{ pageId: string, tier: string, syncEnabled: boolean }>}
 */
function migrateTokensTierLogic(tokens, orders) {
  const updates = []

  for (const t of tokens) {
    // 1. 未使用的 Token 直接跳过，发货时由履约引擎动态打标
    if (!t.used) continue

    const cleanToken = t.token ? String(t.token).trim() : ''

    // 2. 在订单库中根据 Token 字符串匹配订单
    const matchedOrder = orders.find(
      o => o.productLink && cleanToken && o.productLink.includes(cleanToken)
    )

    let targetTier = '超级个体版'
    let targetSyncEnabled = true

    if (matchedOrder) {
      const isPioneer = matchedOrder.productName && matchedOrder.productName.includes('行动先锋')
      const isPremium = matchedOrder.productName && matchedOrder.productName.includes('私享进化')

      if (isPioneer) {
        targetTier = '行动先锋版'
        targetSyncEnabled = false
      } else if (isPremium) {
        targetTier = '私享进化版'
        targetSyncEnabled = true
      } else {
        targetTier = '超级个体版'
        targetSyncEnabled = true
      }
    } else {
      // 3. 孤儿已使用 Token（如早期测试或手动发放），安全兜底赋予超级个体版权限
      targetTier = '超级个体版'
      targetSyncEnabled = true
    }

    // 4. 幂等性防护：若当前记录已有完整且正确的版本和同步权限，则跳过
    if (t.tier === targetTier && t.syncEnabled === targetSyncEnabled) {
      continue
    }

    updates.push({
      pageId: t.id,
      tier: targetTier,
      syncEnabled: targetSyncEnabled
    })
  }

  return updates
}

/**
 * 分页拉取数据库全部页面
 */
async function fetchAllDatabasePages(notion, databaseId) {
  let results = []
  let cursor = undefined

  do {
    const resp = await withRetry(() =>
      notion.databases.query({
        database_id: databaseId,
        start_cursor: cursor,
        page_size: 100
      })
    )
    results = results.concat(resp.results || [])
    cursor = resp.has_more ? resp.next_cursor : undefined
  } while (cursor)

  return results
}

/**
 * 执行迁移主函数
 * @param {Object} [options]
 * @param {boolean} [options.dryRun=true] - 是否预览模式（默认 true）
 * @param {Object} [options.client] - 注入的 Notion 客户端（用于单测）
 */
async function runMigration({ dryRun = true, client } = {}) {
  if (!client && !process.env.NOTION_TOKEN) {
    console.error('[Migration] 错误: 未检测到环境变量 NOTION_TOKEN，请配置后再运行！')
    throw new Error('Missing NOTION_TOKEN environment variable')
  }

  const notion = client || new Client({ auth: process.env.NOTION_TOKEN })
  const tokenDbId = process.env.NOTION_TOKEN_DATABASE_ID || '3874f4cfc8e2807a99d8cf97f07cc0f5'
  const orderDbId = process.env.NOTION_ORDER_DATABASE_ID || process.env.NOTION_DATABASE_ID || '4044f4cfc8e28236a41e818304648b77'

  console.log(`[Migration] 开始拉取 Token 表 (${tokenDbId}) 与 订单表 (${orderDbId})...`)

  const rawTokens = await fetchAllDatabasePages(notion, tokenDbId)
  const tokens = rawTokens.map(p => {
    const token = p.properties?.token?.rich_text?.[0]?.plain_text || ''
    const used = Boolean(p.properties?.['已使用']?.checkbox)
    const tier = p.properties?.['版本']?.select?.name || null
    const syncEnabled = p.properties?.['允许同步']?.checkbox !== undefined ? p.properties?.['允许同步']?.checkbox : null
    return { id: p.id, token, used, tier, syncEnabled }
  })

  const rawOrders = await fetchAllDatabasePages(notion, orderDbId)
  const orders = rawOrders.map(p => {
    const productLink =
      p.properties?.['发送产品链接']?.url ||
      p.properties?.['发送产品链接']?.rich_text?.[0]?.plain_text ||
      p.properties?.productLink?.url ||
      ''
    const productName =
      p.properties?.['商品名称']?.title?.[0]?.plain_text ||
      p.properties?.['商品名称']?.rich_text?.[0]?.plain_text ||
      p.properties?.productName?.title?.[0]?.plain_text ||
      ''
    return { productLink, productName }
  })

  console.log(`[Migration] 扫描完成: ${tokens.length} 个 Token, ${orders.length} 笔订单`)

  const updates = migrateTokensTierLogic(tokens, orders)

  if (dryRun) {
    console.log(`[Migration DRY-RUN] 预览模式: 共发现 ${updates.length} 条待回填记录:`)
    for (const u of updates) {
      console.log(`  - Page: ${u.pageId} -> 版本: ${u.tier}, 允许同步: ${u.syncEnabled}`)
    }
    return { dryRun: true, count: updates.length, updates }
  }

  console.log(`[Migration EXECUTE] 生产执行模式: 开始更新 ${updates.length} 条记录...`)
  let updatedCount = 0

  for (const u of updates) {
    await withRetry(() =>
      notion.pages.update({
        page_id: u.pageId,
        properties: {
          '版本': { select: { name: u.tier } },
          '允许同步': { checkbox: u.syncEnabled }
        }
      })
    )
    updatedCount++
    console.log(`  [${updatedCount}/${updates.length}] Page ${u.pageId} 更新成功`)
  }

  console.log(`[Migration EXECUTE] 全部更新完成，成功回填 ${updatedCount} 条记录`)
  return { dryRun: false, count: updates.length, updates, updatedCount }
}

if (require.main === module) {
  const isExecute = process.argv.includes('--execute')
  runMigration({ dryRun: !isExecute })
    .then(res => {
      console.log('[Migration] 运行结束:', JSON.stringify(res, null, 2))
      process.exit(0)
    })
    .catch(err => {
      console.error('[Migration] 运行失败:', err)
      process.exit(1)
    })
}

module.exports = { migrateTokensTierLogic, runMigration }
