/** @jest-environment node */

const fs = require('fs')
const path = require('path')

describe('Nginx static resource proxy_cache configuration', () => {
  const rootDir = path.resolve(__dirname, '../../')
  const cacheConfPath = path.join(rootDir, 'deploy/nginx/notionnext-cache.conf')
  const vhosts = [
    'www.one2agi.com.conf',
    'way.one2agi.com.conf'
  ]

  test('notionnext-cache.conf defines valid proxy_cache_path with keys_zone notionnext_cache', () => {
    expect(fs.existsSync(cacheConfPath)).toBe(true)
    const content = fs.readFileSync(cacheConfPath, 'utf8')
    expect(content).toMatch(/proxy_cache_path\s+\/var\/cache\/nginx\/notionnext/)
    expect(content).toMatch(/keys_zone=notionnext_cache:10m/)
    expect(content).toMatch(/max_size=500m/)
    expect(content).toMatch(/inactive=30d/)
    expect(content).toMatch(/use_temp_path=off/)
  })

  test.each(vhosts)('%s enables proxy_cache for /_next/static/ and static images', (vhost) => {
    const vhostPath = path.join(rootDir, 'deploy/nginx', vhost)
    const content = fs.readFileSync(vhostPath, 'utf8')
    expect(content).toMatch(/location\s+\^~\s+\/_next\/static\//)
    expect(content).toContain('proxy_cache notionnext_cache;')
    expect(content).toContain('proxy_cache_valid 200 365d;')
    expect(content).toContain('add_header X-Cache-Status $upstream_cache_status always;')
    expect(content).toContain('proxy_cache_use_stale error timeout updating http_500 http_502 http_503 http_504;')
    expect(content).toContain('proxy_ignore_headers Set-Cookie;')

    // Verify static cache regex excludes dynamic xml and txt (e.g. sitemap.xml and robots.txt)
    const regexMatch = content.match(/location\s+~\*\s+\\\.\(\?:([^)]+)\)\$/)
    expect(regexMatch).not.toBeNull()
    expect(regexMatch[1].split('|')).not.toContain('xml')
    expect(regexMatch[1].split('|')).not.toContain('txt')
  })

  test.each(vhosts)('%s includes 30d client browser caching headers on static images', (vhost) => {
    const vhostPath = path.join(rootDir, 'deploy/nginx', vhost)
    const content = fs.readFileSync(vhostPath, 'utf8')
    expect(content).toContain('expires 30d;')
    expect(content).toContain('add_header Cache-Control "public, max-age=2592000";')
    expect(content).toContain('proxy_cache_valid 200 30d;')
    expect(content).toContain('add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;')
    // Ensure both static locations have expires 30d and max-age
    const expiresCount = (content.match(/expires 30d;/g) || []).length
    const cacheControlCount = (content.match(/add_header Cache-Control "public, max-age=2592000";/g) || []).length
    expect(expiresCount).toBeGreaterThanOrEqual(2)
    expect(cacheControlCount).toBeGreaterThanOrEqual(2)
  })

  test('way.one2agi.com.conf includes prefix protection for /api/, /_next/static/, and /_next/', () => {
    const content = fs.readFileSync(path.join(rootDir, 'deploy/nginx/way.one2agi.com.conf'), 'utf8')
    expect(content).toMatch(/location\s+\^~\s+\/api\//)
    expect(content).toMatch(/location\s+\^~\s+\/_next\/static\//)
    expect(content).toMatch(/location\s+\^~\s+\/_next\//)
    expect(content).toContain('proxy_pass http://notionnext_way;')
  })

  test('deploy.sh includes notionnext-cache.conf and all vhosts (www, way) in scp and installation', () => {
    const deploySh = fs.readFileSync(path.join(rootDir, '.agents/skills/deploy-one2agi/scripts/deploy.sh'), 'utf8')
    expect(deploySh).toContain('notionnext-cache.conf')
    expect(deploySh).toContain('/etc/nginx/conf.d/')
    expect(deploySh).toContain('/var/cache/nginx/notionnext')

    // Scp must include both vhosts
    expect(deploySh).toMatch(/scp.*deploy\/nginx\/www\.one2agi\.com\.conf/)
    expect(deploySh).toMatch(/scp.*deploy\/nginx\/way\.one2agi\.com\.conf/)

    // Backup, install, and restore logic for way.one2agi.com.conf
    expect(deploySh).toContain('/etc/nginx/sites-enabled/way.one2agi.com.conf')
    expect(deploySh).toContain('/tmp/way.one2agi.com.conf.bak')
    expect(deploySh).toContain('cp /tmp/way.one2agi.com.conf /etc/nginx/sites-enabled/way.one2agi.com.conf')

    // Directory guard and symmetric rollback for www
    expect(deploySh).toContain('mkdir -p /etc/nginx/conf.d')
    expect(deploySh).toContain('rm -f /etc/nginx/sites-enabled/www.one2agi.com.conf')
    expect(deploySh).toMatch(/CLEAR_NGINX_CACHE|PURGE_CACHE/)
  })
})
