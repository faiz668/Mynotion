/**
 * Notion Clipper Central DB 自动履约与裂变记账深模块 (Route B 动静分离极简版)
 * 数据库：NOTION_CLIPPER_DATABASE_ID (3cd4f4cf-c8e2-808f-81a2-d839d50367ef)
 *
 * 核心架构特性：
 * 1. 本地内存 / Redis 双模极速缓存：毫秒级响应 (<15ms)，心跳 0 次 Notion 请求
 * 2. 原生 Ed25519 非对称密码学防伪：15 行 Node crypto 实现，封死本地白嫖
 * 3. 50 行自适应限速节流异步队列：500ms 令牌桶 (2.0 req/s)，遇 429 自动休眠 10 秒
 * 4. 商业裂变与返现体系：每笔有效推荐订单均享 20% 现金返佣，终身收益随时提现
 */

const { Client } = require('@notionhq/client')
const { withRetry } = require('@/lib/with-retry')
const crypto = require('crypto')

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const NOTION_CODE_SALT = '_one2notion_clipper_salt_v1'
const GUEST_USER_CODE = 'ONE-GUEST0'

// ==========================================
// 1. 原生 Ed25519 非对称签名与验签引擎 (0 npm 依赖)
// ==========================================

let serverKeyPair = null

function initServerKeyPair() {
  try {
    const customPrivKeyB64 = process.env.ED25519_PRIVATE_KEY_B64 || process.env.ED25519_PRIVATE_KEY
    if (customPrivKeyB64) {
      const isPem = typeof customPrivKeyB64 === 'string' && customPrivKeyB64.includes('-----BEGIN')
      const privKey = crypto.createPrivateKey(
        isPem
          ? customPrivKeyB64
          : {
              key: Buffer.from(customPrivKeyB64, 'base64'),
              format: 'der',
              type: 'pkcs8'
            }
      )
      const pubKey = crypto.createPublicKey(privKey)
      serverKeyPair = { privateKey: privKey, publicKey: pubKey }
      return
    }

    if (process.env.NODE_ENV === 'production') {
      throw new Error('[notion-clipper-ledger] 致命配置错误: 生产环境未配置 ED25519_PRIVATE_KEY_B64，严禁使用随机密钥降级，否则客户端无法离线验签！')
    }

    if (typeof crypto !== 'undefined' && typeof crypto.generateKeyPairSync === 'function') {
      serverKeyPair = crypto.generateKeyPairSync('ed25519')
    }
  } catch (err) {
    console.error('[notion-clipper-ledger] Ed25519 密钥对初始化异常:', err)
    if (process.env.NODE_ENV === 'production') {
      throw err
    }
  }
}

initServerKeyPair()

/**
 * 获取服务端当前 Ed25519 标准公钥 (SPKI DER Base64)
 */
function getEd25519PublicKeySpkiB64() {
  if (serverKeyPair) {
    return serverKeyPair.publicKey.export({ type: 'spki', format: 'der' }).toString('base64')
  }
  return ''
}

let runtimeConfigInMemory = null

/**
 * 校验并合并动态配置对象
 */
function sanitizeRuntimeConfig(raw, base) {
  if (!raw || typeof raw !== 'object') return base

  const priceCny = parseFloat(raw.priceCny ?? raw.price_cny)
  const priceUsd = parseFloat(raw.priceUsd ?? raw.price_usd)
  const priceMonthCny = parseFloat(raw.priceMonthCny ?? raw.price_month_cny)
  const priceMonthUsd = parseFloat(raw.priceMonthUsd ?? raw.price_month_usd)
  const commissionRate = parseFloat(raw.commissionRate ?? raw.commission_rate)
  const trialHours = parseInt(raw.trialHours ?? raw.trial_hours, 10)
  const inviteBonusHours = parseInt(raw.inviteBonusHours ?? raw.invite_bonus_hours, 10)
  const minWithdrawalAmount = parseFloat(raw.minWithdrawalAmount ?? raw.min_withdrawal_amount ?? raw.min_withdrawal)
  const referralDiscountPercent = parseFloat(raw.referralDiscountPercent ?? raw.referral_discount_percent)

  return {
    ...base,
    priceCny: !isNaN(priceCny) && priceCny > 0 ? priceCny : base.priceCny,
    priceUsd: !isNaN(priceUsd) && priceUsd > 0 ? priceUsd : base.priceUsd,
    priceMonthCny: !isNaN(priceMonthCny) && priceMonthCny > 0 ? priceMonthCny : base.priceMonthCny,
    priceMonthUsd: !isNaN(priceMonthUsd) && priceMonthUsd > 0 ? priceMonthUsd : base.priceMonthUsd,
    commissionRate: !isNaN(commissionRate) && commissionRate >= 0 && commissionRate <= 1 ? commissionRate : base.commissionRate,
    trialHours: !isNaN(trialHours) && trialHours > 0 ? trialHours : base.trialHours,
    inviteBonusHours: !isNaN(inviteBonusHours) && inviteBonusHours >= 0 ? inviteBonusHours : base.inviteBonusHours,
    minWithdrawalAmount: !isNaN(minWithdrawalAmount) && minWithdrawalAmount >= 0 ? minWithdrawalAmount : base.minWithdrawalAmount,
    referralDiscountPercent: !isNaN(referralDiscountPercent) && referralDiscountPercent >= 0 && referralDiscountPercent <= 100 ? referralDiscountPercent : (base.referralDiscountPercent || 10)
  }
}

/**
 * 获取基于环境变量的静态基准配置
 */
function getBaseLedgerConfig() {
  const commissionRate = parseFloat(process.env.AFFILIATE_COMMISSION_RATE)
  const trialHours = parseInt(process.env.TRIAL_DURATION_HOURS, 10)
  const inviteBonusHours = parseInt(process.env.INVITE_TRIAL_BONUS_HOURS, 10)
  const minWithdrawalAmount = parseFloat(process.env.AFFILIATE_MIN_WITHDRAWAL_AMOUNT)
  const priceCny = parseFloat(process.env.CLIPPER_PRICE_CNY)
  const priceUsd = parseFloat(process.env.CLIPPER_PRICE_USD)
  const priceMonthCny = parseFloat(process.env.CLIPPER_PRICE_MONTH_CNY)
  const priceMonthUsd = parseFloat(process.env.CLIPPER_PRICE_MONTH_USD)
  const syncIntervalMs = parseInt(process.env.NOTION_SYNC_INTERVAL_MS, 10)
  const syncBackoffMs = parseInt(process.env.NOTION_SYNC_BACKOFF_MS, 10)
  const landingUrl = (process.env.CLIPPER_LANDING_URL || 'https://clipper.one2agi.com').replace(/\/+$/, '')
  const codeSalt = process.env.NOTION_CODE_SALT || '_one2notion_clipper_salt_v1'
  const referralDiscountPercent = parseFloat(process.env.CLIPPER_REFERRAL_DISCOUNT_PERCENT || '10') || 10

  return {
    commissionRate: !isNaN(commissionRate) && commissionRate >= 0 && commissionRate <= 1 ? commissionRate : 0.2,
    trialHours: !isNaN(trialHours) && trialHours > 0 ? trialHours : 72,
    inviteBonusHours: !isNaN(inviteBonusHours) && inviteBonusHours >= 0 ? inviteBonusHours : 24,
    minWithdrawalAmount: !isNaN(minWithdrawalAmount) && minWithdrawalAmount >= 0 ? minWithdrawalAmount : 0.0,
    priceCny: !isNaN(priceCny) && priceCny > 0 ? priceCny : 269.0,
    priceUsd: !isNaN(priceUsd) && priceUsd > 0 ? priceUsd : 129.0,
    priceMonthCny: !isNaN(priceMonthCny) && priceMonthCny > 0 ? priceMonthCny : 29.0,
    priceMonthUsd: !isNaN(priceMonthUsd) && priceMonthUsd > 0 ? priceMonthUsd : 8.9,
    syncIntervalMs: !isNaN(syncIntervalMs) && syncIntervalMs >= 100 ? syncIntervalMs : 500,
    syncBackoffMs: !isNaN(syncBackoffMs) && syncBackoffMs >= 1000 ? syncBackoffMs : 10000,
    referralDiscountPercent,
    landingUrl,
    codeSalt
  }
}

/**
 * 获取系统全量商业化、性能与安全性配置 (同步方法，优先使用内存中的热配置)
 */
function getLedgerConfig() {
  const base = getBaseLedgerConfig()
  if (runtimeConfigInMemory) {
    return sanitizeRuntimeConfig(runtimeConfigInMemory, base)
  }
  return base
}

/**
 * 异步获取全量配置 (优先直读 Redis 'clipper:runtime_config'，并刷新内存缓存)
 */
async function getLedgerConfigAsync() {
  const base = getBaseLedgerConfig()
  try {
    const redisCfg = await getLedgerCache('clipper:runtime_config')
    if (redisCfg && typeof redisCfg === 'object') {
      runtimeConfigInMemory = redisCfg
      return sanitizeRuntimeConfig(redisCfg, base)
    }
  } catch (_) {}
  runtimeConfigInMemory = null
  return base
}

/**
 * 设置运行时动态配置到 Redis (并更新内存缓存)
 */
async function setRuntimeConfig(newConfig) {
  if (!newConfig || typeof newConfig !== 'object') return
  const current = getLedgerConfig()
  const sanitized = sanitizeRuntimeConfig(newConfig, current)
  runtimeConfigInMemory = sanitized
  await setLedgerCache('clipper:runtime_config', sanitized)
  return sanitized
}

/**
 * 清除 Redis 运行时配置覆盖，恢复 process.env 默认值
 */
async function clearRuntimeConfig() {
  runtimeConfigInMemory = null
  await delLedgerCache('clipper:runtime_config')
}

/**
 * 收款账号与姓名脱敏工具函数
 */
function maskAlipayAccount(account) {
  if (!account || typeof account !== 'string') return ''
  const clean = account.trim()
  if (/^1\d{10}$/.test(clean)) {
    return `${clean.slice(0, 3)}****${clean.slice(7)}`
  }
  if (clean.includes('@')) {
    const [local, domain] = clean.split('@')
    const maskedLocal = local.length <= 2 ? `${local[0]}*` : `${local[0]}***${local.slice(-1)}`
    return `${maskedLocal}@${domain}`
  }
  if (clean.length > 6) {
    return `${clean.slice(0, 3)}****${clean.slice(-3)}`
  }
  return clean
}

function maskRealName(name) {
  if (!name || typeof name !== 'string') return ''
  const clean = name.trim()
  if (clean.length <= 1) return clean
  if (clean.length === 2) return `${clean[0]}*`
  if (clean.length === 3) return `${clean[0]}*${clean[2]}`
  return `${clean[0]}${'*'.repeat(clean.length - 2)}${clean[clean.length - 1]}`
}

/**
 * 获取商业化与裂变环境变量配置 (向后兼容别名)
 */
function getAffiliateConfig() {
  return getLedgerConfig()
}

/**
 * 构造随心跳和试用申请下发的动态定价数据包
 */
function getPricingPayload(configParam) {
  const config = configParam || getLedgerConfig()
  return {
    cny: config.priceCny,
    usd: config.priceUsd,
    month_cny: config.priceMonthCny,
    month_usd: config.priceMonthUsd,
    min_withdrawal: config.minWithdrawalAmount,
    commission_rate: config.commissionRate !== undefined ? config.commissionRate : 0.2,
    referral_discount_percent: config.referralDiscountPercent !== undefined ? config.referralDiscountPercent : (parseFloat(process.env.CLIPPER_REFERRAL_DISCOUNT_PERCENT || '10') || 10)
  }
}

/**
 * 异步构造动态定价数据包 (直读 Redis)
 */
async function getPricingPayloadAsync() {
  const config = await getLedgerConfigAsync()
  return getPricingPayload(config)
}

/**
 * 签发 Ed25519 License Token (LIC2.<payload_b64>.<sig_b64>)
 */
