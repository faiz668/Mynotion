const {
  getLedgerConfig,
  getLedgerConfigAsync,
  getPricingPayload,
  getPricingPayloadAsync,
  setRuntimeConfig,
  clearRuntimeConfig,
  resetLedgerStateForTest
} = require('@/lib/notion-clipper-ledger')

describe('notion-clipper-ledger - Redis Runtime Dynamic Config', () => {
  const originalEnv = process.env

  beforeEach(() => {
    process.env = { ...originalEnv }
    process.env.CLIPPER_PRICE_CNY = '269'
    process.env.CLIPPER_PRICE_MONTH_CNY = '29'
    process.env.AFFILIATE_COMMISSION_RATE = '0.2'
    delete process.env.AFFILIATE_FREE_UPGRADE_THRESHOLD
    resetLedgerStateForTest()
  })

  afterAll(() => {
    process.env = originalEnv
  })

  it('reads baseline config from process.env when no runtime config is set in Redis', async () => {
    const config = await getLedgerConfigAsync()
    expect(config.priceCny).toBe(269)
    expect(config.priceMonthCny).toBe(29)
    expect(config.commissionRate).toBe(0.2)
    expect(config.freeThreshold).toBeUndefined()

    const pricing = await getPricingPayloadAsync()
    expect(pricing.cny).toBe(269)
    expect(pricing.month_cny).toBe(29)
    expect(pricing.commission_rate).toBe(0.2)
    expect(pricing.free_threshold).toBeUndefined()
  })

  it('overrides process.env with runtime config dynamically when set in Redis', async () => {
    await setRuntimeConfig({
      priceCny: 99,
      priceMonthCny: 19,
      commissionRate: 0.5,
      freeThreshold: 2,
      minWithdrawalAmount: 50
    })

    const config = await getLedgerConfigAsync()
    expect(config.priceCny).toBe(99)
    expect(config.priceMonthCny).toBe(19)
    expect(config.commissionRate).toBe(0.5)
    expect(config.freeThreshold).toBeUndefined()
    expect(config.minWithdrawalAmount).toBe(50)

    const pricing = await getPricingPayloadAsync()
    expect(pricing.cny).toBe(99)
    expect(pricing.month_cny).toBe(19)
    expect(pricing.commission_rate).toBe(0.5)
    expect(pricing.free_threshold).toBeUndefined()
    expect(pricing.min_withdrawal).toBe(50)

    // Sync getLedgerConfig() and getPricingPayload() should also reflect the hot-loaded memory cache
    const syncConfig = getLedgerConfig()
    expect(syncConfig.priceCny).toBe(99)
    expect(syncConfig.priceMonthCny).toBe(19)
  })

  it('clears runtime config and seamlessly restores process.env defaults', async () => {
    await setRuntimeConfig({
      priceCny: 88,
      priceMonthCny: 15
    })

    let config = await getLedgerConfigAsync()
    expect(config.priceCny).toBe(88)

    await clearRuntimeConfig()

    config = await getLedgerConfigAsync()
    expect(config.priceCny).toBe(269)
    expect(config.priceMonthCny).toBe(29)
  })

  it('sanitizes invalid/malformed runtime config values gracefully', async () => {
    await setRuntimeConfig({
      priceCny: -50, // invalid negative
      commissionRate: 1.5, // invalid > 1
      freeThreshold: 0
    })

    const config = await getLedgerConfigAsync()
    // Should fallback to valid env/default values
    expect(config.priceCny).toBe(269)
    expect(config.commissionRate).toBe(0.2)
    expect(config.freeThreshold).toBeUndefined()
  })
})
