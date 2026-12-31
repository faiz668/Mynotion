const fs = require('fs')
const path = require('path')

describe('Pages _document.js preconnect optimization', () => {
  const docPath = path.resolve(__dirname, '../../pages/_document.js')

  test('_document.js includes preconnect and dns-prefetch for key external domains', () => {
    const content = fs.readFileSync(docPath, 'utf8')
    const expectedDomains = [
      'https://z-pay.cn',
      'https://s3.us-west-2.amazonaws.com',
      'https://file.notion.so',
      'https://notion-api.faiz-world.com'
    ]

    expectedDomains.forEach(domain => {
      expect(content).toContain(`href='${domain}'`)
      const hostOnly = domain.replace('https:', '')
      expect(content).toContain(`href='${hostOnly}'`)
    })

    // Image CDNs must NOT use crossOrigin='anonymous' so non-CORS <img> tags reuse the sockets
    const imageDomains = [
      'https://file.notion.so',
      'https://s3.us-west-2.amazonaws.com'
    ]
    imageDomains.forEach(domain => {
      const regex = new RegExp(`<link[^>]*rel=['"]preconnect['"][^>]*href=['"]${domain}['"][^>]*crossOrigin`, 'i')
      const regexReversed = new RegExp(`<link[^>]*crossOrigin[^>]*href=['"]${domain}['"]`, 'i')
      expect(content).not.toMatch(regex)
      expect(content).not.toMatch(regexReversed)
    })

    // API domain should retain crossOrigin='anonymous'
    expect(content).toMatch(/<link\s+rel=['"]preconnect['"]\s+href=['"]https:\/\/z-pay\.cn['"]\s+crossOrigin=['"]anonymous['"]/)
  })
})
