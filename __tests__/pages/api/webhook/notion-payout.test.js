import handler from '@/pages/api/webhook/notion-payout'
import { getNotionClient, setLedgerCache } from '@/lib/notion-clipper-ledger'
import { redisClient } from '@/lib/cache/redis_cache'

jest.mock('@/lib/notion-clipper-ledger', () => ({
  getNotionClient: jest.fn(),
  setLedgerCache: jest.fn()
}))

jest.mock('@/lib/cache/redis_cache', () => ({
  redisClient: {
    get: jest.fn(),
    set: jest.fn().mockResolvedValue('OK'),
    del: jest.fn().mockResolvedValue(1)
  }
}))

describe('POST /api/webhook/notion-payout', () => {
  let mockRetrieve, mockUpdate, mockNotionClient

  beforeEach(() => {
    jest.clearAllMocks()
    process.env.NOTION_PAYOUT_WEBHOOK_SECRET = 'test_secret_123'
    mockRetrieve = jest.fn()
    mockUpdate = jest.fn().mockResolvedValue({})
    mockNotionClient = {
      pages: {
        retrieve: mockRetrieve,
        update: mockUpdate
      }
    }
    getNotionClient.mockReturnValue(mockNotionClient)
  })

  it('should reject non-POST requests with 405', async () => {
    const req = { method: 'GET', query: { secret: 'test_secret_123' } }
    const res = { status: jest.fn().mockReturnThis(), json: jest.fn() }

    await handler(req, res)

    expect(res.status).toHaveBeenCalledWith(405)
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ ok: false, error: 'Method Not Allowed' }))
  })

  it('should reject unauthorized secret with 401', async () => {
    const req = {
      method: 'POST',
      query: { secret: 'wrong_secret' },
      headers: {},
      body: { data: { id: 'page_123' } }
    }
    const res = { status: jest.fn().mockReturnThis(), json: jest.fn() }

    await handler(req, res)

    expect(res.status).toHaveBeenCalledWith(401)
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ ok: false, error: 'Unauthorized' }))
  })

  it('should accept secret from header x-notion-webhook-secret', async () => {
    mockRetrieve.mockResolvedValueOnce({
      id: 'page_123',
      properties: {
        提现状态: { select: { name: '已打款' } },
        申请提现金额: { number: 50.0 },
        返佣余额: { number: 120.0 }
      }
    })

    const req = {
      method: 'POST',
      query: {},
      headers: { 'x-notion-webhook-secret': 'test_secret_123' },
      body: { data: { id: 'page_123' } }
    }
    const res = { status: jest.fn().mockReturnThis(), json: jest.fn() }

    await handler(req, res)

    expect(res.status).toHaveBeenCalledWith(200)
    expect(mockUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        page_id: 'page_123',
        properties: {
          申请提现金额: { number: 0 }
        }
      })
    )
  })

  it('should reject missing pageId with 400', async () => {
    const req = {
      method: 'POST',
      query: { secret: 'test_secret_123' },
      headers: {},
      body: {}
    }
    const res = { status: jest.fn().mockReturnThis(), json: jest.fn() }

    await handler(req, res)

    expect(res.status).toHaveBeenCalledWith(400)
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ ok: false, error: expect.stringContaining('pageId') }))
  })

  it('should deduct commission and clear withdraw amount when status is 已打款', async () => {
    mockRetrieve.mockResolvedValueOnce({
      id: 'page_123',
      properties: {
        提现状态: { select: { name: '已打款' } },
        申请提现金额: { number: 100.0 },
        返佣余额: { number: 150.0 },
        Notion用户ID: { rich_text: [{ plain_text: 'user_uuid_123' }] },
        专属码: { title: [{ plain_text: 'ONE-AAAAAA11' }] }
      }
    })

    const req = {
      method: 'POST',
      query: { secret: 'test_secret_123' },
      headers: {},
      body: { data: { id: 'page_123' } }
    }
    const res = { status: jest.fn().mockReturnThis(), json: jest.fn() }

    await handler(req, res)

    expect(mockUpdate).toHaveBeenCalledWith({
      page_id: 'page_123',
      properties: {
        申请提现金额: { number: 0 }
      }
    })
    expect(setLedgerCache).toHaveBeenCalledWith('clipper:user:user_uuid_123', null)
    expect(setLedgerCache).toHaveBeenCalledWith('clipper:code:ONE-AAAAAA11', null)
    expect(res.status).toHaveBeenCalledWith(200)
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ ok: true, clearedAmount: 100.0 }))
  })

  it('should restore balance and clear withdraw amount when status is 已拒绝', async () => {
    mockRetrieve.mockResolvedValueOnce({
      id: 'page_123',
      properties: {
        提现状态: { select: { name: '已拒绝' } },
        申请提现金额: { number: 100.0 },
        返佣余额: { number: 50.0 },
        Notion用户ID: { rich_text: [{ plain_text: 'user_uuid_123' }] },
        专属码: { title: [{ plain_text: 'ONE-AAAAAA11' }] }
      }
    })

    const req = {
      method: 'POST',
      query: { secret: 'test_secret_123' },
      headers: {},
      body: { data: { id: 'page_123' } }
    }
    const res = { status: jest.fn().mockReturnThis(), json: jest.fn() }

    await handler(req, res)

    expect(mockUpdate).toHaveBeenCalledWith({
      page_id: 'page_123',
      properties: {
        返佣余额: { number: 150.0 },
        申请提现金额: { number: 0 }
      }
    })
    expect(setLedgerCache).toHaveBeenCalledWith('clipper:user:user_uuid_123', null)
    expect(setLedgerCache).toHaveBeenCalledWith('clipper:code:ONE-AAAAAA11', null)
    expect(res.status).toHaveBeenCalledWith(200)
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ ok: true, restoredBalance: 150.0 }))
  })

  it('should be idempotent and ignore if withdraw amount is 0', async () => {
    mockRetrieve.mockResolvedValueOnce({
      id: 'page_123',
      properties: {
        提现状态: { select: { name: '已打款' } },
        申请提现金额: { number: 0 },
        返佣余额: { number: 50.0 }
      }
    })

    const req = {
      method: 'POST',
      query: { secret: 'test_secret_123' },
      headers: {},
      body: { data: { id: 'page_123' } }
    }
    const res = { status: jest.fn().mockReturnThis(), json: jest.fn() }

    await handler(req, res)

    expect(mockUpdate).not.toHaveBeenCalled()
    expect(res.status).toHaveBeenCalledWith(200)
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ ok: true, message: expect.stringContaining('无需核销') }))
  })

  it('should be idempotent and ignore if status is not 已打款', async () => {
    mockRetrieve.mockResolvedValueOnce({
      id: 'page_123',
      properties: {
        提现状态: { select: { name: '待打款' } },
        申请提现金额: { number: 100.0 },
        返佣余额: { number: 150.0 }
      }
    })

    const req = {
      method: 'POST',
      query: { secret: 'test_secret_123' },
      headers: {},
      body: { data: { id: 'page_123' } }
    }
    const res = { status: jest.fn().mockReturnThis(), json: jest.fn() }

    await handler(req, res)

    expect(mockUpdate).not.toHaveBeenCalled()
    expect(res.status).toHaveBeenCalledWith(200)
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ ok: true, message: expect.stringContaining('无需核销') }))
  })

  it('should handle server/notion errors gracefully with 500', async () => {
    mockRetrieve.mockRejectedValueOnce(new Error('Notion API connection timeout'))

    const req = {
      method: 'POST',
      query: { secret: 'test_secret_123' },
      headers: {},
      body: { data: { id: 'page_123' } }
    }
    const res = { status: jest.fn().mockReturnThis(), json: jest.fn() }

    await handler(req, res)

    expect(res.status).toHaveBeenCalledWith(500)
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ ok: false, error: expect.stringContaining('timeout') }))
  })
})
