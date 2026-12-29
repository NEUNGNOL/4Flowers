const allowedOrigins = new Set([
  'https://neungnol.github.io',
  'http://localhost:5173',
  'http://127.0.0.1:5173',
])

// Allow only the assigned production origin, never all Vercel tenants.
const webOrigin = Deno.env.get('FLOWERS_WEB_ORIGIN')?.trim()
if (webOrigin) {
  try {
    const url = new URL(webOrigin)
    if (url.protocol === 'https:' && url.pathname === '/' && !url.search
      && !url.hash && !url.username && !url.password && !url.hostname.includes('*')) {
      allowedOrigins.add(url.origin)
    }
  } catch {
    console.warn('Invalid FLOWERS_WEB_ORIGIN')
  }
}

export function corsHeaders(request: Request) {
  const origin = request.headers.get('origin')
  const allowOrigin =
    origin && allowedOrigins.has(origin) ? origin : undefined

  return {
    ...(allowOrigin ? { 'Access-Control-Allow-Origin': allowOrigin } : {}),
    'Access-Control-Allow-Headers':
      'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Vary': 'Origin',
  }
}

export function jsonResponse(
  request: Request,
  body: unknown,
  status = 200,
) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders(request),
      'Content-Type': 'application/json',
    },
  })
}

export function errorResponse(
  request: Request,
  message: string,
  status: number,
) {
  return jsonResponse(request, { error: message }, status)
}