function signLicenseToken({ userId, userCode, status, expiresAt = 0 }) {
  if (!serverKeyPair) {
    throw new Error('Ed25519 key pair is not available')
  }

  const payloadObj = {
    uid: (userId || '').trim(),
    code: (userCode || '').trim().toUpperCase(),
    st: status || 'trialing',
    exp: expiresAt || 0,
    iat: Math.floor(Date.now() / 1000)
  }

  const payloadJson = JSON.stringify(payloadObj)
  const payloadB64 = Buffer.from(payloadJson, 'utf8').toString('base64url')
  const signature = crypto.sign(null, Buffer.from(payloadB64), serverKeyPair.privateKey).toString('base64url')
  return `LIC2.${payloadB64}.${signature}`
}

/**
 * 服务端离线验签 Ed25519 License Token
 */
function verifyServerToken(token) {
  if (!token || typeof token !== 'string' || !token.startsWith('LIC2.')) {
    return { valid: false, active: false, status: 'unactivated' }
  }

  const parts = token.split('.')
  if (parts.length !== 3) {
    return { valid: false, active: false, status: 'unactivated' }
  }

  const [, payloadB64, sigB64] = parts
  if (!payloadB64 || !sigB64) {
    return { valid: false, active: false, status: 'unactivated' }
  }

  try {
    const payloadStr = Buffer.from(payloadB64, 'base64url').toString('utf8')
    const payload = JSON.parse(payloadStr)
    const { uid, code, st, exp } = payload

    if (!serverKeyPair) {
      return { valid: false, active: false, status: 'unactivated' }
    }

    const isSigValid = crypto.verify(
      null,
      Buffer.from(payloadB64),
      serverKeyPair.publicKey,
      Buffer.from(sigB64, 'base64url')
    )

    if (!isSigValid) {
      return { valid: false, active: false, status: 'unactivated' }
    }

    const nowSec = Math.floor(Date.now() / 1000)
    if (st === 'trialing' && exp && nowSec >= exp) {
      return {
        valid: false,
        active: false,
        status: 'expired',
        userId: uid,
        userCode: code,
        expiresAt: exp
      }
    }

    const isActive = st === 'permanent_pro' || (st === 'trialing' && (!exp || nowSec < exp))
    return {
      valid: true,
      active: isActive,
      status: st,
      userId: uid,
      userCode: code,
      expiresAt: exp
    }
  } catch (_) {
    return { valid: false, active: false, status: 'unactivated' }
  }
}

/**
 * 使用 Node.js 原生 scrypt 对明文密码加盐哈希 (0 npm 依赖)
 * @param {string} password
 * @returns {string} `${salt}:${derivedKeyHex}`
 */
function hashPasswordScrypt(password) {
  if (!password || typeof password !== 'string') {
    throw new Error('Password must be a non-empty string')
  }
  const salt = crypto.randomBytes(16).toString('hex')
  const derivedKey = crypto.scryptSync(password, salt, 64, { N: 16384, r: 8, p: 1 })
  return `${salt}:${derivedKey.toString('hex')}`
}

/**
 * 校验密码是否与 storedHash 匹配 (防时序攻击)
 * @param {string} password
 * @param {string} storedHash
 * @returns {boolean}
 */
function verifyPasswordScrypt(password, storedHash) {
  if (!password || typeof password !== 'string' || !storedHash || typeof storedHash !== 'string') {
    return false
  }
  const parts = storedHash.split(':')
  if (parts.length !== 2) return false
  const [salt, key] = parts
  if (!salt || !key) return false
  try {
    const derivedKey = crypto.scryptSync(password, salt, 64, { N: 16384, r: 8, p: 1 })
    const keyBuf = Buffer.from(key, 'hex')
    if (keyBuf.length !== derivedKey.length) {
      return false
    }
    return crypto.timingSafeEqual(keyBuf, derivedKey)
  } catch (_) {
    return false
  }
}

// ==========================================
// 2. 双模极速缓存层 (Redis DB 1 + 进程内 Map 降级)
// ==========================================

const memoryCache = new Map()
let redisClient = null

try {
  const Redis = require('ioredis')
  if (process.env.REDIS_URL && process.env.NODE_ENV !== 'test') {
    redisClient = new Redis(process.env.REDIS_URL, {
      lazyConnect: true,
      maxRetriesPerRequest: 1,
      enableOfflineQueue: false,
      connectTimeout: 500,
      retryStrategy: () => null
    })
    redisClient.connect().catch(() => {
      redisClient = null
    })
  }
} catch (_) {
  redisClient = null
}

async function getLedgerCache(key) {
  if (redisClient) {
    try {
      const val = await redisClient.get(key)
      if (val) return JSON.parse(val)
    } catch (_) {}
  }
  const entry = memoryCache.get(key)
  if (entry) {
    if (entry.expireAt && Date.now() > entry.expireAt) {
      memoryCache.delete(key)
      return null
    }
    return JSON.parse(entry.value)
  }
  return null
}

async function setLedgerCache(key, data, ttlSec = 600) {
  const jsonStr = JSON.stringify(data)
  if (redisClient) {
    try {
      await redisClient.set(key, jsonStr, 'EX', ttlSec)
    } catch (_) {}
  }
  memoryCache.set(key, {
    value: jsonStr,
    expireAt: ttlSec > 0 ? Date.now() + ttlSec * 1000 : null
  })
}

async function delLedgerCache(key) {
  if (redisClient) {
    try {
      await redisClient.del(key)
    } catch (_) {}
  }
  memoryCache.delete(key)
}

const trialInFlightPromises = new Map()

function resetLedgerStateForTest() {
  memoryCache.clear()
  runtimeConfigInMemory = null
  syncJobQueue.length = 0
  isQueueDraining = false
  redisClient = null
  defaultNotionClient = null
  trialInFlightPromises.clear()
}

function setRedisClientForTest(client) {
  redisClient = client
}

function getMemoryCacheForTest() {
  return memoryCache
}


// ==========================================
// 3. 50 行自适应限速节流异步队列 (2.0 req/s)
// ==========================================

const syncJobQueue = []
let isQueueDraining = false

function getSyncQueueLength() {
  return syncJobQueue.length
}

function enqueueSyncJob(job) {
  syncJobQueue.push(job)
  triggerQueueDrain()
}

