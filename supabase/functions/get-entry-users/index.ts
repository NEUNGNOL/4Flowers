import {
  corsHeaders,
  errorResponse,
  jsonResponse,
} from '../_shared/cors.ts'
import { hashText, normalizeEntryKey } from '../_shared/grant.ts'
import { createServiceClient } from '../_shared/supabase.ts'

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

  const supabase = createServiceClient()
  const grantTokenHash = await hashText(grantToken)
  const { data: grant, error: grantError } = await supabase
    .from('entry_grants')
    .select('id, selected_profile_id, expires_at')
    .eq('grant_token_hash', grantTokenHash)
    .gt('expires_at', new Date().toISOString())
    .is('auth_uid', null)
    .maybeSingle()

  if (grantError) {
    return errorResponse(request, 'Request could not be processed', 500)
  }

  if (!grant || grant.selected_profile_id !== null) {
    return errorResponse(request, 'Invalid entry grant', 401)
  }

  const { data: users, error: usersError } = await supabase
    .from('profiles')
    .select('id, name')
    .order('name')

  if (usersError) {
    return errorResponse(request, 'Request could not be processed', 500)
  }

  if (!users || users.length !== 5) {
    return errorResponse(request, 'Registered users are unavailable', 503)
  }

  return jsonResponse(request, { users })
})
