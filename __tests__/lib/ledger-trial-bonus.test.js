import {
  applyTrialUser,
  setLedgerCache,
  getLedgerCache,
  resetLedgerStateForTest,
  setDefaultNotionClientForTest,
  flushSyncQueueForTest
} from '@/lib/notion-clipper-ledger'

describe('SEC-04: Trial Sybil Farming & Bonus Cap Protection', () => {
  let mockClient

  beforeEach(() => {
    resetLedgerStateForTest()
    mockClient = {
      databases: {
        query: jest.fn().mockResolvedValue({ results: [] })
      },
      pages: {
        create: jest.fn().mockResolvedValue({ id: 'mock-bonus-page-id' }),
        update: jest.fn().mockResolvedValue({})
      }
    }
    setDefaultNotionClientForTest(mockClient)
  })

  afterEach(() => {
    resetLedgerStateForTest()
  })

  test('caps inviter trial bonus to max 5 times and max 336 hours (14 days)', async () => {
    const inviterCode = 'ONE-A1B2C3D4'
    const inviterUserId = '00000000-0000-0000-0000-000000000000'
    const baseExpiresAt = Math.floor(Date.now() / 1000) + 72 * 3600

    const inviterRecord = {
      userId: inviterUserId,
      userCode: inviterCode,
      status: 'trialing',
      expiresAt: baseExpiresAt,
      trialBonusCount: 0,
      trialBonusHours: 0
    }
    await setLedgerCache(`clipper:code:${inviterCode}`, inviterRecord)
    await setLedgerCache(`clipper:user:${inviterUserId}`, inviterRecord)

    // Apply 5 trial users inviting the same inviter
    for (let i = 1; i <= 5; i++) {
      await applyTrialUser({
        userId: `00000000-0000-0000-0000-00000000000${i}`,
        inviterCode: inviterCode
      })
    }

    // Wait for microtask promise resolution
    await new Promise(r => setTimeout(r, 50))
    const updatedInviter = await getLedgerCache(`clipper:code:${inviterCode}`)
    expect(updatedInviter.trialBonusCount).toBe(5)
    expect(updatedInviter.trialBonusHours).toBeLessThanOrEqual(336)
    const bonus5ExpiresAt = updatedInviter.expiresAt

    // 6th invite: should be capped, no further bonus hours added
    await applyTrialUser({
      userId: '00000000-0000-0000-0000-000000000006',
      inviterCode: inviterCode
    })
    await new Promise(r => setTimeout(r, 50))

    const cappedInviter = await getLedgerCache(`clipper:code:${inviterCode}`)
    expect(cappedInviter.trialBonusCount).toBe(5)
    expect(cappedInviter.expiresAt).toBe(bonus5ExpiresAt)

    await flushSyncQueueForTest(mockClient)
  })
})
