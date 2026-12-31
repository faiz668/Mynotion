import handler, {
  resetRateLimit,
  setRedisClientForTest,
  drainFeedbackBuffer,
  FEEDBACK_BUFFER_KEY,
  FEEDBACK_BUFFER_DLQ_KEY,
  MAX_BUFFER_RETRIES,
  DEFAULT_DRAIN_INTERVAL_MS
} from '@/pages/api/feedback'
import { Client } from '@notionhq/client'

jest.mock('@notionhq/client', () => {
  const mPages = {
    create: jest.fn()
  }
  return {
    Client: jest.fn(() => ({
      pages: mPages
    }))
  }
})

describe('POST /api/feedback', () => {
  let req, res
  let mockPagesCreate

  beforeEach(() => {
    if (resetRateLimit) {
      resetRateLimit()
    }
    if (setRedisClientForTest) {
      setRedisClientForTest(null)
    }
    const notionInstance = new Client()
    mockPagesCreate = notionInstance.pages.create
    mockPagesCreate.mockReset()

    req = {
      method: 'POST',
      headers: {
        'x-forwarded-for': '127.0.0.1'
      },
      socket: {
        remoteAddress: '127.0.0.1'
      },
      body: {
        type: '建议',
        content: '希望增加批量导出与自定义标签功能',
        feedbackCode: '#FB-20260907-TEST',
        diagnostics: {
          extensionVersion: '2.0.0',
          browser: 'Chrome 128.0.0.0',
          os: 'Windows',
          screenResolution: '1920x1080 (1x)',
          language: 'zh-CN',
          userCode: 'ONE-A1B2C3',
          licenseStatus: 'permanent_pro'
        }
      }
    }

    res = {
      setHeader: jest.fn(),
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis(),
      end: jest.fn().mockReturnThis()
    }

    jest.clearAllMocks()
  })

  it('handles OPTIONS preflight with CORS headers', async () => {
    req.method = 'OPTIONS'
    await handler(req, res)
    expect(res.setHeader).toHaveBeenCalledWith('Access-Control-Allow-Origin', '*')
    expect(res.setHeader).toHaveBeenCalledWith('Access-Control-Allow-Methods', 'POST, OPTIONS')
    expect(res.setHeader).toHaveBeenCalledWith('Access-Control-Allow-Headers', 'Content-Type, Authorization')
    expect(res.status).toHaveBeenCalledWith(200)
    expect(res.end).toHaveBeenCalled()
  })

  it('rejects non-POST methods with 405 Method Not Allowed', async () => {
    req.method = 'GET'
    await handler(req, res)
    expect(res.status).toHaveBeenCalledWith(405)
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: false,
        error: 'Method Not Allowed'
      })
    )
  })

  it('rejects payload with content less than 5 characters', async () => {
    req.body.content = 'hi'
    await handler(req, res)
    expect(res.status).toHaveBeenCalledWith(400)
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: false
      })
    )
  })

  it('does not deduct rate limit quota if input validation fails (<5 characters)', async () => {
    // 连续输入 3 次错误字符（<5 字符）
    req.body.content = 'err'
    await handler(req, res)
    await handler(req, res)
    await handler(req, res)

    // 第 4 次提交合法内容，应当正常通过而不是被误判 429
    req.body.content = '合法且超过五个字符的建议'
    mockPagesCreate.mockResolvedValueOnce({ id: 'valid-page' })
    await handler(req, res)

    expect(res.status).toHaveBeenCalledWith(200)
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: true
      })
    )
  })

  it('successfully creates a page in Notion feedback database', async () => {
    mockPagesCreate.mockResolvedValueOnce({ id: 'page-feedback-12345' })

    await handler(req, res)

    expect(mockPagesCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        parent: {
          database_id: expect.stringMatching(/3d24f4cf-?c8e2-?8069-?a5da-?c18db96ddadc/)
        },
        properties: expect.objectContaining({
          '序号': {
            title: [{ text: { content: '#FB-20260907-TEST' } }]
          },
          '反馈类型': {
            select: { name: '建议' }
          },
          '问题/建议': {
            rich_text: [{ text: { content: '希望增加批量导出与自定义标签功能' } }]
          },
          '是否解决': {
            select: { name: '未解决' }
          }
        })
      })
    )

    expect(res.status).toHaveBeenCalledWith(200)
    expect(res.json).toHaveBeenCalledWith({
      success: true,
      feedbackCode: '#FB-20260907-TEST',
      pageId: 'page-feedback-12345'
    })
  })

  it('supports "bug" feedback type', async () => {
    req.body.type = 'bug'
    mockPagesCreate.mockResolvedValueOnce({ id: 'page-feedback-bug-6789' })

    await handler(req, res)

    expect(mockPagesCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        properties: expect.objectContaining({
          '反馈类型': {
            select: { name: 'bug' }
          }
        })
      })
    )
    expect(res.status).toHaveBeenCalledWith(200)
  })

  it('handles sequential rate limiting after exceeding limit within window', async () => {
    mockPagesCreate.mockResolvedValue({ id: 'page-id' })

    // 连续调用 3 次
    await handler(req, res)
    await handler(req, res)
    await handler(req, res)

    // 第 4 次应该被限频
    await handler(req, res)
    expect(res.status).toHaveBeenCalledWith(429)
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: false,
        error: expect.stringMatching(/Too many requests|频率限制/)
      })
    )
  })

  it('prevents TOCTOU concurrent request burst from bypassing rate limit', async () => {
    mockPagesCreate.mockImplementation(
      () => new Promise(resolve => setTimeout(() => resolve({ id: 'page-delay' }), 50))
    )

    const responses = Array.from({ length: 5 }, () => ({
      setHeader: jest.fn(),
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis(),
      end: jest.fn().mockReturnThis()
    }))

    await Promise.all(
      responses.map(mockRes => handler({ ...req }, mockRes))
    )

    const statusCodes = responses.map(r => r.status.mock.calls[0][0])
    const successCount = statusCodes.filter(c => c === 200).length
    const rateLimitedCount = statusCodes.filter(c => c === 429).length

    expect(successCount).toBe(3)
    expect(rateLimitedCount).toBe(2)
  })

  it('prefers x-real-ip over spoofed x-forwarded-for to prevent rate limit bypass', async () => {
    // 模拟同一真实客户端 (x-real-ip: 198.51.100.24)，但每次发送伪造的 x-forwarded-for
    for (let i = 0; i < 3; i++) {
      const spoofReq = {
        method: 'POST',
        headers: {
          'x-real-ip': '198.51.100.24',
          'x-forwarded-for': `10.0.0.${i}, 198.51.100.24`
        },
        socket: { remoteAddress: '127.0.0.1' },
        body: {
          type: '建议',
          content: `测试内容防伪造 ${i + 1}`,
          feedbackCode: `#FB-SPOOF-${i}`
        }
      }
      const spoofRes = {
        setHeader: jest.fn(),
        status: jest.fn().mockReturnThis(),
        json: jest.fn().mockReturnThis(),
        end: jest.fn().mockReturnThis()
      }
      mockPagesCreate.mockResolvedValueOnce({ id: `page-spoof-${i}` })
      await handler(spoofReq, spoofRes)
      expect(spoofRes.status).toHaveBeenCalledWith(200)
    }

    // 第 4 次请求再次伪造新的 x-forwarded-for，但真实 IP 仍为 198.51.100.24
    const fourthReq = {
      method: 'POST',
      headers: {
        'x-real-ip': '198.51.100.24',
        'x-forwarded-for': '10.0.0.99, 198.51.100.24'
      },
      socket: { remoteAddress: '127.0.0.1' },
      body: {
        type: '建议',
        content: '试图通过伪造头部绕过限频的第4次请求',
        feedbackCode: '#FB-SPOOF-4'
      }
    }
    const fourthRes = {
      setHeader: jest.fn(),
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis(),
      end: jest.fn().mockReturnThis()
    }

    await handler(fourthReq, fourthRes)

    expect(fourthRes.status).toHaveBeenCalledWith(429)
    expect(fourthRes.json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: false,
        error: expect.stringMatching(/Too many requests|频繁/)
      })
    )
  })

  it('buffers feedback into Redis when Notion encounters 429 rate limit', async () => {
    const mockRedis = {
      rpush: jest.fn().mockResolvedValue(1),
      lpop: jest.fn().mockResolvedValue(null),
      lpush: jest.fn().mockResolvedValue(1)
    }
    setRedisClientForTest(mockRedis)

    const rateLimitError = new Error('Notion API rate limit exceeded')
    rateLimitError.status = 429
    mockPagesCreate.mockRejectedValueOnce(rateLimitError)

    await handler(req, res)

    expect(mockRedis.rpush).toHaveBeenCalledWith(
      FEEDBACK_BUFFER_KEY || 'feedback:buffered_queue',
      expect.stringContaining('#FB-20260907-TEST')
    )
    expect(res.status).toHaveBeenCalledWith(200)
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: true,
        feedbackCode: '#FB-20260907-TEST',
        buffered: true
      })
    )
  })

  it('buffers feedback into Redis when Notion encounters timeout or network error', async () => {
    const mockRedis = {
      rpush: jest.fn().mockResolvedValue(1),
      lpop: jest.fn().mockResolvedValue(null),
      lpush: jest.fn().mockResolvedValue(1)
    }
    setRedisClientForTest(mockRedis)

    const timeoutError = new Error('Notion API connection timeout')
    mockPagesCreate.mockRejectedValueOnce(timeoutError)

    await handler(req, res)

    expect(mockRedis.rpush).toHaveBeenCalledWith(
      FEEDBACK_BUFFER_KEY || 'feedback:buffered_queue',
      expect.stringContaining('#FB-20260907-TEST')
    )
    expect(res.status).toHaveBeenCalledWith(200)
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: true,
        buffered: true
      })
    )
  })

  it('drains buffered feedback from Redis and creates Notion pages', async () => {
    const item = {
      databaseId: '3d24f4cf-c8e2-8069-a5da-c18db96ddadc',
      code: '#FB-BUFFERED-01',
      cleanType: '建议',
      cleanContent: '缓存在 Redis 中的建议内容',
      children: []
    }
    const mockRedis = {
      lpop: jest.fn()
        .mockResolvedValueOnce(JSON.stringify(item))
        .mockResolvedValueOnce(null),
      lpush: jest.fn(),
      rpush: jest.fn()
    }
    const mockNotion = {
      pages: {
        create: jest.fn().mockResolvedValueOnce({ id: 'drained-page-id' })
      }
    }

    await drainFeedbackBuffer(mockRedis, mockNotion, { drainIntervalMs: 0 })

    expect(mockNotion.pages.create).toHaveBeenCalledWith(
      expect.objectContaining({
        properties: expect.objectContaining({
          '序号': { title: [{ text: { content: '#FB-BUFFERED-01' } }] }
        })
      })
    )
    expect(mockRedis.lpush).not.toHaveBeenCalled()
  })

  it('pushes item back to Redis when draining encounters 429 rate limit below retry limit', async () => {
    const item = {
      databaseId: '3d24f4cf-c8e2-8069-a5da-c18db96ddadc',
      code: '#FB-BUFFERED-02',
      cleanType: 'bug',
      cleanContent: '缓冲队列遇 429 回退',
      children: [],
      retryCount: 1
    }
    const itemStr = JSON.stringify(item)
    const mockRedis = {
      lpop: jest.fn().mockResolvedValueOnce(itemStr).mockResolvedValueOnce(null),
      lpush: jest.fn().mockResolvedValue(1),
      rpush: jest.fn().mockResolvedValue(1)
    }
    const rateLimitError = new Error('Rate limit')
    rateLimitError.status = 429
    const mockNotion = {
      pages: {
        create: jest.fn().mockRejectedValueOnce(rateLimitError)
      }
    }

    await drainFeedbackBuffer(mockRedis, mockNotion, { drainIntervalMs: 0 })

    expect(mockRedis.lpush).toHaveBeenCalledWith(
      FEEDBACK_BUFFER_KEY || 'feedback:buffered_queue',
      expect.stringContaining('"retryCount":2')
    )
    expect(mockRedis.rpush).not.toHaveBeenCalled()
  })

  it('routes poison pill item to DLQ after exceeding MAX_BUFFER_RETRIES without blocking subsequent items', async () => {
    // 第 1 条是已经重试 2 次的“毒丸”任务
    const poisonItem = {
      databaseId: '3d24f4cf-c8e2-8069-a5da-c18db96ddadc',
      code: '#FB-POISON',
      cleanType: 'bug',
      cleanContent: '反复报错的毒丸数据',
      children: [],
      retryCount: 2
    }
    // 第 2 条是正常的待同步任务
    const normalItem = {
      databaseId: '3d24f4cf-c8e2-8069-a5da-c18db96ddadc',
      code: '#FB-NORMAL',
      cleanType: '建议',
      cleanContent: '正常的后续反馈任务',
      children: []
    }

    const mockRedis = {
      lpop: jest.fn()
        .mockResolvedValueOnce(JSON.stringify(poisonItem))
        .mockResolvedValueOnce(JSON.stringify(normalItem))
        .mockResolvedValueOnce(null),
      lpush: jest.fn(),
      rpush: jest.fn().mockResolvedValue(1)
    }

    const mockNotion = {
      pages: {
        create: jest.fn()
          .mockRejectedValueOnce(new Error('Persistent Notion 500'))
          .mockResolvedValueOnce({ id: 'normal-page-id' })
      }
    }

    await drainFeedbackBuffer(mockRedis, mockNotion, { drainIntervalMs: 0 })

    // 毒丸任务达 3 次上限，转入 DLQ 死信队列，不推回主队头
    expect(mockRedis.rpush).toHaveBeenCalledWith(
      FEEDBACK_BUFFER_DLQ_KEY || 'feedback:buffered_queue:dlq',
      expect.stringContaining('#FB-POISON')
    )
    expect(mockRedis.lpush).not.toHaveBeenCalled()

    // 后续正常任务未被队头阻塞，成功同步写入 Notion
    expect(mockNotion.pages.create).toHaveBeenCalledWith(
      expect.objectContaining({
        properties: expect.objectContaining({
          '序号': { title: [{ text: { content: '#FB-NORMAL' } }] }
        })
      })
    )
  })

  it('enforces pacing delay between consecutive items during buffer drain to avoid 429', async () => {
    const item1 = {
      databaseId: '3d24f4cf-c8e2-8069-a5da-c18db96ddadc',
      code: '#FB-PACING-01',
      cleanType: '建议',
      cleanContent: '测试流控间隔1',
      children: []
    }
    const item2 = {
      databaseId: '3d24f4cf-c8e2-8069-a5da-c18db96ddadc',
      code: '#FB-PACING-02',
      cleanType: '建议',
      cleanContent: '测试流控间隔2',
      children: []
    }

    const mockRedis = {
      lpop: jest.fn()
        .mockResolvedValueOnce(JSON.stringify(item1))
        .mockResolvedValueOnce(JSON.stringify(item2))
        .mockResolvedValueOnce(null),
      lpush: jest.fn(),
      rpush: jest.fn()
    }

    const callTimestamps = []
    const mockNotion = {
      pages: {
        create: jest.fn().mockImplementation(async () => {
          callTimestamps.push(Date.now())
          return { id: 'pacing-page-id' }
        })
      }
    }

    // 设置 60ms 流控间隔进行测试
    const testInterval = 60
    await drainFeedbackBuffer(mockRedis, mockNotion, { drainIntervalMs: testInterval })

    expect(callTimestamps.length).toBe(2)
    const elapsed = callTimestamps[1] - callTimestamps[0]
    expect(elapsed).toBeGreaterThanOrEqual(testInterval - 10)
  })

  it('includes currentDomain / currentUrl in diagnostics children blocks and truncates overlong URLs', async () => {
    const overlongUrl = 'https://example.com/' + 'a'.repeat(2500)
    req.body.diagnostics.currentDomain = 'github.com'
    req.body.diagnostics.currentUrl = overlongUrl
    mockPagesCreate.mockResolvedValueOnce({ id: 'page-with-domain' })

    await handler(req, res)

    expect(mockPagesCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        children: expect.arrayContaining([
          expect.objectContaining({
            type: 'bulleted_list_item',
            bulleted_list_item: expect.objectContaining({
              rich_text: [
                expect.objectContaining({
                  text: { content: expect.stringContaining('github.com') }
                })
              ]
            })
          })
        ])
      })
    )

    // 验证截断生效：传入的 2500 字符超长 URL 被防御性截断在 1500 字符以内
    const callArg = mockPagesCreate.mock.calls[0][0]
    const domainBlock = callArg.children.find(c =>
      c.bulleted_list_item?.rich_text[0]?.text?.content?.startsWith('宿主页面:')
    )
    expect(domainBlock).toBeDefined()
    expect(domainBlock.bulleted_list_item.rich_text[0].text.content.length).toBeLessThanOrEqual(1600)
  })

  it('truncates cleanContent to 2000 characters at input entry', async () => {
    const hugeContent = 'A'.repeat(3500)
    req.body.content = hugeContent

    const mockRedis = {
      rpush: jest.fn().mockResolvedValue(1),
      lpop: jest.fn().mockResolvedValue(null)
    }
    setRedisClientForTest(mockRedis)

    const rateLimitError = new Error('Notion API rate limit exceeded')
    rateLimitError.status = 429
    mockPagesCreate.mockRejectedValueOnce(rateLimitError)

    await handler(req, res)

    expect(res.status).toHaveBeenCalledWith(200)
    expect(mockRedis.rpush).toHaveBeenCalledTimes(1)
    const pushedData = JSON.parse(mockRedis.rpush.mock.calls[0][1])
    expect(pushedData.cleanContent.length).toBe(2000)
    expect(pushedData.cleanContent).toBe('A'.repeat(2000))
  })

  it('handles Notion API failure gracefully with 500 when Redis is unavailable', async () => {
    setRedisClientForTest(null)
    mockPagesCreate.mockRejectedValueOnce(new Error('Notion API connection timeout'))

    await handler(req, res)

    expect(res.status).toHaveBeenCalledWith(500)
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: false
      })
    )
  })
})
