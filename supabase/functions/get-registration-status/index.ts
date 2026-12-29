import {
  corsHeaders,
  errorResponse,
  jsonResponse,
} from '../_shared/cors.ts'
import { createAuthVerifier } from '../_shared/supabase.ts'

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

  const authClient = createAuthVerifier(authHeader)
  const { data: userData, error: authError } =
    await authClient.auth.getUser()

  if (authError || !userData.user) {
    return errorResponse(request, 'Authentication required', 401)
  }

  const { data, error } = await authClient.rpc('get_registration_status')

  if (error) {
    return errorResponse(request, 'Request could not be processed', 500)
  }

  return jsonResponse(request, { slots: data ?? [] })
})
