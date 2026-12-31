import handler from '@/pages/api/license/activate'
import { activateUserLicense } from '@/lib/notion-clipper-ledger'

jest.mock('@/lib/notion-clipper-ledger', () => ({
  activateUserLicense: jest.fn()
}))

describe('/api/license/activate', () => {
  let req, res

  beforeEach(() => {
    req = {
      method: 'POST',
      body: {
        invite_code: 'ONE-8B9C0D2E',
        user_id: '27dd872b-594c-81c3-af22-000219f4599f',
        email: 'user@example.com'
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

  it('OPTIONS /api/license/activate returns 200 with CORS headers', async () => {
    req.method = 'OPTIONS'
    await handler(req, res)

    expect(res.setHeader).toHaveBeenCalledWith('Access-Control-Allow-Origin', '*')
    expect(res.setHeader).toHaveBeenCalledWith('Access-Control-Allow-Methods', 'POST, OPTIONS')
    expect(res.setHeader).toHaveBeenCalledWith('Access-Control-Allow-Headers', 'Content-Type, Authorization')
    expect(res.status).toHaveBeenCalledWith(200)
    expect(res.end).toHaveBeenCalled()
  })

  it('rejects non-POST non-OPTIONS methods with 405', async () => {
    req.method = 'GET'
    await handler(req, res)

    expect(res.status).toHaveBeenCalledWith(405)
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ ok: false }))
  })

  it('POST /api/license/activate returns 400 when invite_code or user_id is missing', async () => {
    // Missing invite_code
    req.body = { user_id: '27dd872b-594c-81c3-af22-000219f4599f' }
    await handler(req, res)
    expect(res.status).toHaveBeenCalledWith(400)
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ ok: false, error: expect.stringContaining('invite_code') }))

    // Missing user_id
    req.body = { invite_code: 'ONE-8B9C0D2E' }
    await handler(req, res)
    expect(res.status).toHaveBeenCalledWith(400)
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ ok: false, error: expect.stringContaining('user_id') }))
  })

  it('POST /api/license/activate successfully activates license when valid params provided', async () => {
    activateUserLicense.mockResolvedValueOnce({
      ok: true,
      active: true,
      user_code: 'ONE-2BB66A74',
      status: 'permanent_pro',
      message: '激活成功，已升级为永久专业版'
    })

    await handler(req, res)

    expect(activateUserLicense).toHaveBeenCalledWith({
      inviteCode: 'ONE-8B9C0D2E',
      userId: '27dd872b-594c-81c3-af22-000219f4599f',
      email: 'user@example.com'
    })
    expect(res.status).toHaveBeenCalledWith(200)
    expect(res.json).toHaveBeenCalledWith({
      ok: true,
      active: true,
      user_code: 'ONE-2BB66A74',
      status: 'permanent_pro',
      message: '激活成功，已升级为永久专业版'
    })
  })

  it('POST /api/license/activate returns 400 when activateUserLicense fails', async () => {
    activateUserLicense.mockResolvedValueOnce({
      ok: false,
      error: '该激活码已被其他 Notion 账号绑定'
    })

    await handler(req, res)

    expect(res.status).toHaveBeenCalledWith(400)
    expect(res.json).toHaveBeenCalledWith({
      ok: false,
      error: '该激活码已被其他 Notion 账号绑定'
    })
  })
})
