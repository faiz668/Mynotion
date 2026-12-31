const fs = require('fs')
const path = require('path')
const read = file => fs.readFileSync(path.resolve(process.cwd(), file), 'utf8')

describe('private routes stay outside public ISR', () => {

  test.each([
    'pages/api/notion-comments.js',
    'pages/api/subscribe.js'
  ])('%s never imports the public ISR policy', file => {
    expect(read(file)).not.toMatch(/publicContentCache/)
  })
})
