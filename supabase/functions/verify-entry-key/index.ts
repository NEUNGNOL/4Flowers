const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

function toBase64Url(value: Uint8Array) {
  return btoa(String.fromCharCode(...value))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replaceAll('=', '')
}

async function constantTimeEqual(value: string, expected: string) {
  const encoder = new TextEncoder()
  const valueDigest = await crypto.subtle.digest('SHA-256', encoder.encode(value))
  const expectedDigest = await crypto.subtle.digest(
    'SHA-256',
    encoder.encode(expected),
  )

  let different = valueDigest.byteLength ^ expectedDigest.byteLength
  const valueBytes = new Uint8Array(valueDigest)
  const expectedBytes = new Uint8Array(expectedDigest)

  for (let index = 0; index < valueBytes.length; index += 1) {
    different |= valueBytes[index] ^ expectedBytes[index]
  }

  return different === 0
}

async function createGrantToken(secret: string) {
  const now = Math.floor(Date.now() / 1000)
  const encoder = new TextEncoder()
  const header = toBase64Url(
    encoder.encode(JSON.stringify({ alg: 'HS256', typ: 'JWT' })),
  )
  const payload = toBase64Url(
    encoder.encode(
      JSON.stringify({
        purpose: '4flowers-entry-grant',
        iat: now,
        exp: now + 300,
        jti: crypto.randomUUID(),
      }),
    ),
  )
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  )
  const signature = await crypto.subtle.sign(
    'HMAC',
    key,
    encoder.encode(`${header}.${payload}`),
  )

  return `${header}.${payload}.${toBase64Url(new Uint8Array(signature))}`
}

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: corsHeaders })
  }

  if (request.method !== 'POST') {
    return new Response('Method Not Allowed', {
      status: 405,
      headers: corsHeaders,
    })
  }

  const entryKeySecret = Deno.env.get('ENTRY_KEY_SECRET')
  const grantSecret = Deno.env.get('ENTRY_KEY_GRANT_SECRET')

  if (!entryKeySecret || !grantSecret) {
    return new Response('Server configuration is incomplete', {
      status: 500,
      headers: corsHeaders,
    })
  }

  let body: { entryKey?: unknown }
  try {
    body = await request.json()
  } catch {
    return new Response('Invalid JSON', {
      status: 400,
      headers: corsHeaders,
    })
  }

  if (
    typeof body.entryKey !== 'string'
    || !(await constantTimeEqual(body.entryKey, entryKeySecret))
  ) {
    return new Response('Invalid entry key', {
      status: 401,
      headers: corsHeaders,
    })
  }

  const grantToken = await createGrantToken(grantSecret)
  return new Response(
    JSON.stringify({
      grantToken,
      expiresInSeconds: 300,
    }),
    {
      status: 200,
      headers: {
        ...corsHeaders,
        'Content-Type': 'application/json',
      },
    },
  )
})
