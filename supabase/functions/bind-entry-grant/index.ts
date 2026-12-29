import {
  corsHeaders,
  errorResponse,
  jsonResponse,
} from '../_shared/cors.ts'
import { hashText, normalizeEntryKey } from '../_shared/grant.ts'
import {
  createAuthVerifier,
  createServiceClient,
} from '../_shared/supabase.ts'

function getSessionId(token: string) {
  const payload = token.split('.')[1]
  if (!payload) {
    return null
  }

  try {
    const normalized = payload.replaceAll('-', '+').replaceAll('_', '/')
    const padded = normalized.padEnd(
      normalized.length + ((4 - normalized.length % 4) % 4),
      '=',
    )
    const decoded = atob(padded)
    const claims = JSON.parse(decoded) as { session_id?: unknown }
    return typeof claims.session_id === 'string'
      ? claims.session_id
      : null
  } catch {
    return null
  }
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

  const authHeader = request.headers.get('authorization')
  if (!authHeader?.startsWith('Bearer ')) {
    return errorResponse(request, 'Authentication required', 401)
  }

  let body: { grantToken?: unknown }
  try {
    body = await request.json()
  } catch {
    return errorResponse(request, 'Invalid request', 400)
  }

  const grantToken = normalizeEntryKey(body.grantToken)
  if (!grantToken) {
    return errorResponse(request, 'Invalid entry grant', 401)
  }

  const authClient = createAuthVerifier(authHeader)
  const { data: userData, error: authError } =
    await authClient.auth.getUser()

  if (authError || !userData.user) {
    return errorResponse(request, 'Authentication required', 401)
  }

  const accessToken = authHeader.slice('Bearer '.length)
  const sessionId = getSessionId(accessToken)
  if (!sessionId) {
    return errorResponse(request, 'Authentication session is invalid', 401)
  }

  const supabase = createServiceClient()
  const grantTokenHash = await hashText(grantToken)
  const { data: grant, error: grantError } = await supabase
    .from('entry_grants')
    .select(
      'id, selected_profile_id, auth_uid, auth_session_id, expires_at',
    )
    .eq('grant_token_hash', grantTokenHash)
    .gt('expires_at', new Date().toISOString())
    .maybeSingle()

  if (grantError) {
    return errorResponse(request, 'Request could not be processed', 500)
  }

  if (!grant || (
    grant.selected_profile_id !== null
    && grant.selected_profile_id !== userData.user.id
  )) {
    return errorResponse(request, 'Entry grant does not match user', 403)
  }

  if (grant.auth_uid !== null) {
    if (
      grant.auth_uid === userData.user.id
      && grant.auth_session_id === sessionId
    ) {
      return jsonResponse(request, { bound: true })
    }

    return errorResponse(request, 'Entry grant is already bound', 409)
  }

  const expiresAt = new Date(
    Date.now() + 30 * 24 * 60 * 60 * 1000,
  ).toISOString()
  const { data: updated, error: updateError } = await supabase
    .from('entry_grants')
    .update({
      auth_uid: userData.user.id,
      auth_session_id: sessionId,
      bound_at: new Date().toISOString(),
      expires_at: expiresAt,
    })
    .eq('id', grant.id)
    .is('auth_uid', null)
    .or(`selected_profile_id.is.null,selected_profile_id.eq.${userData.user.id}`)
    .select('id')
    .maybeSingle()

  if (updateError) {
    return errorResponse(request, 'Request could not be processed', 500)
  }

  if (!updated) {
    return errorResponse(request, 'Entry grant is already bound', 409)
  }

  return jsonResponse(request, { bound: true })
})
