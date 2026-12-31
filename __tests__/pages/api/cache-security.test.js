import handler from '@/pages/api/cache'
import { cleanCache } from '@/lib/cache/local_file_cache'

jest.mock('@/lib/cache/local_file_cache', () => ({
  cleanCache: jest.fn()
}))

describe('SEC-01: /api/cache Security & Fail-Closed Guard', () => {
  const originalEnv = process.env

  beforeEach(() => {
    jest.clearAllMocks()
    process.env = { ...originalEnv }
    delete process.env.CACHE_REVALIDATION_TOKEN
    delete process.env.REVALIDATION_TOKEN
  })

  afterAll(() => {
    process.env = originalEnv
  })

  test('returns 503 when REVALIDATION_TOKEN is not configured in environment (Fail-Closed)', async () => {
    const req = {
      method: 'POST',
      headers: {}
    }
    const res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn()
    }

    await handler(req, res)
    expect(res.status).toHaveBeenCalledWith(503)
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ status: 'error', message: expect.stringContaining('Token not configured') })
    )
    expect(cleanCache).not.toHaveBeenCalled()
  })

  test('returns 401 when token does not match', async () => {
    process.env.REVALIDATION_TOKEN = 'secret-token-12345'
    const req = {
      method: 'POST',
      headers: { authorization: 'Bearer wrong-token' }
    }
    const res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn()
    }

    await handler(req, res)
    expect(res.status).toHaveBeenCalledWith(401)
    expect(cleanCache).not.toHaveBeenCalled()
  })

  test('returns 200 and cleans cache when valid Bearer token is provided', async () => {
    process.env.REVALIDATION_TOKEN = 'secret-token-12345'
    const req = {
      method: 'POST',
      headers: { authorization: 'Bearer secret-token-12345' }
    }
    const res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn()
    }

    await handler(req, res)
    expect(cleanCache).toHaveBeenCalledTimes(1)
    expect(res.status).toHaveBeenCalledWith(200)
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ status: 'success' })
    )
  })
})
