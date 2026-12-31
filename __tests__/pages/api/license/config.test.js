import handler from '@/pages/api/license/config'
import {
  setRuntimeConfig,
  clearRuntimeConfig,
  getLedgerConfigAsync,
  resetLedgerStateForTest
} from '@/lib/notion-clipper-ledger'

describe('/api/license/config Admin Dynamic Config API', () => {
  const originalEnv = process.env

  beforeEach(() => {
    process.env = { ...originalEnv }
    process.env.ADMIN_API_SECRET = 'test-secret-token'
    process.env.NOTION_API_PROXY_TOKEN = 'test-proxy-token'
    process.env.CLIPPER_PRICE_CNY = '269'
    process.env.CLIPPER_PRICE_MONTH_CNY = '29'
    resetLedgerStateForTest()
  })

  afterAll(() => {
    process.env = originalEnv
  })

  function createMockRes() {
    const res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis(),
      setHeader: jest.fn().mockReturnThis(),
      end: jest.fn().mockReturnThis()
    }
    return res
  }

  it('handles CORS OPTIONS preflight', async () => {
    const req = { method: 'OPTIONS', headers: {} }
    const res = createMockRes()

    await handler(req, res)
    expect(res.status).toHaveBeenCalledWith(200)
    expect(res.end).toHaveBeenCalled()
  })

  it('allows public GET /api/license/config to query active dynamic config', async () => {
    const req = { method: 'GET', headers: {} }
    const res = createMockRes()

    await handler(req, res)
    expect(res.status).toHaveBeenCalledWith(200)
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        ok: true,
        active_config: expect.objectContaining({
          priceCny: 269,
          priceMonthCny: 29
        })
      })
    )
  })

  it('blocks POST /api/license/config when Authorization token is missing or invalid', async () => {
    const req = {
      method: 'POST',
      headers: { authorization: 'Bearer wrong-token' },
      body: { priceCny: 99 }
    }
    const res = createMockRes()

    await handler(req, res)
    expect(res.status).toHaveBeenCalledWith(401)
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        ok: false,
        error: expect.stringMatching(/未授权|Unauthorized/i)
      })
    )
  })

  it('allows authorized POST /api/license/config to hot-update Redis config', async () => {
    const req = {
      method: 'POST',
      headers: { authorization: 'Bearer test-secret-token' },
      body: {
        priceCny: 99,
        priceMonthCny: 19,
        commissionRate: 0.5
      }
    }
    const res = createMockRes()

    await handler(req, res)
    expect(res.status).toHaveBeenCalledWith(200)
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        ok: true,
        message: expect.stringMatching(/更新成功/i),
        active_config: expect.objectContaining({
          priceCny: 99,
          priceMonthCny: 19,
          commissionRate: 0.5
        })
      })
    )

    const updated = await getLedgerConfigAsync()
    expect(updated.priceCny).toBe(99)
    expect(updated.priceMonthCny).toBe(19)
    expect(updated.commissionRate).toBe(0.5)
  })

  it('allows authorized DELETE /api/license/config to clear runtime override', async () => {
    await setRuntimeConfig({ priceCny: 88 })

    const req = {
      method: 'DELETE',
      headers: { authorization: 'Bearer test-proxy-token' }
    }
    const res = createMockRes()

    await handler(req, res)
    expect(res.status).toHaveBeenCalledWith(200)
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        ok: true,
        message: expect.stringMatching(/已重置/i)
      })
    )

    const restored = await getLedgerConfigAsync()
    expect(restored.priceCny).toBe(269)
  })
})
