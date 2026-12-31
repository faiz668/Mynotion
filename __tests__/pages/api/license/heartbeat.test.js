import handler from '@/pages/api/license/heartbeat'
import { checkHeartbeatUser } from '@/lib/notion-clipper-ledger'

jest.mock('@/lib/notion-clipper-ledger', () => ({
  checkHeartbeatUser: jest.fn()
}))

describe('POST /api/license/heartbeat', () => {
  let req, res

  beforeEach(() => {
    req = {
      method: 'POST',
      body: {
        user_id: '27dd872b-5e9a-4c8f-9a1b-3c4d5e6f7a8b'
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

  it('handles OPTIONS preflight', async () => {
    req.method = 'OPTIONS'
    await handler(req, res)
    expect(res.status).toHaveBeenCalledWith(200)
    expect(res.end).toHaveBeenCalled()
  })

  it('rejects non-POST methods with 405', async () => {
    req.method = 'GET'
    await handler(req, res)
    expect(res.status).toHaveBeenCalledWith(405)
  })

  it('returns 200 with heartbeat data and passes email and user_code', async () => {
    req.body = {
      user_id: '27dd872b-5e9a-4c8f-9a1b-3c4d5e6f7a8b',
      email: 'user@example.com',
      user_code: 'ONE-8B9C0D'
    }
    checkHeartbeatUser.mockResolvedValueOnce({
      ok: true,
      active: true,
      user_code: 'ONE-8B9C0D',
      status: 'permanent_pro',
      paid_invites: 3,
      commission_balance: 166.8
    })

    await handler(req, res)
    expect(checkHeartbeatUser).toHaveBeenCalledWith({
      userId: '27dd872b-5e9a-4c8f-9a1b-3c4d5e6f7a8b',
      email: 'user@example.com',
      userCode: 'ONE-8B9C0D'
    })
    expect(res.status).toHaveBeenCalledWith(200)
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        ok: true,
        active: true,
        status: 'permanent_pro'
      })
    )
  })
})
