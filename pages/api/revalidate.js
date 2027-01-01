import BLOG from '@/blog.config'
import { clearDataCache } from '@/lib/cache/cache_manager'
import { normalizeRevalidationPath } from '@/lib/server/revalidation'
import { timingSafeEqual } from 'node:crypto'
import {
  bootstrapRouteState,
  consumeDirtyPages
} from '@/lib/notion-webhook/consumer'
import { revalidateContentPath } from '@/lib/notion-webhook/revalidateTargets'
import { warmRevalidatedPath } from '@/lib/notion-webhook/warmPath'
import { warmAllContentPaths } from '@/lib/notion-webhook/warmAll'

export const config = {
  api: { bodyParser: { sizeLimit: '32kb' } },
  // Keep compatible with Hobby projects using legacy compute (60s limit).
  maxDuration: 60
}

/**
 * On-Demand Revalidation API
 *
 * 解决 Issue #1020：Notion 内容更新后前端不实时同步
 *
 * 使用方式：
 *   POST /api/revalidate
 *   Authorization: Bearer <REVALIDATION_TOKEN>
 *   Body: { "path": "/article/my-post" }        — 刷新单个页面
 *   Body: { "paths": ["/", "/article/post-1"] }  — 批量刷新
 *   Body: { "all": true }                        — 全站刷新
 *   Body: { "dirty": true } / { "bootstrap": true } / { "warmAll": true } — Mynotion webhook
 *
 * 环境变量：
 *   REVALIDATION_TOKEN — API 鉴权 Token（必须设置）
 */
export default async function handler(req, res) {
  res.setHeader?.('Cache-Control', 'no-store')
  if (req.method !== 'POST') {
    res.setHeader?.('Allow', 'POST')
    return res.status(405).json({
      ok: false,
      message: 'Method Not Allowed. Use POST.'
    })
  }

  // Token 鉴权
  const token = process.env.REVALIDATION_TOKEN || BLOG.REVALIDATION_TOKEN
  if (!token) {
    return res.status(503).json({
      ok: false,
      message: 'Revalidation is disabled: REVALIDATION_TOKEN not set'
    })
  }

  const authHeader = req.headers.authorization || ''
  const receivedToken = authHeader.startsWith('Bearer ')
    ? authHeader.slice(7)
    : req.body?.token || ''

  if (!constantTimeTokenEqual(receivedToken, token)) {
    return res.status(401).json({ ok: false, message: 'Unauthorized' })
  }

  const {
    path,
    paths,
    all,
    invalidateData,
    dirty,
    bootstrap,
    warmAll
  } = req.body || {}
  if (all !== undefined && typeof all !== 'boolean') {
    return res.status(400).json({ ok: false, message: 'all must be a boolean' })
  }
  if (invalidateData !== undefined && typeof invalidateData !== 'boolean') {
    return res
      .status(400)
      .json({ ok: false, message: 'invalidateData must be a boolean' })
  }
  if (all === true && invalidateData === false) {
    return res
      .status(400)
      .json({ ok: false, message: 'all requires data invalidation' })
  }

  const operationCount = [
    path !== undefined && path !== null,
    paths !== undefined && paths !== null,
    all === true,
    dirty === true,
    bootstrap === true,
    warmAll === true
  ].filter(Boolean).length
  if (operationCount > 1) {
    return res.status(400).json({
      ok: false,
      message: 'Choose exactly one revalidation operation'
    })
  }

  try {
    if (dirty === true) {
      try {
        const result = await consumeDirtyPages({
          revalidate: path =>
            revalidateContentPath({
              path,
              revalidateLocal: localPath => res.revalidate(localPath)
            }),
          warmPath: path => warmRevalidatedPath({ path }),
          now: () => Date.now()
        })
        return res.status(200).json({ ok: true, ...result })
      } catch {
        return res.status(503).json({
          ok: false,
          message: 'Dirty revalidation unavailable'
        })
      }
    }

    if (bootstrap === true) {
      try {
        const result = await bootstrapRouteState({ now: () => Date.now() })
        return res.status(200).json({ ok: true, ...result })
      } catch {
        return res.status(503).json({
          ok: false,
          message: 'Route bootstrap unavailable'
        })
      }
    }

    if (warmAll === true) {
      try {
        const result = await warmAllContentPaths({
          revalidate: path =>
            revalidateContentPath({
              path,
              revalidateLocal: localPath => res.revalidate(localPath)
            }),
          warmPath: path => warmRevalidatedPath({ path }),
          concurrency: Number.parseInt(
            process.env.NOTION_REFRESH_WARM_ALL_CONCURRENCY || '3',
            10
          )
        })
        return res.status(result.failed > 0 ? 207 : 200).json({
          ok: result.failed === 0,
          ...result
        })
      } catch {
        return res.status(503).json({
          ok: false,
          message: 'Warm-all revalidation unavailable'
        })
      }
    }

    // 全站刷新：清除本地缓存 + revalidate 首页
    if (all) {
      await clearDataCache()
      const results = []
      try {
        await res.revalidate('/')
        results.push({ path: '/', revalidated: true })
      } catch (e) {
        results.push({ path: '/', revalidated: false, error: e.message })
      }
      return res.status(200).json({
        ok: true,
        message:
          'Full site cache cleared. Homepage revalidated. Other pages will refresh on next visit.',
        results
      })
    }

    // 批量刷新（使用 v4.11.1 normalizeRevalidationPath 防止路径穿越、外部 URL 或 /api/ 绕过）
    const targetPaths = paths !== undefined ? paths : path !== undefined ? [path] : ['/']
    if (
      !Array.isArray(targetPaths) ||
      targetPaths.length === 0 ||
      targetPaths.length > 500
    ) {
      return res.status(400).json({
        ok: false,
        message: 'Provide between 1 and 500 local paths'
      })
    }
    const normalizedPaths = targetPaths.map(normalizeRevalidationPath)
    if (normalizedPaths.some(value => !value || value.startsWith('/api/'))) {
      return res.status(400).json({
        ok: false,
        message: 'Invalid local page path'
      })
    }
    if (invalidateData) {
      await clearDataCache()
    }

    const results = []
    for (const normalizedPath of normalizedPaths) {
      try {
        await res.revalidate(normalizedPath)
        results.push({ path: normalizedPath, revalidated: true })
      } catch (e) {
        results.push({
          path: normalizedPath,
          revalidated: false,
          error: e.message
        })
      }
    }

    return res.status(200).json({
      ok: true,
      message: `Revalidated ${results.filter(r => r.revalidated).length}/${results.length} paths`,
      results
    })
  } catch (error) {
    console.error(
      '[revalidate] Error:',
      error instanceof Error ? error.name : 'Error'
    )
    return res.status(500).json({
      ok: false,
      message: 'Revalidation failed'
    })
  }
}

function constantTimeTokenEqual(received, expected) {
  if (typeof received !== 'string' || typeof expected !== 'string') return false
  const receivedBytes = Buffer.from(received)
  const expectedBytes = Buffer.from(expected)
  return (
    receivedBytes.length === expectedBytes.length &&
    timingSafeEqual(receivedBytes, expectedBytes)
  )
}
