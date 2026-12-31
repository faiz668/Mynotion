const nextConfig = require('@/next.config.js')
const { pathToRegexp } = require('next/dist/compiled/path-to-regexp')

describe('SEC-02 & SEC-05: next.config.js Headers Configuration', () => {
  test('defines route-specific anti-framing for affiliate, activate, and api paths', async () => {
    const headersRules = await nextConfig.headers()
    const sensitiveRules = headersRules.filter(r =>
      r.headers?.some(h => h.key === 'X-Frame-Options' && h.value === 'DENY')
    )
    expect(sensitiveRules.length).toBeGreaterThan(0)
    for (const rule of sensitiveRules) {
      expect(rule.headers).toEqual(
        expect.arrayContaining([
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'Content-Security-Policy', value: "frame-ancestors 'none'" }
        ])
      )
    }

    const compiledRegexes = sensitiveRules.map(r => pathToRegexp(r.source, []))
    const isProtected = path => compiledRegexes.some(rx => rx.test(path))

    // 1. 敏感页面及其所有子路径必须被保护 (DENY)
    expect(isProtected('/affiliate')).toBe(true)
    expect(isProtected('/affiliate/withdraw')).toBe(true)
    expect(isProtected('/activate')).toBe(true)
    expect(isProtected('/activate/card')).toBe(true)
    expect(isProtected('/api/cache')).toBe(true)
    expect(isProtected('/api/license/trial/apply')).toBe(true)

    // 2. 公开博客文章与页面严禁拦截（保障 Notion 嵌入无误）
    expect(isProtected('/')).toBe(false)
    expect(isProtected('/posts/how-to-use')).toBe(false)
    expect(isProtected('/about')).toBe(false)
    expect(isProtected('/affiliate-marketing')).toBe(false)
  })

  test('does not include conflicting Access-Control-Allow-Credentials: true in global wildcard CORS', async () => {
    const headersRules = await nextConfig.headers()
    const globalRule = headersRules.find(r => r.source === '/:path*{/}?' || r.source === '/:path*')
    expect(globalRule).toBeDefined()
    const credHeader = globalRule.headers.find(h => h.key === 'Access-Control-Allow-Credentials')
    expect(credHeader).toBeUndefined()
    const originHeader = globalRule.headers.find(h => h.key === 'Access-Control-Allow-Origin')
    expect(originHeader).toEqual({ key: 'Access-Control-Allow-Origin', value: '*' })
  })

  test('does not inject X-Frame-Options: DENY into global wildcard rule to preserve Notion embeds', async () => {
    const headersRules = await nextConfig.headers()
    const globalRule = headersRules.find(r => r.source === '/:path*{/}?' || r.source === '/:path*')
    expect(globalRule).toBeDefined()
    const frameHeader = globalRule.headers.find(h => h.key === 'X-Frame-Options')
    expect(frameHeader).toBeUndefined()
  })
})
