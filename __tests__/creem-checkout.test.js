/**
 * @jest-environment node
 */
import creemCheckoutHandler from '@/pages/api/pay/creem-checkout'
import { lookupDiscountCode } from '@/lib/notion-discount'

jest.mock('@/lib/notion-clipper-ledger', () => ({
  deriveUserCode: jest.fn(uid => 'DERIVED_' + uid),
  isValidUserCode: jest.fn(code => code?.startsWith('ONE-')),
  lookupUserByCodeInNotion: jest.fn()
}))

jest.mock('@/lib/notion-discount', () => ({
  lookupDiscountCode: jest.fn()
}))

jest.mock('@/lib/cache/redis_cache', () => ({
  redisClient: {
    get: jest.fn(),
    set: jest.fn()
  }
}))

function mkRes() {
  const json = jest.fn()
  const status = jest.fn(() => ({ json }))
  return { status, json }
}

describe('POST /api/pay/creem-checkout (Zhixing OS & Clipper)', () => {
  const origEnv = process.env

  beforeEach(() => {
    jest.clearAllMocks()
    process.env = {
      ...origEnv,
      CREEM_TEST_MODE: 'false',
      CREEM_API_KEY: 'test_creem_key',
      CREEM_ZHIXING_BASIC_PRODUCT_ID: 'prod_TvzgjITpEr8LlkiScrjTq',
      CREEM_ZHIXING_PRO_PRODUCT_ID: 'prod_7QxSyBkFJoBPwoZAw5QfqB',
      CREEM_ZHIXING_PREMIUM_PRODUCT_ID: 'prod_4RDeBT4zYOHuCUVRT0IR0k',
      NEXT_PUBLIC_SITE_URL: 'https://www.one2agi.com'
    }
  })

  afterAll(() => {
    process.env = origEnv
  })

  it('passes customer email and name to Creem checkout session', async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: jest.fn().mockResolvedValue({ checkout_url: 'https://checkout.creem.io/session_with_name' })
    })

    const req = {
      method: 'POST',
      headers: { origin: 'https://www.one2agi.com' },
      body: {
        plan: 'starter-pro',
        email: 'alex@example.com',
        name: 'Alex Creator'
      }
    }
    const res = mkRes()

    await creemCheckoutHandler(req, res)

    expect(global.fetch).toHaveBeenCalledWith(
      'https://api.creem.io/v1/checkouts',
      expect.objectContaining({
        body: expect.stringContaining('"customer":{"email":"alex@example.com","name":"Alex Creator"}')
      })
    )
    expect(res.status).toHaveBeenCalledWith(200)
  })

  it('routes starter-basic to prod_TvzgjITpEr8LlkiScrjTq', async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: jest.fn().mockResolvedValue({ checkout_url: 'https://checkout.creem.io/session_basic' })
    })

    const req = {
      method: 'POST',
      headers: { origin: 'https://www.one2agi.com' },
      body: {
        plan: 'starter-basic',
        email: 'test@example.com'
      }
    }
    const res = mkRes()

    await creemCheckoutHandler(req, res)

    expect(global.fetch).toHaveBeenCalledWith(
      'https://api.creem.io/v1/checkouts',
      expect.objectContaining({
        method: 'POST',
        headers: expect.objectContaining({
          'x-api-key': 'test_creem_key'
        }),
        body: expect.stringContaining('"product_id":"prod_TvzgjITpEr8LlkiScrjTq"')
      })
    )
    expect(global.fetch).toHaveBeenCalledWith(
      'https://api.creem.io/v1/checkouts',
      expect.objectContaining({
        body: expect.stringContaining('"success_url":"https://www.one2agi.com/?payment_success=true"')
      })
    )
    expect(res.status).toHaveBeenCalledWith(200)
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
      success: true,
      checkoutUrl: 'https://checkout.creem.io/session_basic'
    }))
  })

  it('routes starter-pro to prod_7QxSyBkFJoBPwoZAw5QfqB', async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: jest.fn().mockResolvedValue({ checkout_url: 'https://checkout.creem.io/session_pro' })
    })

    const req = {
      method: 'POST',
      headers: { origin: 'https://www.one2agi.com' },
      body: {
        plan: 'starter-pro',
        email: 'test@example.com'
      }
    }
    const res = mkRes()

    await creemCheckoutHandler(req, res)

    expect(global.fetch).toHaveBeenCalledWith(
      'https://api.creem.io/v1/checkouts',
      expect.objectContaining({
        body: expect.stringContaining('"product_id":"prod_7QxSyBkFJoBPwoZAw5QfqB"')
      })
    )
    expect(res.status).toHaveBeenCalledWith(200)
  })

  it('routes starter-premium to prod_4RDeBT4zYOHuCUVRT0IR0k', async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: jest.fn().mockResolvedValue({ checkout_url: 'https://checkout.creem.io/session_prem' })
    })

    const req = {
      method: 'POST',
      headers: { origin: 'https://www.one2agi.com' },
      body: {
        plan: 'starter-premium',
        email: 'test@example.com'
      }
    }
    const res = mkRes()

    await creemCheckoutHandler(req, res)

    expect(global.fetch).toHaveBeenCalledWith(
      'https://api.creem.io/v1/checkouts',
      expect.objectContaining({
        body: expect.stringContaining('"product_id":"prod_4RDeBT4zYOHuCUVRT0IR0k"')
      })
    )
    expect(res.status).toHaveBeenCalledWith(200)
  })

  it('rejects suspicious CSRF origin matching substring tricks', async () => {
    const maliciousOrigins = [
      'https://attacker-one2agi.com',
      'https://one2agi.com.evil.com',
      'https://evil-localhost.com',
      'https://not-127.0.0.1.attacker.net'
    ]

    for (const origin of maliciousOrigins) {
      const req = {
        method: 'POST',
        headers: { origin },
        body: { plan: 'starter-pro', email: 'victim@example.com' }
      }
      const res = mkRes()

      await creemCheckoutHandler(req, res)

      expect(res.status).toHaveBeenCalledWith(403)
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        code: 'CSRF_FORBIDDEN'
      }))
    }
  })

  it('permits valid production subdomains and local dev origins', async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: jest.fn().mockResolvedValue({ checkout_url: 'https://checkout.creem.io/session_valid' })
    })

    const validOrigins = [
      'https://www.one2agi.com',
      'https://way.one2agi.com',
      'https://one2agi.com',
      'http://localhost:3000',
      'http://127.0.0.1:3030'
    ]

    for (const origin of validOrigins) {
      const req = {
        method: 'POST',
        headers: { origin },
        body: { plan: 'starter-pro', email: 'user@one2agi.com' }
      }
      const res = mkRes()

      await creemCheckoutHandler(req, res)

      expect(res.status).toHaveBeenCalledWith(200)
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: true
      }))
    }
  })

  it('prevents self-referral when buyer userCode matches referralCode', async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: jest.fn().mockResolvedValue({ checkout_url: 'https://checkout.creem.io/session_self_ref' })
    })

    const req = {
      method: 'POST',
      headers: { origin: 'https://www.one2agi.com' },
      body: {
        plan: 'starter-pro',
        email: 'self@one2agi.com',
        code: 'ONE-SELF123',
        referralCode: 'ONE-SELF123'
      }
    }
    const res = mkRes()

    await creemCheckoutHandler(req, res)

    expect(res.status).toHaveBeenCalledWith(200)
    const callArgs = global.fetch.mock.calls[0]
    const sentPayload = JSON.parse(callArgs[1].body)
    expect(sentPayload.discount_code).toBeUndefined()
    expect(sentPayload.metadata.ref).toBe('')
    expect(sentPayload.metadata.discount_code).toBe('')
  })

  it('gracefully degrades with discountDegraded flag when discount code creation fails on Creem', async () => {
    // 1st fetch: create checkout -> returns 400 with discount error
    // 2nd fetch: auto-create discount -> returns 500 error
    // 3rd fetch: create checkout without discount code -> returns 200
    global.fetch = jest
      .fn()
      .mockResolvedValueOnce({
        ok: false,
        status: 400,
        text: jest.fn().mockResolvedValue('Discount code ZHIXING10 not found')
      })
      .mockResolvedValueOnce({
        ok: false,
        status: 500,
        text: jest.fn().mockResolvedValue('Internal error creating discount')
      })
      .mockResolvedValueOnce({
        ok: true,
        json: jest.fn().mockResolvedValue({ checkout_url: 'https://checkout.creem.io/session_no_disc' })
      })

    lookupDiscountCode.mockResolvedValueOnce({ code: 'ZHIXING10', used: false })

    const req = {
      method: 'POST',
      headers: { origin: 'https://www.one2agi.com' },
      body: {
        plan: 'starter-pro',
        email: 'degraded@example.com',
        referralCode: 'ZHIXING10'
      }
    }
    const res = mkRes()

    await creemCheckoutHandler(req, res)

    expect(res.status).toHaveBeenCalledWith(200)
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
      success: true,
      discountDegraded: true,
      checkoutUrl: 'https://checkout.creem.io/session_no_disc'
    }))
  })
})
