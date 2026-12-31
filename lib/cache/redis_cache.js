import BLOG from '@/blog.config'
import { siteConfig } from '@/lib/config'
import Redis from 'ioredis'

export const redisClient = BLOG.REDIS_URL
  ? new Redis(BLOG.REDIS_URL, {
      maxRetriesPerRequest: 1,
      enableOfflineQueue: false,
      lazyConnect: true,
      retryStrategy(times) {
        if (times > 2) return null
        return Math.min(times * 100, 1000)
      }
    })
  : {}

if (redisClient && typeof redisClient.on === 'function') {
  redisClient.on('error', () => {
    // 捕获连接异常，避免阻塞页面渲染
  })
}

const cacheTime = Math.trunc(
  siteConfig('NEXT_REVALIDATE_SECOND', BLOG.NEXT_REVALIDATE_SECOND) * 1.5
)

export async function getCache(key) {
  try {
    const data = await redisClient.get(key)
    return data ? JSON.parse(data) : null
  } catch (e) {
    console.error(`redisClient读取失败 ${String(e)}`)
  }
}

export async function setCache(key, data, customCacheTime) {
  try {
    await redisClient.set(
      key,
      JSON.stringify(data),
      'EX',
      customCacheTime || cacheTime
    )
  } catch (e) {
    console.error(`redisClient写入失败 ${String(e)}`)
  }
}

export async function setCacheStrict(key, data, customCacheTime) {
  const result = await redisClient.set(
    key,
    JSON.stringify(data),
    'EX',
    customCacheTime || cacheTime
  )
  if (result !== 'OK') {
    throw new Error(`Redis cache write was not acknowledged for key:${key}`)
  }
}

export async function delCache(key) {
  try {
    await redisClient.del(key)
  } catch (e) {
    console.error(`redisClient删除失败 ${String(e)}`)
  }
}

const RedisCache = { getCache, setCache, setCacheStrict, delCache }
export default RedisCache