async function flushSyncQueueForTest(client = null) {
  const notion = getNotionClient(client)
  while (syncJobQueue.length > 0) {
    const job = syncJobQueue.shift()
    try {
      await job(notion)
    } catch (err) {
      console.warn('[notion-clipper-ledger] flushSyncQueueForTest job failed:', err.message)
    }
  }
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

const defer = typeof setImmediate === 'function' ? setImmediate : (fn) => setTimeout(fn, 0)

async function triggerQueueDrain() {
  if (isQueueDraining) return
  isQueueDraining = true

  defer(async () => {
    while (syncJobQueue.length > 0) {
      const config = getLedgerConfig()
      const job = syncJobQueue[0]
      try {
        const notion = getNotionClient()
        await job(notion)
        syncJobQueue.shift()
        await sleep(config.syncIntervalMs)
      } catch (err) {
        const status = err.status || err.statusCode || err.response?.status
        const is429 = status === 429 || (err.message && err.message.includes('429'))
        if (is429) {
          console.warn(`[notion-clipper-ledger] 429 Rate Limit encountered. Pausing queue for ${config.syncBackoffMs}ms...`)
          await sleep(config.syncBackoffMs)
        } else {
          console.error('[notion-clipper-ledger] Async sync job failed:', err.message)
          syncJobQueue.shift()
          await sleep(config.syncIntervalMs)
        }
      }
    }
    isQueueDraining = false
  })
}

// ==========================================
// 4. 通用工具与专属码生成算法
// ==========================================

let defaultNotionClient = null

function setDefaultNotionClientForTest(client) {
  defaultNotionClient = client
}

function getNotionClient(client) {
  return client || defaultNotionClient || new Client({ auth: process.env.NOTION_TOKEN })
}

function isGuestUserCode(code) {
  return !code || code === GUEST_USER_CODE
}

function deriveUserCode(notionUserId) {
  if (!notionUserId || typeof notionUserId !== 'string') {
    return GUEST_USER_CODE
  }
  const cleanId = notionUserId.replace(/-/g, '').toLowerCase().trim()
  if (cleanId.length < 16 || cleanId === 'unknown_notion_user') {
    return GUEST_USER_CODE
  }

  const salt = getLedgerConfig().codeSalt
  const str = `${cleanId}${salt}`
  let hash = 0x811c9dc5
  for (let i = 0; i < str.length; i++) {
    hash ^= str.charCodeAt(i)
    hash = Math.imul(hash, 0x01000193) >>> 0
  }

  const hex = (hash >>> 0).toString(16).toUpperCase().padStart(8, '0')
  return `ONE-${hex}`
}

function isValidUserCode(code) {
  if (!code || typeof code !== 'string') return false
  const clean = code.trim().toUpperCase()
  return /^ONE-[A-Z0-9]{8}$/.test(clean) && clean !== GUEST_USER_CODE
}

// ==========================================
// 5. 核心两段式极速业务接口
// ==========================================

/**
 * 查询心跳与授权状态 (缓存优先，<2ms)
 */
async function checkHeartbeatUser({ userId, email = '', userCode = '', force = false, client = null }) {
  const cleanUid = (userId || '').trim().toLowerCase()
  const cleanEmail = (email || '').trim()

  if (!cleanUid) {
    return { ok: false, active: false, status: 'unactivated', user_code: '', share_url: '' }
  }

  const canonicalCode = deriveUserCode(cleanUid)

  // 0. 频控保护：针对 force=true 增加 10s 冷却，防止高频刷接口打爆 Notion 官方限流 (3 req/s)
  let effectiveForce = force
  if (force) {
    const rateLimitKey = `clipper:force_cooldown:${cleanUid}`
    const isInCooldown = await getLedgerCache(rateLimitKey)
    if (isInCooldown) {
      effectiveForce = false
    } else {
      await setLedgerCache(rateLimitKey, true, 10)
    }
  }

  // 1. 优先读取缓存 (若 effectiveForce=true，则跳过本地缓存强行回源 Notion DB 校验)
  let cached = effectiveForce ? null : await getLedgerCache(`clipper:user:${cleanUid}`)
  if (!cached && !effectiveForce && cleanEmail && EMAIL_RE.test(cleanEmail)) {
    const emailCached = await getLedgerCache(`clipper:email:${cleanEmail}`)
    // 安全校验：只有当 emailCached 中的 userId 与 cleanUid 一致，且专属码为合法标准码时，才信任为合法有效缓存！
    // 杜绝游客模式下将订单号（NN...）作为专属码直接返回，并强制回源 Notion DB 完成绑定与自愈
    if (emailCached && emailCached.userId === cleanUid && isValidUserCode(emailCached.userCode)) {
      cached = emailCached
    }
  } else if (cached && !effectiveForce && cached.status !== 'permanent_pro' && cleanEmail && EMAIL_RE.test(cleanEmail)) {
    // 即使 UID 缓存命中，若非永久版且存在同邮箱更新的订单缓存，且该订单缓存已安全绑定当前 UID 时，采用最新订单缓存
    const emailCached = await getLedgerCache(`clipper:email:${cleanEmail}`)
    if (
      emailCached &&
      emailCached.userId === cleanUid &&
      isValidUserCode(emailCached.userCode) &&
      (emailCached.status === 'permanent_pro' || (emailCached.expiresAt && emailCached.expiresAt > (cached.expiresAt || 0)))
    ) {
      cached = emailCached
    }
  }

  const nowSec = Math.floor(Date.now() / 1000)

  if (cached) {
    let status = cached.status || 'trialing'
    const isPaid = cached.isPaid === true || status === 'permanent_pro'
    const expiresAt = cached.expiresAt || 0
    const finalCode = cached.userCode || canonicalCode

    if (!isPaid && status === 'trialing' && expiresAt > 0 && nowSec >= expiresAt) {
      status = 'expired'
    } else if (isPaid) {
      status = 'permanent_pro'
    }

    const isActive = status === 'permanent_pro' || (status === 'trialing' && (!expiresAt || nowSec < expiresAt))
    const token = signLicenseToken({
      userId: cleanUid,
      userCode: finalCode,
      status,
      expiresAt
    })
    const hoursLeft = status === 'permanent_pro' ? 0 : Math.max(0, Math.ceil((expiresAt - nowSec) / 3600))

    const alipayAccount = cached.alipayAccount || ''
    const realName = cached.realName || ''

    return {
      ok: true,
      active: isActive,
      status,
      user_code: finalCode,
      license_token: token,
      expires_at: expiresAt,
      hours_left: hoursLeft,
      paid_invites: cached.paidInvites || 0,
      commission_balance: cached.commissionBalance || 0,
      share_url: `${getLedgerConfig().landingUrl}?ref=${finalCode}`,
      pricing: getPricingPayload(),
      alipay_bound: Boolean(alipayAccount && alipayAccount.trim() !== ''),
      alipay_account_masked: maskAlipayAccount(alipayAccount),
      real_name_masked: maskRealName(realName)
    }
  }

  // 2. 缓存未命中：回源查询 Notion DB
  try {
    const notion = getNotionClient(client)
    const databaseId = process.env.NOTION_CLIPPER_DATABASE_ID || process.env.NOTION_TOKEN_DATABASE_ID

    const queryRes = await withRetry(() =>
      notion.databases.query({
        database_id: databaseId,
        filter: {
          property: 'Notion用户ID',
          rich_text: { equals: cleanUid }
        },
        page_size: 1
      })
    )

    if (!queryRes.results || queryRes.results.length === 0) {
      // 邮箱未绑定自愈：若 UID 未命中但提供了邮箱，查询是否存在已付费未绑定订单（买断或月度会员）
      if (cleanEmail && EMAIL_RE.test(cleanEmail)) {
        const emailRes = await withRetry(() =>
          notion.databases.query({
            database_id: databaseId,
            filter: {
              property: '邮箱',
              email: { equals: cleanEmail }
            },
            page_size: 5
          })
        )

        if (emailRes.results && emailRes.results.length > 0) {
          const candidate = (emailRes.results || []).find((p) => {
            const existingUid =
              p.properties?.Notion用户ID?.rich_text?.[0]?.plain_text ||
              p.properties?.Bound_User_ID?.rich_text?.[0]?.plain_text ||
              ''
            return !existingUid || existingUid === cleanUid
          })

          if (candidate) {
            const isPermanent =
              candidate.properties?.已付费?.checkbox === true ||
              candidate.properties?.Is_Paid?.checkbox === true ||
              candidate.properties?.授权状态?.select?.name === 'permanent_pro' ||
              candidate.properties?.Status?.select?.name === 'permanent_pro'
            const candidateExpiresAt =
              candidate.properties?.到期时间?.number ||
              candidate.properties?.Expires_At?.number ||
              0
            const hasOrderNo = Boolean(
              candidate.properties?.订单号?.rich_text?.[0]?.plain_text
            )

            // 无论是永久买断，还是尚未过期的月度会员 / 具备有效订单号的月度会员，均执行自愈绑定
            if (isPermanent || candidateExpiresAt > nowSec || hasOrderNo) {
              const isExpired = !isPermanent && candidateExpiresAt > 0 && nowSec >= candidateExpiresAt
              const finalStatus = isPermanent ? 'permanent_pro' : (isExpired ? 'expired' : 'trialing')
              const finalIsPaid = isPermanent
              const finalExpiresAt = isPermanent ? 0 : candidateExpiresAt

              const updateProps = {
                Notion用户ID: { rich_text: [{ type: 'text', text: { content: cleanUid } }] },
                专属码: { title: [{ text: { content: canonicalCode } }] }
              }
              if (isPermanent) {
                updateProps.授权状态 = { select: { name: 'permanent_pro' } }
                updateProps.已付费 = { checkbox: true }
              } else if (candidateExpiresAt > 0) {
                updateProps.授权状态 = { select: { name: finalStatus } }
                updateProps.已付费 = { checkbox: false }
                updateProps.到期时间 = { number: candidateExpiresAt }
              }

              await withRetry(() =>
                notion.pages.update({
                  page_id: candidate.id,
                  properties: updateProps
                })
              )

              const paidInvites =
                candidate.properties?.已邀付费人数?.number || candidate.properties?.Paid_Invites?.number || 0
              const commission =
                candidate.properties?.返佣余额?.number || candidate.properties?.Commission_Balance?.number || 0

              const userRecord = {
                pageId: candidate.id,
                userId: cleanUid,
                userCode: canonicalCode,
                status: finalStatus,
                isPaid: finalIsPaid,
                expiresAt: finalExpiresAt,
                paidInvites,
                commissionBalance: commission,
                email: cleanEmail
              }
              await setLedgerCache(`clipper:user:${cleanUid}`, userRecord)
              await setLedgerCache(`clipper:code:${canonicalCode}`, userRecord)
              await setLedgerCache(`clipper:email:${cleanEmail}`, userRecord)

              const token = signLicenseToken({
                userId: cleanUid,
                userCode: canonicalCode,
                status: finalStatus,
                expiresAt: finalExpiresAt
              })

              const isActive = finalStatus === 'permanent_pro' || (finalStatus === 'trialing' && (!finalExpiresAt || nowSec < finalExpiresAt))
              const hoursLeft = finalStatus === 'permanent_pro' ? 0 : Math.max(0, Math.ceil((finalExpiresAt - nowSec) / 3600))

              return {
                ok: true,
                active: isActive,
                user_code: canonicalCode,
                status: finalStatus,
                license_token: token,
                expires_at: finalExpiresAt,
                hours_left: hoursLeft,
                paid_invites: paidInvites,
                commission_balance: commission,
                share_url: `${getLedgerConfig().landingUrl}?ref=${canonicalCode}`,
                pricing: getPricingPayload()
              }
            }
          }
        }
      }

      return { ok: false, active: false, status: 'unactivated', user_code: canonicalCode, share_url: '', pricing: getPricingPayload() }
    }

    const page = queryRes.results[0]
    const userCode =
      page.properties?.专属码?.title?.[0]?.plain_text ||
      page.properties?.User_Code?.title?.[0]?.plain_text ||
      page.properties?.token?.rich_text?.[0]?.plain_text ||
      page.properties?.token?.title?.[0]?.plain_text ||
      ''
    const statusVal =
      page.properties?.授权状态?.select?.name || page.properties?.Status?.select?.name || 'trialing'
    let isPaid =
      page.properties?.已付费?.checkbox === true ||
      page.properties?.Is_Paid?.checkbox === true ||
      statusVal === 'permanent_pro'
    let expiresAt = page.properties?.到期时间?.number || page.properties?.Expires_At?.number || 0
    const paidInvites = page.properties?.已邀付费人数?.number || page.properties?.Paid_Invites?.number || 0
    const commission = page.properties?.返佣余额?.number || page.properties?.Commission_Balance?.number || 0

    let status = statusVal
    const finalUserCode = userCode || canonicalCode

    // 跨设备/跨订单合并自愈：若当前 UID 记录尚未标记付费，但用户提供了邮箱，检查是否存在该邮箱的已付费订单
    if (!isPaid && statusVal !== 'permanent_pro' && cleanEmail && EMAIL_RE.test(cleanEmail)) {
      const emailRes = await withRetry(() =>
        notion.databases.query({
          database_id: databaseId,
          filter: {
            property: '邮箱',
            email: { equals: cleanEmail }
          },
          page_size: 5
        })
      )
      const otherOrders = (emailRes.results || []).filter((p) => p.id !== page.id)
      const paidOrder = otherOrders.find(
        (p) =>
          p.properties?.已付费?.checkbox === true ||
          p.properties?.Is_Paid?.checkbox === true ||
          p.properties?.授权状态?.select?.name === 'permanent_pro' ||
          p.properties?.Status?.select?.name === 'permanent_pro'
      )
      if (paidOrder) {
        await withRetry(() =>
          notion.pages.update({
            page_id: page.id,
            properties: {
              授权状态: { select: { name: 'permanent_pro' } },
              已付费: { checkbox: true }
            }
          })
        )
        isPaid = true
        status = 'permanent_pro'
      } else {
        // 检查是否存在未合并的月度会员订单 (未绑定 UID，具备订单号，且未被标记核销)
        const monthlyOrder = otherOrders.find((p) => {
          const boundUid =
            p.properties?.Notion用户ID?.rich_text?.[0]?.plain_text ||
            p.properties?.Bound_User_ID?.rich_text?.[0]?.plain_text ||
            ''
          const exp = p.properties?.到期时间?.number || p.properties?.Expires_At?.number || 0
          const hasOrder = Boolean(p.properties?.订单号?.rich_text?.[0]?.plain_text)
          const orderStatus = p.properties?.授权状态?.select?.name || p.properties?.Status?.select?.name || ''
          return !boundUid && hasOrder && orderStatus !== 'expired' && (exp > nowSec || hasOrder)
        })
        if (monthlyOrder) {
          const monthlyExpires = monthlyOrder.properties?.到期时间?.number || monthlyOrder.properties?.Expires_At?.number || 0
          // 仅在首次合并时顺延累加：在当前有效时间基础上累加 30 天，或与订单到期时间取最大
          const baseSec = Math.max(nowSec, expiresAt || 0)
          const newExpires = Math.max(baseSec + 30 * 86400, monthlyExpires)
          await withRetry(() =>
            notion.pages.update({
              page_id: page.id,
              properties: {
                到期时间: { number: newExpires },
                授权状态: { select: { name: 'trialing' } }
              }
            })
          )
          // 将已合并的订单标记为已绑定当前 UID 且状态置为 expired，确保一次性消费、永不重复累加
          await withRetry(() =>
            notion.pages.update({
              page_id: monthlyOrder.id,
              properties: {
                Notion用户ID: { rich_text: [{ type: 'text', text: { content: cleanUid } }] },
                授权状态: { select: { name: 'expired' } }
              }
            })
          ).catch(() => {})
          expiresAt = newExpires
          status = 'trialing'
        }
      }
    }

    if (!isPaid && status === 'trialing' && expiresAt > 0 && nowSec >= expiresAt) {
      status = 'expired'
    } else if (isPaid) {
      status = 'permanent_pro'
    }

    const alipayAccount =
      page.properties?.支付宝账号?.rich_text?.[0]?.plain_text ||
      page.properties?.支付宝账号?.rich_text?.[0]?.text?.content ||
      ''
    const realName =
      page.properties?.真实姓名?.rich_text?.[0]?.plain_text ||
      page.properties?.真实姓名?.rich_text?.[0]?.text?.content ||
      ''

    const userRecord = {
      pageId: page.id,
      userId: cleanUid,
      userCode: finalUserCode,
      status,
      isPaid: status === 'permanent_pro',
      expiresAt,
      paidInvites,
      commissionBalance: commission,
      email: page.properties?.邮箱?.email || '',
      alipayAccount,
      realName
    }
    await setLedgerCache(`clipper:user:${cleanUid}`, userRecord)
    await setLedgerCache(`clipper:code:${finalUserCode}`, userRecord)

    const token = signLicenseToken({
      userId: cleanUid,
      userCode: finalUserCode,
      status,
      expiresAt
    })
    const isActive = status === 'permanent_pro' || (status === 'trialing' && (!expiresAt || nowSec < expiresAt))
    const hoursLeft = status === 'permanent_pro' ? 0 : Math.max(0, Math.ceil((expiresAt - nowSec) / 3600))

    return {
      ok: true,
      active: isActive,
      user_code: finalUserCode,
      status,
      license_token: token,
      expires_at: expiresAt,
      hours_left: hoursLeft,
      paid_invites: paidInvites,
      commission_balance: commission,
      share_url: `${getLedgerConfig().landingUrl}?ref=${finalUserCode}`,
      pricing: getPricingPayload(),
      alipay_bound: Boolean(alipayAccount && alipayAccount.trim() !== ''),
      alipay_account_masked: maskAlipayAccount(alipayAccount),
      real_name_masked: maskRealName(realName)
    }
  } catch (err) {
    console.error('[notion-clipper-ledger] checkHeartbeatUser 异常', { userId: cleanUid, error: err.message })
    return { ok: false, active: false, status: 'error', error: err.message }
  }
}

/**
 * 申请 3 天免费体验 (写入缓存并推入异步队列，<10ms)
 */
async function applyTrialUser({ userId, inviterCode = '', email = '', client = null }) {
  const cleanUid = (userId || '').trim().toLowerCase()
  if (!cleanUid || !/^[0-9a-fA-F-]{32,36}$/.test(cleanUid)) {
    return { ok: false, error: '请在浏览器登录需绑定的 Notion' }
  }

  // 并发请求防重入互斥锁 (In-flight promise coalescence)
  if (trialInFlightPromises.has(cleanUid)) {
    return trialInFlightPromises.get(cleanUid)
  }

  const promise = (async () => {
    try {
      return await executeApplyTrialUser({ userId: cleanUid, inviterCode, email, client })
    } finally {
      trialInFlightPromises.delete(cleanUid)
    }
  })()

  trialInFlightPromises.set(cleanUid, promise)
  return promise
}

async function executeApplyTrialUser({ userId: cleanUid, inviterCode = '', email = '', client = null }) {
  const cleanRef = (inviterCode || '').trim().toUpperCase()
  const cleanEmail = (email || '').trim()
  const canonicalCode = deriveUserCode(cleanUid)
  const nowSec = Math.floor(Date.now() / 1000)

  const { trialHours, inviteBonusHours } = getAffiliateConfig()

  // 1. 检查缓存中是否已有记录；若缓存未命中，降级检索 Notion 数据库 (防冷启动与重启导致的重复生成 Bug)
  let existingUser = await getLedgerCache(`clipper:user:${cleanUid}`)
  if (!existingUser) {
    try {
      const notion = getNotionClient(client)
      const databaseId = process.env.NOTION_CLIPPER_DATABASE_ID || process.env.NOTION_TOKEN_DATABASE_ID
      // 严格基于 Notion 用户 ID 与确定性专属码双字段排重，杜绝凭借他人邮箱越权冒领 Pro 证书
      const filters = [
        { property: 'Notion用户ID', rich_text: { equals: cleanUid } },
        { property: '专属码', title: { equals: canonicalCode } }
      ]
      const queryRes = await withRetry(() =>
        notion.databases.query({
          database_id: databaseId,
          filter: { or: filters },
          page_size: 1
        })
      )
      if (queryRes.results && queryRes.results.length > 0) {
        existingUser = extractUserInfoFromPage(queryRes.results[0])
      }
    } catch (err) {
      console.error('[notion-clipper-ledger] applyTrialUser query existing user error:', err.message)
      return { ok: false, error: 'Notion 账本服务暂时不可用，请稍后重试' }
    }
  }

  if (existingUser) {
    if (existingUser.isPaid || existingUser.status === 'permanent_pro') {
      const proRecord = {
        pageId: existingUser.pageId,
        userId: cleanUid,
        userCode: existingUser.userCode || canonicalCode,
        status: 'permanent_pro',
        isPaid: true,
        expiresAt: 0,
        paidInvites: existingUser.paidInvites || 0,
        commissionBalance: existingUser.commissionBalance || 0,
        email: existingUser.email || cleanEmail
      }
      await setLedgerCache(`clipper:user:${cleanUid}`, proRecord, 86400 * 30)
      await setLedgerCache(`clipper:code:${proRecord.userCode}`, proRecord, 86400 * 30)
      const token = signLicenseToken({
        userId: cleanUid,
        userCode: proRecord.userCode,
        status: 'permanent_pro',
        expiresAt: 0
      })
      return {
        ok: true,
        user_code: proRecord.userCode,
        status: 'permanent_pro',
        active: true,
        license_token: token,
        expires_at: 0,
        hours_left: 0,
        paid_invites: proRecord.paidInvites,
        commission_balance: proRecord.commissionBalance,
        share_url: `${getLedgerConfig().landingUrl}?ref=${proRecord.userCode}`,
        pricing: getPricingPayload(),
        message: '已拥有永久 Pro 权限'
      }
    }

    if (existingUser.status === 'expired' || (existingUser.expiresAt > 0 && nowSec >= existingUser.expiresAt)) {
      const expiredRecord = {
        pageId: existingUser.pageId,
        userId: cleanUid,
        userCode: existingUser.userCode || canonicalCode,
        status: 'expired',
        isPaid: false,
        expiresAt: existingUser.expiresAt,
        paidInvites: existingUser.paidInvites || 0,
        commissionBalance: existingUser.commissionBalance || 0,
        email: existingUser.email || cleanEmail
      }
      await setLedgerCache(`clipper:user:${cleanUid}`, expiredRecord, 86400 * 7)
      await setLedgerCache(`clipper:code:${expiredRecord.userCode}`, expiredRecord, 86400 * 7)
      return {
        ok: false,
        user_code: expiredRecord.userCode,
        status: 'expired',
        pricing: getPricingPayload(),
        error: `该 Notion 账号已体验过 ${trialHours / 24} 天试用，请升级永久版`
      }
    }

    // 仍在试用中 (active trialing)
    const hoursLeft = Math.max(1, Math.ceil(((existingUser.expiresAt || 0) - nowSec) / 3600))
    const trialingRecord = {
      pageId: existingUser.pageId,
      userId: cleanUid,
      userCode: existingUser.userCode || canonicalCode,
      status: 'trialing',
      isPaid: false,
      expiresAt: existingUser.expiresAt,
      paidInvites: existingUser.paidInvites || 0,
      commissionBalance: existingUser.commissionBalance || 0,
      email: existingUser.email || cleanEmail
    }
    const trialTtl = Math.max(600, (existingUser.expiresAt || 0) - nowSec)
    await setLedgerCache(`clipper:user:${cleanUid}`, trialingRecord, trialTtl)
    await setLedgerCache(`clipper:code:${trialingRecord.userCode}`, trialingRecord, trialTtl)

    const token = signLicenseToken({
      userId: cleanUid,
      userCode: trialingRecord.userCode,
      status: 'trialing',
      expiresAt: existingUser.expiresAt
    })
    return {
      ok: true,
      user_code: trialingRecord.userCode,
      status: 'trialing',
      license_token: token,
      expires_at: existingUser.expiresAt,
      hours_left: hoursLeft,
      paid_invites: trialingRecord.paidInvites,
      commission_balance: trialingRecord.commissionBalance,
      share_url: `${getLedgerConfig().landingUrl}?ref=${trialingRecord.userCode}`,
      pricing: getPricingPayload(),
      message: `${trialHours / 24}天全功能体验已激活`
    }
  }

  // 2. 新试用用户：基础试用时长 + 邀请码额外奖励时长
  const isInvited = cleanRef && isValidUserCode(cleanRef) && cleanRef !== canonicalCode
  const totalTrialHours = trialHours + (isInvited ? inviteBonusHours : 0)
  const expiresAt = nowSec + totalTrialHours * 3600
  const userRecord = {
    userId: cleanUid,
    userCode: canonicalCode,
    status: 'trialing',
    isPaid: false,
    expiresAt,
    paidInvites: 0,
    commissionBalance: 0,
    email: cleanEmail
  }

  // 若存在有效邀请人且设置了加时间奖励，同时为试用中的邀请人增加试用时间
  // 防女巫刷单加固 (SEC-04): 封顶规则：最多累计奖励 14 天 (336 小时)，单人最多奖励 5 次
  const MAX_TRIAL_BONUS_HOURS = 14 * 24
  const MAX_TRIAL_BONUS_COUNT = 5

  if (isInvited && inviteBonusHours > 0) {
    getLedgerCache(`clipper:code:${cleanRef}`).then(async (inviter) => {
      if (inviter && inviter.status === 'trialing' && inviter.expiresAt > nowSec) {
        const bonusCount = inviter.trialBonusCount || 0
        const totalBonusHours = inviter.trialBonusHours || 0

        if (bonusCount < MAX_TRIAL_BONUS_COUNT && totalBonusHours < MAX_TRIAL_BONUS_HOURS) {
          const grantHours = Math.min(inviteBonusHours, MAX_TRIAL_BONUS_HOURS - totalBonusHours)
          if (grantHours > 0) {
            inviter.expiresAt += grantHours * 3600
            inviter.trialBonusCount = bonusCount + 1
            inviter.trialBonusHours = totalBonusHours + grantHours

            await setLedgerCache(`clipper:code:${cleanRef}`, inviter, Math.max(600, inviter.expiresAt - nowSec))
            if (inviter.userId) {
              await setLedgerCache(`clipper:user:${inviter.userId}`, inviter, Math.max(600, inviter.expiresAt - nowSec))
            }
            enqueueSyncJob(async (notion) => {
              if (inviter.pageId) {
                await withRetry(() =>
                  notion.pages.update({
                    page_id: inviter.pageId,
                    properties: { 到期时间: { number: inviter.expiresAt } }
                  })
                )
              }
            })
          }
        }
      }
    }).catch(() => {})
  }

  const trialTtl = Math.max(86400, totalTrialHours * 3600)
  await setLedgerCache(`clipper:user:${cleanUid}`, userRecord, trialTtl)
  await setLedgerCache(`clipper:code:${canonicalCode}`, userRecord, trialTtl)
  if (cleanEmail && EMAIL_RE.test(cleanEmail)) {
    await setLedgerCache(`clipper:email:${cleanEmail}`, userRecord, trialTtl)
  }

  // 推入异步队列
  enqueueSyncJob(async (notion) => {
    const databaseId = process.env.NOTION_CLIPPER_DATABASE_ID || process.env.NOTION_TOKEN_DATABASE_ID
    const createProps = {
      专属码: { title: [{ type: 'text', text: { content: canonicalCode } }] },
      Notion用户ID: { rich_text: [{ type: 'text', text: { content: cleanUid } }] },
      授权状态: { select: { name: 'trialing' } },
      已付费: { checkbox: false },
      到期时间: { number: expiresAt },
      已邀付费人数: { number: 0 },
      返佣余额: { number: 0 }
    }

    if (cleanEmail && EMAIL_RE.test(cleanEmail)) {
      createProps.邮箱 = { email: cleanEmail.slice(0, 100) }
    }
    if (cleanRef && isValidUserCode(cleanRef) && cleanRef !== canonicalCode) {
      createProps.邀请人 = { rich_text: [{ type: 'text', text: { content: cleanRef } }] }
    }

    const page = await withRetry(() =>
      notion.pages.create({
        parent: { database_id: databaseId },
        properties: createProps
      })
    )
    userRecord.pageId = page.id
    await setLedgerCache(`clipper:user:${cleanUid}`, userRecord, trialTtl)
    await setLedgerCache(`clipper:code:${canonicalCode}`, userRecord, trialTtl)
    if (cleanEmail && EMAIL_RE.test(cleanEmail)) {
      await setLedgerCache(`clipper:email:${cleanEmail}`, userRecord, trialTtl)
    }
  })

  const token = signLicenseToken({
    userId: cleanUid,
    userCode: canonicalCode,
    status: 'trialing',
    expiresAt
  })

  return {
    ok: true,
    user_code: canonicalCode,
    status: 'trialing',
    license_token: token,
    expires_at: expiresAt,
    hours_left: totalTrialHours,
    paid_invites: 0,
    commission_balance: 0,
    share_url: `${getLedgerConfig().landingUrl}?ref=${canonicalCode}`,
    pricing: getPricingPayload(),
    message: `${trialHours / 24}天全功能体验已激活`
  }
}

/**
 * 订单履约与裂变记账 (两段式响应，<15ms)
 */
async function fulfillClipperOrder({
  outTradeNo,
  tradeNo,
  amount = 139.0,
  paymentMethod = '',
  formattedAmount = '',
  productId = 'clipper-pro',
  period = '',
  userCode: rawUserCode = '',
  buyerCode: rawBuyerCode = '',
  uid = '',
  userId = '',
  ref = '',
  email = '',
  name = '',
  client = null
}) {
  const cleanUserCode = (rawUserCode || rawBuyerCode || '').trim().toUpperCase()
  const cleanUid = (uid || userId || '').trim().toLowerCase()
  const cleanRef = (ref || '').trim().toUpperCase()
  const cleanEmail = (email || '').trim()
  const isMonthly = productId === 'clipper-month' || period === 'month'

  // 1. 幂等校验
  const orderKey = `clipper:order:${outTradeNo}`
  const cachedOrder = await getLedgerCache(orderKey)
  if (cachedOrder && cachedOrder.processed) {
    const finalCode = cachedOrder.userCode || cleanUserCode || (cleanUid ? deriveUserCode(cleanUid) : GUEST_USER_CODE)
    const finalStatus = cachedOrder.status || 'permanent_pro'
    const finalExpiresAt = cachedOrder.expiresAt || 0
    return {
      success: true,
      userCode: finalCode,
      status: finalStatus,
      expiresAt: finalExpiresAt,
      isInviterUpgraded: false,
      license_token: signLicenseToken({ userId: cleanUid, userCode: finalCode, status: finalStatus, expiresAt: finalExpiresAt })
    }
  }

  // 2. 检查买家是否存在已有记录 (从缓存或先检索 DB 以保留原专属码)
  // 防腐防碰撞：严禁在 cleanUid 为空时读取或污染 clipper:user: 缓存键
  let existingBuyer = null
  if (cleanUid) {
    existingBuyer = await getLedgerCache(`clipper:user:${cleanUid}`)
  } else if (cleanUserCode && isValidUserCode(cleanUserCode) && !isGuestUserCode(cleanUserCode)) {
    existingBuyer = await getLedgerCache(`clipper:code:${cleanUserCode}`)
  }
  let buyerPageId = existingBuyer?.pageId || null
  let alreadyPaidInDB = existingBuyer?.isPaid || false
  let userCode = existingBuyer?.userCode || ''

  // 双保险防腐：即便缓存命中，若 buyerPageId 为空，绝不轻信盲目新建，强制查 Notion 数据库获取已有页面 ID
  if ((!existingBuyer || !buyerPageId) && (cleanUserCode || cleanUid || outTradeNo || (cleanEmail && EMAIL_RE.test(cleanEmail)))) {
    try {
      const notion = getNotionClient(client)
      const databaseId = process.env.NOTION_CLIPPER_DATABASE_ID || process.env.NOTION_TOKEN_DATABASE_ID
      const filters = []
      if (cleanUserCode && isValidUserCode(cleanUserCode)) {
        filters.push({ property: '专属码', title: { equals: cleanUserCode } })
      }
      if (cleanUid) {
        filters.push({ property: 'Notion用户ID', rich_text: { equals: cleanUid } })
      }
      if (outTradeNo) {
        filters.push({ property: '订单号', rich_text: { equals: outTradeNo } })
      }
      if (cleanEmail && EMAIL_RE.test(cleanEmail)) {
        filters.push({ property: '邮箱', email: { equals: cleanEmail } })
      }

      const queryFilter = filters.length === 1 ? filters[0] : { or: filters }
      const queryRes = await withRetry(() =>
        notion.databases.query({
          database_id: databaseId,
          filter: queryFilter,
          page_size: 1
        })
      )

      if (queryRes.results && queryRes.results.length > 0) {
        const page = queryRes.results[0]
        buyerPageId = page.id
        userCode =
          page.properties?.专属码?.title?.[0]?.plain_text ||
          page.properties?.User_Code?.title?.[0]?.plain_text ||
          page.properties?.token?.rich_text?.[0]?.plain_text ||
          page.properties?.token?.title?.[0]?.plain_text ||
          ''
        alreadyPaidInDB =
          page.properties?.已付费?.checkbox === true ||
          page.properties?.Is_Paid?.checkbox === true ||
          page.properties?.授权状态?.select?.name === 'permanent_pro' ||
          page.properties?.Status?.select?.name === 'permanent_pro'

        if (cleanUid && existingBuyer && !existingBuyer.pageId && buyerPageId) {
          existingBuyer.pageId = buyerPageId
          await setLedgerCache(`clipper:user:${cleanUid}`, existingBuyer, 86400 * 30)
        }
      }
    } catch (_) {}
  }

  if (!userCode) {
    if (cleanUserCode && isValidUserCode(cleanUserCode) && !isGuestUserCode(cleanUserCode)) {
      userCode = cleanUserCode
    } else if (cleanUid) {
      const derived = deriveUserCode(cleanUid)
      userCode = !isGuestUserCode(derived) ? derived : outTradeNo || GUEST_USER_CODE
    } else {
      userCode = outTradeNo || GUEST_USER_CODE
    }
  }

  // 3. 计算买家状态与到期时间
  const nowSec = Math.floor(Date.now() / 1000)
  let buyerStatus = 'permanent_pro'
  let buyerIsPaid = true
  let buyerExpiresAt = 0

  if (isMonthly) {
    const isAlreadyPro = existingBuyer?.status === 'permanent_pro' || alreadyPaidInDB
    if (isAlreadyPro) {
      buyerStatus = 'permanent_pro'
      buyerIsPaid = true
      buyerExpiresAt = 0
    } else {
      const currentExpires = existingBuyer?.expiresAt || 0
      const baseSec = Math.max(nowSec, currentExpires)
      buyerExpiresAt = baseSec + 30 * 86400
      buyerStatus = 'trialing'
      buyerIsPaid = false
    }
  }

  // 更新买家本地缓存
  const buyerRecord = {
    pageId: buyerPageId,
    userId: cleanUid,
    userCode,
    status: buyerStatus,
    isPaid: buyerIsPaid,
    expiresAt: buyerExpiresAt,
    paidInvites: existingBuyer?.paidInvites || 0,
    commissionBalance: existingBuyer?.commissionBalance || 0,
    email: cleanEmail || existingBuyer?.email || ''
  }
  if (cleanUid) {
    await setLedgerCache(`clipper:user:${cleanUid}`, buyerRecord)
  }
  await setLedgerCache(`clipper:code:${userCode}`, buyerRecord)
  if (cleanEmail && EMAIL_RE.test(cleanEmail)) {
    await setLedgerCache(`clipper:email:${cleanEmail}`, buyerRecord)
  }
  await setLedgerCache(orderKey, { processed: true, userCode, status: buyerStatus, expiresAt: buyerExpiresAt })

  // 4. 处理推荐人裂变与返佣
  let isInviterUpgraded = false
  let inviterPageId = null
  let inviterUpdateProps = null
  const isSelfReferral = cleanRef === userCode || (cleanUid && deriveUserCode(cleanUid) === cleanRef)

  if (cleanRef && isValidUserCode(cleanRef) && !isSelfReferral) {
    let inviter = await getLedgerCache(`clipper:code:${cleanRef}`)
    inviterPageId = inviter?.pageId || null

    if (!inviter) {
      try {
        const notion = getNotionClient(client)
        const databaseId = process.env.NOTION_CLIPPER_DATABASE_ID || process.env.NOTION_TOKEN_DATABASE_ID
        const inviterRes = await withRetry(() =>
          notion.databases.query({
            database_id: databaseId,
            filter: { property: '专属码', title: { equals: cleanRef } },
            page_size: 1
          })
        )
        if (inviterRes.results && inviterRes.results.length > 0) {
          const p = inviterRes.results[0]
          inviterPageId = p.id
          inviter = {
            pageId: p.id,
            userId: p.properties?.Notion用户ID?.rich_text?.[0]?.plain_text || '',
            userCode: cleanRef,
            paidInvites: p.properties?.已邀付费人数?.number || p.properties?.Paid_Invites?.number || 0,
            commissionBalance: p.properties?.返佣余额?.number || p.properties?.Commission_Balance?.number || 0,
            status: p.properties?.授权状态?.select?.name || p.properties?.Status?.select?.name || 'trialing',
            isPaid: p.properties?.已付费?.checkbox === true || p.properties?.Is_Paid?.checkbox === true
          }
        }
      } catch (_) {}
    }

    if (inviter || inviterPageId) {
      const { commissionRate } = getAffiliateConfig()
      const effectiveRate = commissionRate !== undefined ? commissionRate : 0.2
      const currentInvites = inviter?.paidInvites || 0
      const currentCommission = inviter?.commissionBalance || 0
      const currentStatus = inviter?.status || 'trialing'
      const isInviterPermanent = inviter?.isPaid === true || currentStatus === 'permanent_pro'

      let newInvites = currentInvites
      let commissionEarned = 0

      // 无论买家是永久版还是月度版，只要订单金额有效 (amount > 0)，邀请人均获得 20% 返现
      if (amount > 0) {
        commissionEarned = Math.round(amount * effectiveRate * 100) / 100
      }

      if (!isMonthly) {
        newInvites = currentInvites + 1
      }

      const newCommission = Math.round((currentCommission + commissionEarned) * 100) / 100

      const updatedInviter = {
        ...(inviter || {}),
        pageId: inviterPageId,
        paidInvites: newInvites,
        commissionBalance: newCommission,
        status: currentStatus,
        isPaid: isInviterPermanent
      }
      await setLedgerCache(`clipper:code:${cleanRef}`, updatedInviter)
      if (inviter?.userId) {
        await setLedgerCache(`clipper:user:${inviter.userId}`, updatedInviter)
      }

      inviterUpdateProps = {
        已邀付费人数: { number: newInvites },
        返佣余额: { number: newCommission }
      }
    }
  }

  // 5. 准备买家 Notion 回写 Props
  const now = new Date()
  const paidAtISO = new Date(now.getTime() + 8 * 3600 * 1000).toISOString().slice(0, 19).replace('T', ' ')

  const buyerUpdateProps = {
    支付时间: { rich_text: [{ type: 'text', text: { content: paidAtISO } }] }
  }
  if (paymentMethod) {
    buyerUpdateProps.支付方式 = { select: { name: paymentMethod } }
  }
  if (formattedAmount) {
    buyerUpdateProps.实收金额 = { rich_text: [{ type: 'text', text: { content: formattedAmount } }] }
  }
  if (buyerStatus === 'permanent_pro') {
    buyerUpdateProps.授权状态 = { select: { name: 'permanent_pro' } }
    buyerUpdateProps.已付费 = { checkbox: true }
  } else if (buyerExpiresAt > 0) {
    buyerUpdateProps.授权状态 = { select: { name: 'trialing' } }
    buyerUpdateProps.已付费 = { checkbox: false }
    buyerUpdateProps.到期时间 = { number: buyerExpiresAt }
  }

  if (outTradeNo) {
    buyerUpdateProps.订单号 = { rich_text: [{ type: 'text', text: { content: outTradeNo } }] }
  }
  if (cleanEmail && EMAIL_RE.test(cleanEmail)) {
    buyerUpdateProps.邮箱 = { email: cleanEmail.slice(0, 100) }
  }

  const buyerCreateProps = {
    专属码: {
      title: [{ type: 'text', text: { content: userCode } }]
    },
    Notion用户ID: {
      rich_text: [{ type: 'text', text: { content: cleanUid } }]
    },
    授权状态: { select: { name: buyerStatus } },
    已付费: { checkbox: buyerIsPaid },
    支付时间: { rich_text: [{ type: 'text', text: { content: paidAtISO } }] },
    已邀付费人数: { number: 0 },
    返佣余额: { number: 0 }
  }
  if (paymentMethod) {
    buyerCreateProps.支付方式 = { select: { name: paymentMethod } }
  }
  if (formattedAmount) {
    buyerCreateProps.实收金额 = { rich_text: [{ type: 'text', text: { content: formattedAmount } }] }
  }
  if (buyerExpiresAt > 0) {
    buyerCreateProps.到期时间 = { number: buyerExpiresAt }
  }
  if (outTradeNo) {
    buyerCreateProps.订单号 = { rich_text: [{ type: 'text', text: { content: outTradeNo } }] }
  }
  if (cleanEmail && EMAIL_RE.test(cleanEmail)) {
    buyerCreateProps.邮箱 = { email: cleanEmail.slice(0, 100) }
  }
  if (cleanRef && isValidUserCode(cleanRef) && !isSelfReferral) {
    buyerCreateProps.邀请人 = { rich_text: [{ type: 'text', text: { content: cleanRef } }] }
  }

  // 6. 推入异步队列执行原子写入
  enqueueSyncJob(async (notion) => {
    const databaseId = process.env.NOTION_CLIPPER_DATABASE_ID || process.env.NOTION_TOKEN_DATABASE_ID

    try {
      if (buyerPageId) {
        await withRetry(() =>
          notion.pages.update({
            page_id: buyerPageId,
            properties: buyerUpdateProps
          })
        )
      } else {
        const newPage = await withRetry(() =>
          notion.pages.create({
            parent: { database_id: databaseId },
            properties: buyerCreateProps
          })
        )
        buyerRecord.pageId = newPage.id
        if (cleanUid) {
          await setLedgerCache(`clipper:user:${cleanUid}`, buyerRecord, 86400 * 30)
        }
      }
    } catch (err) {
      const isArchivedError = Boolean(
        buyerPageId && err && (
          err.message?.includes('archived') ||
          err.message?.includes('is archived') ||
          err.code === 'object_not_found' ||
          err.status === 404
        )
      )

      if (isArchivedError) {
        console.warn('[notion-clipper-ledger] 目标页面已归档或不存在，自动降级为创建新页面:', err.message)
        buyerPageId = null
        try {
          const newPage = await withRetry(() =>
            notion.pages.create({
              parent: { database_id: databaseId },
              properties: buyerCreateProps
            })
          )
          buyerRecord.pageId = newPage.id
          if (cleanUid) {
            await setLedgerCache(`clipper:user:${cleanUid}`, buyerRecord, 86400 * 30)
          }
          if (userCode && !isGuestUserCode(userCode)) {
            await setLedgerCache(`clipper:code:${userCode}`, buyerRecord, 86400 * 30)
          }
        } catch (createErr) {
          if (createErr && createErr.message && (createErr.message.includes('支付方式') || createErr.message.includes('实收金额') || createErr.code === 'validation_error')) {
            const fallbackCreate = { ...buyerCreateProps }
            delete fallbackCreate.支付方式
            delete fallbackCreate.实收金额
            const newPage = await withRetry(() => notion.pages.create({ parent: { database_id: databaseId }, properties: fallbackCreate }))
            buyerRecord.pageId = newPage.id
            if (cleanUid) {
              await setLedgerCache(`clipper:user:${cleanUid}`, buyerRecord, 86400 * 30)
            }
          } else {
            throw createErr
          }
        }
      } else if (err && err.message && (err.message.includes('支付方式') || err.message.includes('实收金额') || err.code === 'validation_error')) {
        console.warn('[notion-clipper-ledger] Notion DB schema 缺少新增字段，自动降级安全回写:', err.message)
        const fallbackUpdate = { ...buyerUpdateProps }
        delete fallbackUpdate.支付方式
        delete fallbackUpdate.实收金额
        const fallbackCreate = { ...buyerCreateProps }
        delete fallbackCreate.支付方式
        delete fallbackCreate.实收金额
        if (buyerPageId) {
          await withRetry(() => notion.pages.update({ page_id: buyerPageId, properties: fallbackUpdate }))
        } else {
          const newPage = await withRetry(() => notion.pages.create({ parent: { database_id: databaseId }, properties: fallbackCreate }))
          buyerRecord.pageId = newPage.id
          if (cleanUid) {
            await setLedgerCache(`clipper:user:${cleanUid}`, buyerRecord, 86400 * 30)
          }
        }
      } else {
        throw err
      }
    }

    if (inviterPageId && inviterUpdateProps) {
      try {
        await withRetry(() =>
          notion.pages.update({
            page_id: inviterPageId,
            properties: inviterUpdateProps
          })
        )
      } catch (invErr) {
        console.warn('[notion-clipper-ledger] inviter page update error:', invErr.message)
      }
    }
  })

  const token = signLicenseToken({
    userId: cleanUid,
    userCode,
    status: buyerStatus,
    expiresAt: buyerExpiresAt
  })

  return {
    success: true,
    userCode,
    status: buyerStatus,
    expiresAt: buyerExpiresAt,
    isInviterUpgraded,
    license_token: token
  }
}

/**
 * 使用邀请码/卡密/订单号激活永久专业版 (自愈绑定)
 */
async function activateUserLicense({ inviteCode = '', code = '', userId = '', user_id = '', email = '', client = null }) {
  const rawCode = (inviteCode || code || '').trim()
  const cleanUid = (userId || user_id || '').trim().toLowerCase()
  const cleanEmail = (email || '').trim()

  if (!rawCode) {
    return { ok: false, error: '缺少激活码或订单号' }
  }

  const isStandardCode = isValidUserCode(rawCode.toUpperCase())
  const isOrderFormat = /^(creem_|ord_|NN|[0-9a-zA-Z_-]{8,64}$)/i.test(rawCode)

  if (!isStandardCode && !isOrderFormat) {
    return { ok: false, error: '激活码格式无效或订单号格式无效' }
  }

  if (!cleanUid) {
    return { ok: false, error: '缺少 user_id 参数' }
  }

  const canonicalCode = deriveUserCode(cleanUid)
  const databaseId = process.env.NOTION_CLIPPER_DATABASE_ID || process.env.NOTION_TOKEN_DATABASE_ID
  const notion = getNotionClient(client)

  try {
    let queryFilter
    if (isStandardCode) {
      queryFilter = { property: '专属码', title: { equals: rawCode.toUpperCase() } }
    } else {
      queryFilter = { property: '订单号', rich_text: { equals: rawCode } }
    }

    const queryRes = await withRetry(() =>
      notion.databases.query({
        database_id: databaseId,
        filter: queryFilter,
        page_size: 1
      })
    )

    if (!queryRes.results || queryRes.results.length === 0) {
      return { ok: false, error: '未找到对应订单或激活码记录' }
    }

    const page = queryRes.results[0]
    const existingUid =
      page.properties?.Notion用户ID?.rich_text?.[0]?.plain_text ||
      page.properties?.Bound_User_ID?.rich_text?.[0]?.plain_text ||
      ''

    if (existingUid && existingUid !== cleanUid) {
      return { ok: false, error: '该激活码已被其他 Notion 账号绑定，无法重复使用' }
    }

    const claimKey = `clipper:order_claim:${rawCode}`
    const existingClaim = await getLedgerCache(claimKey)
    if (existingClaim && existingClaim.userId && existingClaim.userId !== cleanUid) {
      return { ok: false, error: '该激活码已被其他 Notion 账号绑定，无法重复使用' }
    }

    const isPaid =
      page.properties?.已付费?.checkbox === true ||
      page.properties?.Is_Paid?.checkbox === true ||
      page.properties?.授权状态?.select?.name === 'permanent_pro' ||
      page.properties?.Status?.select?.name === 'permanent_pro'

    if (!isPaid) {
      return { ok: false, error: '该订单尚未支付成功或处于未付费状态' }
    }

    // 更新本地缓存
    const userRecord = {
      pageId: page.id,
      userId: cleanUid,
      userCode: canonicalCode,
      status: 'permanent_pro',
      isPaid: true,
      expiresAt: 0,
      paidInvites: 0,
      commissionBalance: 0,
      email: cleanEmail
    }
    await setLedgerCache(`clipper:user:${cleanUid}`, userRecord)
    await setLedgerCache(`clipper:code:${canonicalCode}`, userRecord)
    await setLedgerCache(claimKey, { userId: cleanUid, pageId: page.id }, 86400 * 30)

    // 异步推入队列回写 Notion
    enqueueSyncJob(async (notionClient) => {
      const updateProps = {
        Notion用户ID: { rich_text: [{ type: 'text', text: { content: cleanUid } }] },
        专属码: { title: [{ type: 'text', text: { content: canonicalCode } }] },
        授权状态: { select: { name: 'permanent_pro' } },
        已付费: { checkbox: true },
        支付方式: { select: { name: '卡密激活' } },
        实收金额: { rich_text: [{ type: 'text', text: { content: '¥0.00 (卡密兑换)' } }] }
      }
      if (cleanEmail && EMAIL_RE.test(cleanEmail)) {
        updateProps.邮箱 = { email: cleanEmail.slice(0, 100) }
      }
      try {
        await withRetry(() =>
          notionClient.pages.update({
            page_id: page.id,
            properties: updateProps
          })
        )
      } catch (err) {
        if (err && err.message && (err.message.includes('支付方式') || err.message.includes('实收金额') || err.code === 'validation_error')) {
          delete updateProps.支付方式
          delete updateProps.实收金额
          await withRetry(() =>
            notionClient.pages.update({
              page_id: page.id,
              properties: updateProps
            })
          )
        } else {
          throw err
        }
      }
    })

    const token = signLicenseToken({
      userId: cleanUid,
      userCode: canonicalCode,
      status: 'permanent_pro',
      expiresAt: 0
    })

    return {
      ok: true,
      active: true,
      user_code: canonicalCode,
      status: 'permanent_pro',
      license_token: token,
      message: '激活成功，已升级为永久专业版'
    }
  } catch (err) {
    console.error('[notion-clipper-ledger] activateUserLicense 异常', err)
    return { ok: false, error: err.message || '激活码核销失败' }
  }
}

/**
 * 统一验证并消费 6 位邮箱验证码 OTP (防暴力破解 + 防截流)
 */
async function verifyAndConsumeOtp({ userId, email, userCode, verifyCode, expectedScene = 'withdraw' }) {
  const cleanCode = (verifyCode || '').trim()
  if (!cleanCode) {
    return {
      ok: false,
      require_verify_code: true,
      is_account_changed: true,
      error: '检测到收款账号变动，已启动安全保护，请输入您的 Notion 注册邮箱验证码'
    }
  }

  const keysToCheck = []
  if (userId) {
    keysToCheck.push(`clipper:otp:${userId.trim().toLowerCase()}`)
    if (userId !== userId.trim().toLowerCase()) {
      keysToCheck.push(`clipper:otp:${userId}`)
    }
  }
  if (email) keysToCheck.push(`clipper:otp:${email.toLowerCase()}`)
  if (userCode) keysToCheck.push(`clipper:otp:${userCode.toUpperCase()}`)

  let otpData = null

  for (const k of keysToCheck) {
    if (redisClient && typeof redisClient.get === 'function') {
      try {
        const raw = await redisClient.get(k)
        if (raw) {
          otpData = typeof raw === 'string' ? JSON.parse(raw) : raw
          break
        }
      } catch (_) {}
    }
    const memEntry = await getLedgerCache(k)
    if (memEntry) {
      otpData = memEntry
      break
    }
  }

  if (!otpData || !otpData.hash) {
    return { ok: false, error: '验证码已过期或未发送，请重新获取' }
  }

  if (otpData.scene && expectedScene && otpData.scene !== expectedScene) {
    return { ok: false, error: '验证码业务用途不符，请重新获取' }
  }

  let attempts = otpData.attempts || 0
  if (attempts >= 5) {
    for (const k of keysToCheck) {
      if (redisClient && typeof redisClient.del === 'function') {
        try { await redisClient.del(k) } catch (_) {}
      }
      await delLedgerCache(k)
    }
    return { ok: false, error: '验证码错误次数过多已作废，请重新获取' }
  }

  const inputHash = crypto.createHash('sha256').update(cleanCode).digest()
  let isHashValid = false
  try {
    const expectedHashBuf = Buffer.from(otpData.hash, 'hex')
    if (inputHash.length === expectedHashBuf.length && crypto.timingSafeEqual(inputHash, expectedHashBuf)) {
      isHashValid = true
    }
  } catch (_) {
    isHashValid = false
  }

  if (!isHashValid) {
    attempts += 1
    if (attempts >= 5) {
      for (const k of keysToCheck) {
        if (redisClient && typeof redisClient.del === 'function') {
          try { await redisClient.del(k) } catch (_) {}
        }
        await delLedgerCache(k)
      }
      return { ok: false, error: '验证码错误次数过多已作废，请重新获取' }
    }
    const updatedPayload = { ...otpData, attempts }
    const remainingTtl = Math.max(1, Math.floor(((otpData.createdAt || Date.now()) + 300000 - Date.now()) / 1000))
    for (const k of keysToCheck) {
      if (redisClient && typeof redisClient.set === 'function') {
        try { await redisClient.set(k, JSON.stringify(updatedPayload), 'EX', remainingTtl) } catch (_) {}
      }
      await setLedgerCache(k, updatedPayload, remainingTtl)
    }
    return { ok: false, error: '验证码错误，请重新输入' }
  }

  // 验证码匹配成功，消费销毁验证码
  for (const k of keysToCheck) {
    if (redisClient && typeof redisClient.del === 'function') {
      try { await redisClient.del(k) } catch (_) {}
    }
    await delLedgerCache(k)
  }

  return { ok: true }
}

/**
 * 判断两个 Wise 收款信息是否一致
 */
function isWiseInfoMatching(existingWise, newWise) {
  if (!existingWise || typeof existingWise !== 'object') return false
  if (!newWise || typeof newWise !== 'object') return false

  const existingMode = (existingWise.mode || 'email').toLowerCase()
  const newMode = (newWise.mode || 'email').toLowerCase()

  if (existingMode !== newMode) return false

  const exName = (existingWise.recipient_name || existingWise.recipientName || '').trim().toLowerCase()
  const nwName = (newWise.recipient_name || newWise.recipientName || '').trim().toLowerCase()
  if (exName && nwName && exName !== nwName) return false

  if (newMode === 'email') {
    const exEmail = (existingWise.recipient_email || existingWise.email || '').trim().toLowerCase()
    const nwEmail = (newWise.recipient_email || newWise.email || '').trim().toLowerCase()

    if (!exEmail || !nwEmail) return false
    if (exEmail !== nwEmail) return false
    return true
  }

  if (newMode === 'bank') {
    const exCurrency = (existingWise.currency || '').trim().toUpperCase()
    const nwCurrency = (newWise.currency || '').trim().toUpperCase()
    if (exCurrency && nwCurrency && exCurrency !== nwCurrency) return false

    const exCountry = (existingWise.country || '').trim().toUpperCase()
    const nwCountry = (newWise.country || '').trim().toUpperCase()
    if (exCountry && nwCountry && exCountry !== nwCountry) return false

    const exDetails = existingWise.details || {}
    const nwDetails = newWise.details || {}

    const exIban = (exDetails.iban || exDetails.IBAN || '').trim().toLowerCase()
    const nwIban = (nwDetails.iban || nwDetails.IBAN || '').trim().toLowerCase()
    if (exIban || nwIban) {
      if (exIban !== nwIban) return false
    }

    const exAcct = (exDetails.account_number || exDetails.accountNumber || '').trim()
    const nwAcct = (nwDetails.account_number || nwDetails.accountNumber || '').trim()
    if (exAcct || nwAcct) {
      if (exAcct !== nwAcct) return false
    }

    const exRouting = (exDetails.routing_number || exDetails.routingNumber || '').trim()
    const nwRouting = (nwDetails.routing_number || nwDetails.routingNumber || '').trim()
    if (exRouting || nwRouting) {
      if (exRouting !== nwRouting) return false
    }

    const exSort = (exDetails.sort_code || exDetails.sortCode || '').replace(/[\s-]/g, '').trim()
    const nwSort = (nwDetails.sort_code || nwDetails.sortCode || '').replace(/[\s-]/g, '').trim()
    if (exSort || nwSort) {
      if (exSort !== nwSort) return false
    }

    const exBsb = (exDetails.bsb || exDetails.BSB || '').replace(/[\s-]/g, '').trim()
    const nwBsb = (nwDetails.bsb || nwDetails.BSB || '').replace(/[\s-]/g, '').trim()
    if (exBsb || nwBsb) {
      if (exBsb !== nwBsb) return false
    }

    return true
  }

  return false
}

/**
 * 提交提现申请工单 (Bearer Token 强鉴权 + 互斥锁与同步扣减)
 */
async function applyWithdrawalUser({
  userId,
  userCode,
  payoutType = 'alipay',
  alipayAccount = '',
  realName = '',
  wiseInfo = null,
  amount,
  token = '',
  password = '',
  verifyCode = '',
  client = null,
  _skipTokenVerifyForTest = false,
  _skipPasswordVerifyForTest = false
}) {
  const cleanUid = (userId || '').trim().toLowerCase()
  const cleanCode = (userCode || '').trim().toUpperCase()

  if (!cleanUid || !cleanCode) {
    return { ok: false, error: '参数不完整：请先登录 Notion 账号后再申请提现' }
  }

  if (deriveUserCode(cleanUid) !== cleanCode || isGuestUserCode(cleanCode)) {
    return { ok: false, error: '专属码与当前 Notion 账号身份不匹配' }
  }

  if (!_skipTokenVerifyForTest) {
    if (!token || typeof token !== 'string') {
      return { ok: false, error: '未授权或 Token 无效' }
    }

    const verified = verifyServerToken(token)
    if (!verified.valid || !verified.active || verified.userId !== cleanUid) {
      return { ok: false, error: '未授权或 Token 无效' }
    }
  }

  const lockKey = `lock:withdraw:${cleanUid}`
  let lockAcquired = false

  try {
    if (redisClient && typeof redisClient.set === 'function') {
      const lockRes = await redisClient.set(lockKey, '1', 'EX', 30, 'NX')
      if (!lockRes) {
        return { ok: false, error: '提现申请正在处理中，请稍后再试' }
      }
      lockAcquired = true
    } else {
      if (memoryCache.has(lockKey)) {
        const entry = memoryCache.get(lockKey)
        if (!entry?.exp || Date.now() < entry.exp) {
          return { ok: false, error: '提现申请正在处理中，请稍后再试' }
        }
      }
      memoryCache.set(lockKey, { val: '1', exp: Date.now() + 30000 })
      lockAcquired = true
    }

    const notion = getNotionClient(client)
    const databaseId = process.env.NOTION_CLIPPER_DATABASE_ID || process.env.NOTION_TOKEN_DATABASE_ID

    const queryFilter = {
      and: [
        { property: 'Notion用户ID', rich_text: { equals: cleanUid } },
        { property: '专属码', title: { equals: cleanCode } }
      ]
    }

    const queryRes = await withRetry(() =>
      notion.databases.query({
        database_id: databaseId,
        filter: queryFilter,
        page_size: 1
      })
    )

    if (!queryRes.results || queryRes.results.length === 0) {
      return { ok: false, error: '未找到对应用户记录' }
    }

    const page = queryRes.results[0]
    const pageId = page.id

    const pendingStatus =
      page.properties?.提现状态?.select?.name ||
      page.properties?.Withdraw_Status?.select?.name
    if (pendingStatus === '待打款') {
      return { ok: false, error: '当前已有提现申请正在处理中，打款完成后方可发起下一笔' }
    }

    const user = extractUserInfoFromPage(page)
    const effectiveCode = (user.code || cleanCode || '').toUpperCase()
    const errKey = `cache:pwd_err:${effectiveCode}`

    if (!_skipPasswordVerifyForTest) {
      let errCount = 0
      const rawCount = await getLedgerCache(errKey)
      if (rawCount) {
        errCount = parseInt(rawCount, 10) || 0
      }

      if (errCount >= 5) {
        return {
          ok: false,
          require_email_verify: true,
          error: '提现密码连续输错已达上限 (5 次)，账号提现已临时锁定，请通过注册邮箱验证码找回重置'
        }
      }

      const cleanPassword = (password || '').trim()
      if (!cleanPassword) {
        return { ok: false, error: '请输入提现安全密码' }
      }
      if (!user.passwordHash) {
        return { ok: false, error: '该账号尚未设置提现密码，请先完成初始设密' }
      }
      if (!verifyPasswordScrypt(cleanPassword, user.passwordHash)) {
        const newErrCount = errCount + 1
        await setLedgerCache(errKey, newErrCount, 86400)

        if (newErrCount >= 5) {
          return {
            ok: false,
            require_email_verify: true,
            error: '提现密码连续输错已达上限 (5 次)，账号提现已临时锁定，请通过注册邮箱验证码找回重置'
          }
        }

        const remaining = 5 - newErrCount
        return {
          ok: false,
          error: `提现密码错误，还可尝试 ${remaining} 次`,
          remaining_attempts: remaining
        }
      }

      // 密码验证成功，清空输错计数
      await delLedgerCache(errKey)
    }

    const currentCommission =
      page.properties?.返佣余额?.number ||
      page.properties?.Commission_Balance?.number ||
      0

    if (currentCommission <= 0) {
      return { ok: false, error: '当前返佣余额为 0，无法申请提现' }
    }

    const withdrawAmount =
      amount !== undefined && amount !== null && !isNaN(Number(amount))
        ? Math.round(Number(amount) * 100) / 100
        : currentCommission

    if (withdrawAmount <= 0) {
      return { ok: false, error: '提现金额必须大于 0' }
    }

    if (withdrawAmount > currentCommission) {
      return { ok: false, error: '提现金额超过可用返佣余额' }
    }

    const configuredThreshold = getLedgerConfig().minWithdrawalAmount
    const minThreshold = configuredThreshold > 0 ? configuredThreshold : 30.0
    if (withdrawAmount < minThreshold) {
      return { ok: false, error: `提现金额 ($${withdrawAmount}) 未达到最低起提门槛 $${Number(minThreshold).toFixed(2)}` }
    }

    const payoutMethod = (payoutType || 'alipay').toLowerCase()
    let boundAlipay = ''
    let boundName = ''
    let wisePayloadStr = ''

    const existingAlipay =
      page.properties?.支付宝账号?.rich_text?.[0]?.plain_text ||
      page.properties?.支付宝账号?.rich_text?.[0]?.text?.content ||
      ''
    const existingName =
      page.properties?.真实姓名?.rich_text?.[0]?.plain_text ||
      page.properties?.真实姓名?.rich_text?.[0]?.text?.content ||
      ''
    const rawWise =
      page.properties?.Wise收款信息?.rich_text?.[0]?.plain_text ||
      page.properties?.Wise收款信息?.rich_text?.[0]?.text?.content ||
      ''
    let existingWise = null
    if (rawWise && typeof rawWise === 'string' && rawWise.trim() !== '') {
      try {
        existingWise = JSON.parse(rawWise)
      } catch (_) {
        existingWise = { mode: 'email', recipient_email: rawWise.trim() }
      }
    }
    const hasAnyExistingPayout = Boolean(existingAlipay || existingWise)

    if (payoutMethod === 'alipay') {
      const inputAlipay = (alipayAccount || '').trim()
      const inputName = (realName || '').trim()

      if (existingAlipay) {
        const isMaskedMatch = inputAlipay && inputAlipay.includes('*')
        const isExactMatch = inputAlipay && inputAlipay.trim().toLowerCase() === existingAlipay.trim().toLowerCase()
        if (inputAlipay && !isMaskedMatch && !isExactMatch) {
          const otpRes = await verifyAndConsumeOtp({
            userId: cleanUid,
            email: user.email,
            userCode: effectiveCode,
            verifyCode
          })
          if (!otpRes.ok) {
            return otpRes
          }
          boundAlipay = inputAlipay
          boundName = inputName || existingName
        } else {
          boundAlipay = existingAlipay
          boundName = existingName || inputName
        }
      } else {
        // 用户尚未绑定过支付宝
        // 关键防御：若该用户此前已绑定过 Wise (已有其他收款方式)，此时新增支付宝出款属于换绑/切换出款，必须验证邮箱 2FA
        if (hasAnyExistingPayout) {
          const otpRes = await verifyAndConsumeOtp({
            userId: cleanUid,
            email: user.email,
            userCode: effectiveCode,
            verifyCode
          })
          if (!otpRes.ok) {
            return otpRes
          }
        }
        boundAlipay = inputAlipay
        boundName = inputName
      }

      if (!boundAlipay || !boundName) {
        return { ok: false, error: '缺少收款支付宝账号或真实姓名，请先绑定收款信息' }
      }
    } else if (payoutMethod === 'wise') {
      if (!wiseInfo || typeof wiseInfo !== 'object') {
        return { ok: false, error: '缺少 Wise 收款人姓名或邮箱收款信息' }
      }
      if (wiseInfo.mode === 'email') {
        const recipientName = (wiseInfo.recipient_name || wiseInfo.recipientName || '').trim()
        const recipientEmail = (wiseInfo.recipient_email || wiseInfo.email || '').trim()
        if (!recipientName) {
          return { ok: false, error: '缺少 Wise 收款人姓名' }
        }
        if (!recipientEmail || !recipientEmail.includes('@')) {
          return { ok: false, error: '缺少有效的 Wise 收款邮箱' }
        }
      } else {
        if (!wiseInfo.recipient_name && !wiseInfo.email && !wiseInfo.recipientName) {
          return { ok: false, error: '缺少 Wise 收款人姓名或邮箱收款信息' }
        }
      }

      if (existingWise) {
        const isMatch = isWiseInfoMatching(existingWise, wiseInfo)
        if (!isMatch) {
          const otpRes = await verifyAndConsumeOtp({
            userId: cleanUid,
            email: user.email,
            userCode: effectiveCode,
            verifyCode
          })
          if (!otpRes.ok) {
            return otpRes
          }
        }
      } else {
        // 用户尚未绑定过 Wise
        // 关键防御：若该用户此前已绑定过支付宝 (已有其他收款方式)，此时新增 Wise 出款属于换绑/切换出款，必须验证邮箱 2FA
        if (hasAnyExistingPayout) {
          const otpRes = await verifyAndConsumeOtp({
            userId: cleanUid,
            email: user.email,
            userCode: effectiveCode,
            verifyCode
          })
          if (!otpRes.ok) {
            return otpRes
          }
        }
      }

      wisePayloadStr = JSON.stringify(wiseInfo).slice(0, 1500)
    } else {
      return { ok: false, error: `不支持的提现方式: ${payoutType}` }
    }

    const newBalance = Math.round((currentCommission - withdrawAmount) * 100) / 100
    const updateProperties = {
      提现状态: { select: { name: '待打款' } },
      申请提现金额: { number: withdrawAmount },
      返佣余额: { number: newBalance },
      提现申请时间: { rich_text: [{ type: 'text', text: { content: new Date().toISOString() } }] }
    }

    if (payoutMethod === 'alipay') {
      updateProperties.支付宝账号 = { rich_text: [{ type: 'text', text: { content: boundAlipay.slice(0, 100) } }] }
      updateProperties.真实姓名 = { rich_text: [{ type: 'text', text: { content: boundName.slice(0, 50) } }] }
    } else if (payoutMethod === 'wise') {
      updateProperties.Wise收款信息 = { rich_text: [{ type: 'text', text: { content: wisePayloadStr } }] }
    }

    await withRetry(() =>
      notion.pages.update({
        page_id: pageId,
        properties: updateProperties
      })
    )

    // 同步刷新本地缓存
    let cached = await getLedgerCache(`clipper:user:${cleanUid}`)
    if (!cached) {
      cached = await getLedgerCache(`clipper:code:${cleanCode}`)
    }
    if (cached) {
      cached.commissionBalance = newBalance
      cached.withdrawalPending = true
      if (payoutMethod === 'alipay') {
        cached.alipayAccount = boundAlipay
        cached.realName = boundName
      }
      await setLedgerCache(`clipper:user:${cleanUid}`, cached)
      await setLedgerCache(`clipper:code:${cleanCode}`, cached)
    } else {
      const userRecord = {
        pageId,
        userId: cleanUid,
        userCode: cleanCode,
        commissionBalance: newBalance,
        withdrawalPending: true,
        ...(payoutMethod === 'alipay' ? { alipayAccount: boundAlipay, realName: boundName } : {})
      }
      await setLedgerCache(`clipper:user:${cleanUid}`, userRecord)
      await setLedgerCache(`clipper:code:${cleanCode}`, userRecord)
    }

    return {
      ok: true,
      message: '提现申请已提交，预计 5 个工作日内审核打款',
      withdraw_amount: withdrawAmount
    }
  } catch (err) {
    console.error('[notion-clipper-ledger] applyWithdrawalUser 异常', err)
    return { ok: false, error: err.message || '提现申请提交失败' }
  } finally {
    if (lockAcquired) {
      try {
        await delLedgerCache(lockKey)
      } catch (_) {}
    }
  }
}

/**
 * 根据专属码查询用户在 Central Notion 中的记录
 */
async function lookupUserByCodeInNotion(userCode, client = null) {
  if (!isValidUserCode(userCode)) return null
  const cleanCode = userCode.trim().toUpperCase()
  try {
    const notion = getNotionClient(client)
    const databaseId = process.env.NOTION_CLIPPER_DATABASE_ID || process.env.NOTION_TOKEN_DATABASE_ID
    if (!databaseId) return null
    const inviterRes = await withRetry(() =>
      notion.databases.query({
        database_id: databaseId,
        filter: { property: '专属码', title: { equals: cleanCode } },
        page_size: 1
      })
    )
    if (inviterRes.results && inviterRes.results.length > 0) {
      const p = inviterRes.results[0]
      return {
        id: p.id,
        pageId: p.id,
        userId: p.properties?.Notion用户ID?.rich_text?.[0]?.plain_text || '',
        userCode: cleanCode,
        paidInvites: p.properties?.已邀付费人数?.number || p.properties?.Paid_Invites?.number || 0,
        commissionBalance: p.properties?.返佣余额?.number || p.properties?.Commission_Balance?.number || 0,
        status: p.properties?.授权状态?.select?.name || p.properties?.Status?.select?.name || 'trialing',
        isPaid: p.properties?.已付费?.checkbox === true || p.properties?.Is_Paid?.checkbox === true
      }
    }
    return null
  } catch (err) {
    console.error('[notion-clipper-ledger] lookupUserByCodeInNotion 异常', err)
    return null
  }
}

/**
 * 提取 Notion 数据库页面记录中的关键用户信息与提现实体
 * @param {object} page Notion Page Object
 * @returns {object} 标准化用户实体
 */
function extractUserInfoFromPage(page) {
  if (!page || !page.properties) {
    return {
      page: null,
      pageId: '',
      email: '',
      userId: '',
      userCode: '',
      passwordHash: '',
      status: 'trialing',
      expiresAt: 0,
      isPaid: false,
      commissionBalance: 0,
      paidInvites: 0
    }
  }

  const props = page.properties

  const email =
    props['邮箱']?.email ||
    props['Email']?.email ||
    props['邮箱']?.rich_text?.[0]?.plain_text ||
    props['邮箱']?.rich_text?.[0]?.text?.content ||
    props['Email']?.rich_text?.[0]?.plain_text ||
    props['Email']?.rich_text?.[0]?.text?.content ||
    ''

  const userId =
    props['Notion用户ID']?.rich_text?.[0]?.plain_text ||
    props['Notion用户ID']?.rich_text?.[0]?.text?.content ||
    props['Notion用户ID']?.title?.[0]?.plain_text ||
    props['Notion用户ID']?.title?.[0]?.text?.content ||
    page.id ||
    ''

  const userCode =
    props['专属码']?.title?.[0]?.plain_text ||
    props['专属码']?.title?.[0]?.text?.content ||
    props['专属码']?.rich_text?.[0]?.plain_text ||
    props['专属码']?.rich_text?.[0]?.text?.content ||
    ''

  const passwordHash =
    props['提现密码']?.rich_text?.[0]?.plain_text ||
    props['提现密码']?.rich_text?.[0]?.text?.content ||
    ''

  const status =
    props['授权状态']?.select?.name ||
    props['Status']?.select?.name ||
    (props['已付费']?.checkbox ? 'permanent_pro' : 'trialing')

  const expiresAt =
    props['到期时间']?.number ||
    props['Expires_At']?.number ||
    0

  const isPaid = props['已付费']?.checkbox === true || props['Is_Paid']?.checkbox === true
  const commissionBalance = props['返佣余额']?.number || props['Commission_Balance']?.number || 0
  const paidInvites = props['已邀付费人数']?.number || props['Paid_Invites']?.number || 0

  return {
    page,
    pageId: page.id,
    email: email.trim(),
    userId: userId.trim(),
    userCode: userCode.trim().toUpperCase(),
    passwordHash: passwordHash.trim(),
    status: ['permanent_pro', 'expired', 'trialing'].includes(status) ? status : 'trialing',
    expiresAt,
    isPaid,
    commissionBalance,
    paidInvites
  }
}

/**
 * 统一根据 邮箱 / 专属码 / Notion用户ID 检索创作者总账记录并装配标准实体 (深模块)
 * @param {object} notion Notion Client
 * @param {string} databaseId 数据库 ID
 * @param {string} rawAccount 邮箱 / 专属码 / Notion用户ID
 * @returns {Promise<object|null>}
 */
async function findAffiliateUser(notion, databaseId, rawAccount) {
  if (!notion || !databaseId || !rawAccount || typeof rawAccount !== 'string') {
    return null
  }

  const account = rawAccount.trim()
  if (!account) return null

  let queryRes = null

  if (account.includes('@')) {
    try {
      queryRes = await notion.databases.query({
        database_id: databaseId,
        filter: { property: '邮箱', email: { equals: account } },
        page_size: 1
      })
    } catch (err) {
      try {
        queryRes = await notion.databases.query({
          database_id: databaseId,
          filter: { property: 'Email', email: { equals: account } },
          page_size: 1
        })
      } catch (_) {
        throw err
      }
    }
  } else {
    const cleanCode = account.toUpperCase()
    queryRes = await notion.databases.query({
      database_id: databaseId,
      filter: { property: '专属码', title: { equals: cleanCode } },
      page_size: 1
    })

    if (!queryRes || !queryRes.results || queryRes.results.length === 0) {
      queryRes = await notion.databases.query({
        database_id: databaseId,
        filter: { property: '专属码', rich_text: { equals: cleanCode } },
        page_size: 1
      })
    }

    if ((!queryRes || !queryRes.results || queryRes.results.length === 0) && account.includes('-')) {
      queryRes = await notion.databases.query({
        database_id: databaseId,
        filter: { property: 'Notion用户ID', rich_text: { equals: account } },
        page_size: 1
      })
    }
  }

  if (!queryRes || !queryRes.results || queryRes.results.length === 0) {
    return null
  }

  return extractUserInfoFromPage(queryRes.results[0])
}

module.exports = {
  fulfillClipperOrder,
  deriveUserCode,
  isGuestUserCode,
  isValidUserCode,
  lookupUserByCodeInNotion,
  GUEST_USER_CODE,
  NOTION_CODE_SALT,
  getNotionClient,
  applyTrialUser,
  checkHeartbeatUser,
  applyWithdrawalUser,
  activateUserLicense,
  signLicenseToken,
  verifyServerToken,
  getEd25519PublicKeySpkiB64,
  getAffiliateConfig,
  getLedgerConfig,
  getLedgerConfigAsync,
  getPricingPayload,
  getPricingPayloadAsync,
  setRuntimeConfig,
  clearRuntimeConfig,
  getSyncQueueLength,
  flushSyncQueueForTest,
  resetLedgerStateForTest,
  setDefaultNotionClientForTest,
  getLedgerCache,
  setLedgerCache,
  delLedgerCache,
  setRedisClientForTest,
  getMemoryCacheForTest,
  hashPasswordScrypt,
  verifyPasswordScrypt,
  findAffiliateUser,
  extractUserInfoFromPage,
  initServerKeyPair,
  verifyAndConsumeOtp,
  isWiseInfoMatching
}

