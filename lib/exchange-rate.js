/**
 * 实时汇率获取与多级缓存模块 (Exchange Rate Service)
 * 供财务核算、海外美元转人民币记账与提现汇率转换使用。
 */

import { getLedgerCache, setLedgerCache } from '@/lib/notion-clipper-ledger'

let memoryExchangeRatesCache = {
  data: null,
  expiresAt: 0
}

let inFlightRatesPromise = null

const EXCHANGE_RATE_TTL_SEC = 6 * 3600 // 6 hours

export function resetExchangeRatesCacheForTest() {
  memoryExchangeRatesCache = {
    data: null,
    expiresAt: 0
  }
  inFlightRatesPromise = null
}

/**
 * 获取 6 小时缓存的实时汇率，网络超时或异常时兜底 7.2
 * @returns {Promise<{ USD_CNY: number, rates?: Object }>}
 */
export async function fetchCachedExchangeRates() {
  const cacheKey = 'cache:exchange_rates:USD'
  const now = Date.now()

  // 1. 优先读取进程内存缓存
  if (memoryExchangeRatesCache.data && memoryExchangeRatesCache.expiresAt > now) {
    return memoryExchangeRatesCache.data
  }

  // 2. 检查 Redis / Ledger 共享缓存
  try {
    const cached = await getLedgerCache(cacheKey)
    if (cached && (cached.USD_CNY || cached.rates)) {
      memoryExchangeRatesCache = {
        data: cached,
        expiresAt: now + EXCHANGE_RATE_TTL_SEC * 1000
      }
      return cached
    }
  } catch (_) {}

  // 3. 网络请求 open.er-api.com (带 3 秒超时，使用单一 in-flight Promise 防止并发击穿)
  if (!inFlightRatesPromise) {
    inFlightRatesPromise = (async () => {
      try {
        let controller
        let timeoutId
        if (typeof AbortController !== 'undefined') {
          controller = new AbortController()
          timeoutId = setTimeout(() => controller.abort(), 3000)
        }

        const response = await fetch('https://open.er-api.com/v6/latest/USD', {
          signal: controller ? controller.signal : undefined
        })
        if (timeoutId) clearTimeout(timeoutId)

        if (response && response.ok) {
          const json = await response.json()
          const rates = json.rates || {}
          const usdCny = rates.CNY || 7.2
          const payload = {
            USD_CNY: usdCny,
            rates
          }

          memoryExchangeRatesCache = {
            data: payload,
            expiresAt: Date.now() + EXCHANGE_RATE_TTL_SEC * 1000
          }

          try {
            await setLedgerCache(cacheKey, payload, EXCHANGE_RATE_TTL_SEC)
          } catch (_) {}

          return payload
        }
      } catch (err) {
        console.warn('[exchange-rates] 获取实时汇率异常，启用兜底 7.2:', err.message)
      } finally {
        inFlightRatesPromise = null
      }
      return null
    })()
  }

  try {
    const fresh = await inFlightRatesPromise
    if (fresh) return fresh
  } catch (_) {}

  return {
    USD_CNY: 7.2,
    rates: { CNY: 7.2 },
    fallback: true
  }
}

