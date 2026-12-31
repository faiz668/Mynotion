/** @jest-environment node */

import {
  CHANNEL_ERROR_HEADER,
  PROXY_TOKEN_HEADER,
  UPSTREAM_HEADER,
  handleRequest
} from '@/cloudflare/notion-api-proxy/src/worker'

const TOKEN = 'test-proxy-token'
const ENV = { NOTION_PROXY_TOKEN: TOKEN }

function proxyRequest(path = '/api/v3/loadPageChunk', init = {}) {
  return new Request(`https://proxy.example.com${path}`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      cookie: 'token_v2=test-notion-token',
      'x-notion-active-user-header': 'user-id',
      [PROXY_TOKEN_HEADER]: TOKEN,
      ...(init.headers || {})
    },
    body: init.body || JSON.stringify({ pageId: 'fixture-page-id' })
  })
}

describe('Cloudflare Notion API proxy', () => {
  test('reports health without exposing configuration', async () => {
    const response = await handleRequest(
      new Request('https://proxy.example.com/health'),
      ENV,
      {},
      jest.fn()
    )

    const body = await response.text()
    expect(response.status).toBe(200)
    expect(JSON.parse(body)).toEqual({ ok: true })
    expect(body).not.toContain(TOKEN)
  })

  test('rejects a missing proxy credential without calling upstream', async () => {
    const fetchImpl = jest.fn()
    const request = proxyRequest('/api/v3/loadPageChunk', {
      headers: { [PROXY_TOKEN_HEADER]: '' }
    })

    const response = await handleRequest(request, ENV, {}, fetchImpl)

    expect(response.status).toBe(401)
    expect(fetchImpl).not.toHaveBeenCalled()
  })

  test.each([
    ['GET', '/api/v3/loadPageChunk', 405],
    ['POST', '/not-allowed', 404]
  ])('rejects %s %s', async (method, path, status) => {
    const request = new Request(`https://proxy.example.com${path}`, {
      method,
      headers: { [PROXY_TOKEN_HEADER]: TOKEN },
      body: method === 'POST' ? '{}' : undefined
    })
    const fetchImpl = jest.fn()

    const response = await handleRequest(request, ENV, {}, fetchImpl)

    expect(response.status).toBe(status)
    expect(fetchImpl).not.toHaveBeenCalled()
  })

  test('forwards a real API transport fixture and removes proxy metadata', async () => {
    const upstreamFixture = {
      recordMap: {
        block: {
          'fixture-page-id': { value: { id: 'fixture-page-id', type: 'page' } }
        }
      }
    }
    let forwardedRequest
    const fetchImpl = jest.fn(request => {
      forwardedRequest = request
      return Promise.resolve(
        new Response(JSON.stringify(upstreamFixture), {
          status: 200,
          headers: { 'content-type': 'application/json' }
        })
      )
    })
    const request = proxyRequest('/api/v3/loadPageChunk?src=initial_load')

    const response = await handleRequest(request, ENV, {}, fetchImpl)

    expect(fetchImpl).toHaveBeenCalledTimes(1)
    expect(forwardedRequest.url).toBe(
      'https://www.notion.so/api/v3/loadPageChunk?src=initial_load'
    )
    expect(forwardedRequest.method).toBe('POST')
    expect(forwardedRequest.headers.get(PROXY_TOKEN_HEADER)).toBeNull()
    expect(forwardedRequest.headers.get('cookie')).toBe(
      'token_v2=test-notion-token'
    )
    expect(forwardedRequest.headers.get('x-notion-active-user-header')).toBe(
      'user-id'
    )
    expect(await forwardedRequest.json()).toEqual({
      pageId: 'fixture-page-id'
    })
    expect(response.headers.get(UPSTREAM_HEADER)).toBe('notion')
    expect(response.headers.get('cache-control')).toBe('no-store')
    expect(await response.json()).toEqual(upstreamFixture)
  })

  test('marks an upstream network exception as a generic channel failure', async () => {
    const fetchImpl = jest.fn(() =>
      Promise.reject(new Error('sensitive upstream detail'))
    )

    const response = await handleRequest(proxyRequest(), ENV, {}, fetchImpl)
    const body = await response.text()

    expect(response.status).toBe(502)
    expect(response.headers.get(CHANNEL_ERROR_HEADER)).toBe('1')
    expect(response.headers.get('cache-control')).toBe('no-store')
    expect(body).not.toContain('sensitive upstream detail')
    expect(body).not.toContain(TOKEN)
  })

  describe('Notion official REST API (/v1/*) proxy', () => {
    test('forwards GET /v1/databases/:id to https://api.notion.com', async () => {
      let forwardedRequest
      const fetchImpl = jest.fn(request => {
        forwardedRequest = request
        return Promise.resolve(
          new Response(JSON.stringify({ object: 'database', id: 'db-123' }), {
            status: 200,
            headers: { 'content-type': 'application/json' }
          })
        )
      })

      const request = new Request('https://proxy.example.com/v1/databases/db-123', {
        method: 'GET',
        headers: {
          [PROXY_TOKEN_HEADER]: TOKEN,
          authorization: 'Bearer ntn_test_secret',
          'notion-version': '2022-06-28'
        }
      })

      const response = await handleRequest(request, ENV, {}, fetchImpl)

      expect(fetchImpl).toHaveBeenCalledTimes(1)
      expect(forwardedRequest.url).toBe('https://api.notion.com/v1/databases/db-123')
      expect(forwardedRequest.method).toBe('GET')
      expect(forwardedRequest.headers.get(PROXY_TOKEN_HEADER)).toBeNull()
      expect(forwardedRequest.headers.get('authorization')).toBe('Bearer ntn_test_secret')
      expect(forwardedRequest.headers.get('notion-version')).toBe('2022-06-28')
      expect(response.status).toBe(200)
      expect(response.headers.get(UPSTREAM_HEADER)).toBe('notion')
      expect(await response.json()).toEqual({ object: 'database', id: 'db-123' })
    })

    test('forwards PATCH /v1/pages/:id with body to https://api.notion.com', async () => {
      let forwardedRequest
      const updatePayload = { properties: { Status: { select: { name: 'Done' } } } }
      const fetchImpl = jest.fn(request => {
        forwardedRequest = request
        return Promise.resolve(
          new Response(JSON.stringify({ object: 'page', id: 'page-456' }), {
            status: 200,
            headers: { 'content-type': 'application/json' }
          })
        )
      })

      const request = new Request('https://proxy.example.com/v1/pages/page-456', {
        method: 'PATCH',
        headers: {
          [PROXY_TOKEN_HEADER]: TOKEN,
          'content-type': 'application/json',
          authorization: 'Bearer ntn_test_secret',
          'notion-version': '2022-06-28'
        },
        body: JSON.stringify(updatePayload)
      })

      const response = await handleRequest(request, ENV, {}, fetchImpl)

      expect(fetchImpl).toHaveBeenCalledTimes(1)
      expect(forwardedRequest.url).toBe('https://api.notion.com/v1/pages/page-456')
      expect(forwardedRequest.method).toBe('PATCH')
      expect(forwardedRequest.headers.get(PROXY_TOKEN_HEADER)).toBeNull()
      expect(await forwardedRequest.json()).toEqual(updatePayload)
      expect(response.status).toBe(200)
      expect(response.headers.get(UPSTREAM_HEADER)).toBe('notion')
    })

    test('rejects unauthorized /v1/* requests without calling upstream', async () => {
      const fetchImpl = jest.fn()
      const request = new Request('https://proxy.example.com/v1/users/me', {
        method: 'GET',
        headers: {
          [PROXY_TOKEN_HEADER]: 'wrong-token'
        }
      })

      const response = await handleRequest(request, ENV, {}, fetchImpl)

      expect(response.status).toBe(401)
      expect(fetchImpl).not.toHaveBeenCalled()
    })
  })
})
