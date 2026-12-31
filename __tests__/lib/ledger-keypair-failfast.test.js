import { initServerKeyPair } from '@/lib/notion-clipper-ledger'

describe('SEC-06: Ed25519 KeyPair Production Fail-Fast Protection', () => {
  const originalEnv = process.env

  beforeEach(() => {
    process.env = { ...originalEnv }
    delete process.env.ED25519_PRIVATE_KEY_B64
    delete process.env.ED25519_PRIVATE_KEY
  })

  afterAll(() => {
    process.env = originalEnv
  })

  test('throws fatal Error in production when ED25519_PRIVATE_KEY_B64 is missing', () => {
    process.env.NODE_ENV = 'production'
    expect(() => {
      initServerKeyPair()
    }).toThrow('[notion-clipper-ledger] 致命配置错误: 生产环境未配置 ED25519_PRIVATE_KEY_B64')
  })

  test('allows ephemeral fallback in test or development mode without throwing', () => {
    process.env.NODE_ENV = 'test'
    expect(() => {
      initServerKeyPair()
    }).not.toThrow()
  })
})
