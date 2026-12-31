import handler from '@/pages/api/license/trial/apply'
import { applyTrialUser } from '@/lib/notion-clipper-ledger'

jest.mock('@/lib/notion-clipper-ledger', () => ({
  applyTrialUser: jest.fn()
}))

describe('POST /api/license/trial/apply', () => {
  let req, res

  beforeEach(() => {
    req = {
      method: 'POST',
      body: {
        user_id: '27dd872b-5e9a-4c8f-9a1b-3c4d5e6f7a8b',
        inviter_code: 'ONE-INVITE',
        email: 'test@example.com'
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
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ ok: false }))
  })

  it('rejects missing user_id with 400', async () => {
    req.body = {}
    await handler(req, res)
    expect(res.status).toHaveBeenCalledWith(400)
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ error: '缺少 user_id 参数' }))
  })

  it('returns 200 and trial data on successful application', async () => {
    applyTrialUser.mockResolvedValueOnce({
      ok: true,
      user_code: 'ONE-8B9C0D',
      status: 'trialing',
      expires_at: 1788100000,
      hours_left: 72,
      share_url: 'https://clipper.one2agi.com?ref=ONE-8B9C0D'
    })

    await handler(req, res)
    expect(res.status).toHaveBeenCalledWith(200)
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        ok: true,
        user_code: 'ONE-8B9C0D',
        status: 'trialing'
      })
    )
  })

  it('returns 400 when applyTrialUser returns ok: false', async () => {
    applyTrialUser.mockResolvedValueOnce({
      ok: false,
      error: '该 Notion 账号已体验过 3 天试用，请升级永久版'
    })

    await handler(req, res)
    expect(res.status).toHaveBeenCalledWith(400)
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        ok: false,
        error: '该 Notion 账号已体验过 3 天试用，请升级永久版'
      })
    )
  })
})
