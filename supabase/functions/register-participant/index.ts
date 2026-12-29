import {
  corsHeaders,
  errorResponse,
  jsonResponse,
} from '../_shared/cors.ts'
import { hashText, isUuid, normalizeEntryKey } from '../_shared/grant.ts'
import { createAuthVerifier } from '../_shared/supabase.ts'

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
    const claims = JSON.parse(atob(padded)) as { session_id?: unknown }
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

  let body: { grantToken?: unknown; slotId?: unknown; inviteCode?: unknown }
  try {
    body = await request.json()
  } catch {
    return errorResponse(request, 'Invalid request', 400)
  }

  const grantToken = normalizeEntryKey(body.grantToken)
  const inviteCode = normalizeEntryKey(body.inviteCode)
  if (!grantToken || !inviteCode || !isUuid(body.slotId)) {
    return errorResponse(request, 'Invalid request', 400)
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

  const grantTokenHash = await hashText(grantToken)
  const { data, error } = await authClient.rpc('claim_participant_slot', {
    p_grant_token_hash: grantTokenHash,
    p_slot_id: body.slotId,
    p_invite_code: inviteCode,
    p_auth_uid: userData.user.id,
    p_session_id: sessionId,
  })

  if (error) {
    const message = error.message ?? ''
    if (message.includes('too many')) {
      return errorResponse(request, 'Too many attempts', 429)
    }

    return errorResponse(request, 'Registration could not be completed', 400)
  }

  if (data !== userData.user.id) {
    return errorResponse(request, 'Registration could not be completed', 400)
  }

  return jsonResponse(request, { registered: true })
})
