export const PROXY_TOKEN_HEADER = 'x-notion-proxy-token'
export const UPSTREAM_HEADER = 'x-notion-proxy-upstream'
export const CHANNEL_ERROR_HEADER = 'x-notion-proxy-channel-error'

const NOTION_SO_ORIGIN = 'https://www.notion.so'
const NOTION_API_ORIGIN = 'https://api.notion.com'
const JSON_HEADERS = {
  'content-type': 'application/json; charset=utf-8',
  'cache-control': 'no-store'
}

function jsonResponse(body, status, extraHeaders = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...JSON_HEADERS, ...extraHeaders }
  })
}

function isAuthorized(request, env) {
  const configuredToken = env?.NOTION_PROXY_TOKEN
  const suppliedToken = request.headers.get(PROXY_TOKEN_HEADER)
  return Boolean(
    configuredToken &&
      suppliedToken &&
      suppliedToken.length === configuredToken.length &&
      suppliedToken === configuredToken
  )
}

const DEFAULT_UPSTREAM_USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'

async function createUpstreamRequest(request, url, origin) {
  const headers = new Headers(request.headers)
  for (const name of [
    'host',
    'cf-connecting-ip',
    'cf-ray',
    'cf-visitor',
    PROXY_TOKEN_HEADER
  ]) {
    headers.delete(name)
  }
  if (!headers.get('user-agent') || headers.get('user-agent').includes('node')) {
    headers.set(
      'user-agent',
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36'
    )
  }

  const currentUa = headers.get('user-agent') || ''
  if (!currentUa || currentUa.includes('ofetch') || currentUa.includes('node-fetch')) {
    headers.set('user-agent', DEFAULT_UPSTREAM_USER_AGENT)
  }

  const hasBody = !['GET', 'HEAD'].includes(request.method.toUpperCase())
  const body = hasBody ? await request.arrayBuffer() : undefined

  return new Request(`${origin}${url.pathname}${url.search}`, {
    method: request.method,
    headers,
    body,
    redirect: 'manual'
  })
}

export async function handleRequest(
  request,
  env,
  executionCtx,
  fetchImpl = fetch
) {
  const url = new URL(request.url)

  if (request.method === 'GET' && url.pathname === '/health') {
    return jsonResponse({ ok: true }, 200)
  }

  const isV3 = url.pathname.startsWith('/api/v3/')
  const isV1 = url.pathname.startsWith('/v1/')

  if (!isV3 && !isV1) {
    return jsonResponse({ error: 'not_found' }, 404)
  }

  if (!isAuthorized(request, env)) {
    return jsonResponse({ error: 'unauthorized' }, 401)
  }

  if (isV3 && request.method !== 'POST') {
    return jsonResponse({ error: 'method_not_allowed' }, 405, {
      allow: 'POST'
    })
  }

  const origin = isV1 ? NOTION_API_ORIGIN : NOTION_SO_ORIGIN

  try {
    const upstreamRequest = await createUpstreamRequest(request, url, origin)
    const upstream = await fetchImpl(upstreamRequest)
    const headers = new Headers(upstream.headers)
    headers.set('cache-control', 'no-store')
    headers.set(UPSTREAM_HEADER, 'notion')
    headers.delete(CHANNEL_ERROR_HEADER)

    return new Response(upstream.body, {
      status: upstream.status,
      statusText: upstream.statusText,
      headers
    })
  } catch {
    return jsonResponse({ error: 'upstream_unavailable' }, 502, {
      [CHANNEL_ERROR_HEADER]: '1'
    })
  }
}

const worker = {
  fetch(request, env, executionCtx) {
    return handleRequest(request, env, executionCtx)
  }
}

export default worker
