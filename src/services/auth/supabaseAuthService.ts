import type { AuthService } from '../../types/auth'
import { getSupabaseClient } from '../supabase'

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : 'Authentication failed'
}

function getErrorStatus(error: unknown) {
  if (typeof error !== 'object' || error === null) {
    return null
  }

  const context = 'context' in error ? error.context : null
  if (typeof context !== 'object' || context === null) {
    return null
  }

  return 'status' in context && typeof context.status === 'number'
    ? context.status
    : null
}

export function createSupabaseAuthService(): AuthService {
  const supabase = getSupabaseClient()

  return {
    async verifyEntryKey(entryKey) {
      const { data, error } = await supabase.functions.invoke(
        'verify-entry-key',
        {
          body: { entryKey },
        },
      )

      if (error || !data?.grantToken) {
        if (getErrorStatus(error) === 401) {
          throw new Error('INVALID_ENTRY_KEY')
        }

        throw new Error(getErrorMessage(error))
      }

      return { grantToken: data.grantToken as string }
    },

    async getEntryUsers(grantToken) {
      const { data, error } = await supabase.functions.invoke(
        'get-entry-users',
        {
          body: { grantToken },
        },
      )

      if (error || !Array.isArray(data?.users)) {
        throw new Error(getErrorMessage(error))
      }

      return data.users as Array<{ id: string; name: string }>
    },

    async selectEntryUser(grantToken, profileId) {
      const { error } = await supabase.functions.invoke(
        'select-entry-user',
        {
          body: { grantToken, profileId },
        },
      )

      if (error) {
        throw new Error(getErrorMessage(error))
      }
    },

    async startPersonalAuth() {
      const redirectTo = `${window.location.origin}/4Flowers/`
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo,
          queryParams: {
            prompt: 'select_account',
          },
        },
      })

      if (error) {
        throw new Error(getErrorMessage(error))
      }
    },

    async bindEntryGrant(grantToken) {
      const { error } = await supabase.functions.invoke(
        'bind-entry-grant',
        {
          body: { grantToken },
        },
      )

      if (error) {
        throw new Error(getErrorMessage(error))
      }
    },

    async getSession() {
      const { data, error } = await supabase.auth.getSession()

      if (error) {
        throw new Error(getErrorMessage(error))
      }

      if (!data.session) {
        return null
      }

      const payload = data.session.access_token.split('.')[1]
      const normalized = payload.replaceAll('-', '+').replaceAll('_', '/')
      const padded = normalized.padEnd(
        normalized.length + ((4 - normalized.length % 4) % 4),
        '=',
      )
      const claims = JSON.parse(atob(padded)) as {
        session_id?: unknown
      }

      if (typeof claims.session_id !== 'string') {
        throw new Error('Authentication session is invalid')
      }

      return {
        userId: data.session.user.id,
        sessionId: claims.session_id,
      }
    },

    async getProfiles() {
      const { data, error } = await supabase
        .from('profiles')
        .select('id, name')
        .order('name')

      if (error) {
        throw error
      }

      return data
    },

    async getRegistrationStatus() {
      const { data, error } = await supabase.functions.invoke(
        'get-registration-status',
      )

      if (error || !Array.isArray(data?.slots)) {
        throw new Error(getErrorMessage(error))
      }

      return data.slots as Array<{
        slot_id: string
        name: string
        claimed: boolean
      }>
    },

    async registerParticipant(grantToken, slotId, inviteCode) {
      const { error } = await supabase.functions.invoke(
        'register-participant',
        {
          body: { grantToken, slotId, inviteCode },
        },
      )

      if (error) {
        throw new Error(getErrorMessage(error))
      }
    },

    async signOut() {
      const { error } = await supabase.auth.signOut()

      if (error) {
        throw error
      }
    },

    onAuthStateChange(callback) {
      const { data } = supabase.auth.onAuthStateChange((event) => {
        if (event === 'SIGNED_IN') {
          callback('SIGNED_IN')
        } else if (event === 'SIGNED_OUT') {
          callback('SIGNED_OUT')
        }
      })

      return () => data.subscription.unsubscribe()
    },
  }
}
