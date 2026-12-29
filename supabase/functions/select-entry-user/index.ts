import {
  corsHeaders,
  errorResponse,
  jsonResponse,
} from '../_shared/cors.ts'
import {
  hashText,
  isUuid,
  normalizeEntryKey,
} from '../_shared/grant.ts'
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

  let body: { grantToken?: unknown; profileId?: unknown }
  try {
    body = await request.json()
  } catch {
    return errorResponse(request, 'Invalid request', 400)
  }

  const grantToken = normalizeEntryKey(body.grantToken)
  if (!grantToken || !isUuid(body.profileId)) {
    return errorResponse(request, 'Invalid request', 400)
  }

  const supabase = createServiceClient()
  const grantTokenHash = await hashText(grantToken)
  const { data: grant, error: grantError } = await supabase
    .from('entry_grants')
    .select('id')
    .eq('grant_token_hash', grantTokenHash)
    .gt('expires_at', new Date().toISOString())
    .is('selected_profile_id', null)
    .is('auth_uid', null)
    .maybeSingle()

  if (grantError) {
    return errorResponse(request, 'Request could not be processed', 500)
  }

  if (!grant) {
    return errorResponse(request, 'Invalid entry grant', 401)
  }

  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('id')
    .eq('id', body.profileId)
    .maybeSingle()

  if (profileError) {
    return errorResponse(request, 'Request could not be processed', 500)
  }

  if (!profile) {
    return errorResponse(request, 'Invalid user selection', 400)
  }

  const { data: updated, error: updateError } = await supabase
    .from('entry_grants')
    .update({
      selected_profile_id: body.profileId,
      selected_at: new Date().toISOString(),
    })
    .eq('id', grant.id)
    .is('selected_profile_id', null)
    .gt('expires_at', new Date().toISOString())
    .select('id')
    .maybeSingle()

  if (updateError) {
    return errorResponse(request, 'Request could not be processed', 500)
  }

  if (!updated) {
    return errorResponse(request, 'User selection has already been used', 409)
  }

  return jsonResponse(request, { selected: true })
})
