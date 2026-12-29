const allowedOrigins = new Set([
  'https://neungnol.github.io',
  'http://localhost:5173',
  'http://127.0.0.1:5173',
])

export function corsHeaders(request: Request) {
  const origin = request.headers.get('origin')
  const allowOrigin =
    origin && allowedOrigins.has(origin) ? origin : 'null'

  return {
    'Access-Control-Allow-Origin': allowOrigin,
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
