import {
  corsHeaders,
  errorResponse,
  jsonResponse,
} from '../_shared/cors.ts'
import {
  constantTimeEqual,
  createOpaqueToken,
  hashText,
  normalizeEntryKey,
} from '../_shared/grant.ts'
import { createServiceClient } from '../_shared/supabase.ts'

function clientIp(request: Request) {
  const forwarded = request.headers.get('x-forwarded-for')
  return forwarded?.split(',')[0]?.trim() || 'unknown'
}

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') {
    return new Response(null, {
      status: 204,
      headers: corsHeaders(request),
    })
  }

  if (request.method !== 'POST') {
    return errorResponse(request, 'Method Not Allowed', 405)
  }

  const entryKeySecret = normalizeEntryKey(Deno.env.get('ENTRY_KEY_SECRET'))
  if (!entryKeySecret) {
    return errorResponse(request, 'Server configuration is incomplete', 500)
  }

  let body: { entryKey?: unknown }
  try {
    body = await request.json()
  } catch {
    return errorResponse(request, 'Invalid request', 400)
  }

  const entryKey = normalizeEntryKey(body.entryKey)
  if (!entryKey) {
    return errorResponse(request, 'Invalid entry key', 401)
  }

  const supabase = createServiceClient()
  const ipHash = await hashText(clientIp(request))
  const cutoff = new Date(Date.now() - 10 * 60 * 1000).toISOString()

  const { error: cleanupError } = await supabase
    .from('entry_attempts')
    .delete()
    .lt('attempted_at', new Date(Date.now() - 60 * 60 * 1000).toISOString())

  if (cleanupError) {
    return errorResponse(request, 'Request could not be processed', 500)
  }

  const { count, error: countError } = await supabase
    .from('entry_attempts')
    .select('id', { count: 'exact', head: true })
    .eq('ip_hash', ipHash)
    .eq('is_success', false)
    .gte('attempted_at', cutoff)

  if (countError) {
    return errorResponse(request, 'Request could not be processed', 500)
  }

  if ((count ?? 0) >= 5) {
    const oldestFailure = await supabase
      .from('entry_attempts')
      .select('attempted_at')
      .eq('ip_hash', ipHash)
      .eq('is_success', false)
      .gte('attempted_at', cutoff)
      .order('attempted_at', { ascending: true })
      .limit(1)
      .maybeSingle()

    const retryAt = oldestFailure.data?.attempted_at
      ? new Date(
          new Date(oldestFailure.data.attempted_at).getTime()
            + 10 * 60 * 1000,
        )
      : new Date(Date.now() + 10 * 60 * 1000)
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((retryAt.getTime() - Date.now()) / 1000),
    )

    return new Response(
      JSON.stringify({ error: 'Too many requests' }),
      {
        status: 429,
        headers: {
          ...corsHeaders(request),
          'Content-Type': 'application/json',
          'Retry-After': String(retryAfterSeconds),
          'Access-Control-Expose-Headers': 'Retry-After',
          'Cache-Control': 'no-store',
        },
      },
    )
  }

  const isValid = await constantTimeEqual(entryKey, entryKeySecret)
  const { error: attemptError } = await supabase
    .from('entry_attempts')
    .insert({
      ip_hash: ipHash,
      is_success: isValid,
      attempted_at: new Date().toISOString(),
    })

  if (attemptError) {
    return errorResponse(request, 'Request could not be processed', 500)
  }

  if (!isValid) {
    return errorResponse(request, 'Invalid entry key', 401)
  }

  const grantToken = createOpaqueToken()
  const grantTokenHash = await hashText(grantToken)
  const expiresAt = new Date(Date.now() + 5 * 60 * 1000).toISOString()
  const { error: grantError } = await supabase
    .from('entry_grants')
    .insert({
      grant_token_hash: grantTokenHash,
      expires_at: expiresAt,
    })

  if (grantError) {
    return errorResponse(request, 'Request could not be processed', 500)
  }

  return jsonResponse(request, {
    grantToken,
    expiresInSeconds: 300,
  })
})
