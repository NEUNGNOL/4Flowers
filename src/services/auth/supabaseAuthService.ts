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

  if ('status' in context && typeof context.status === 'number') {
    return context.status
  }

  return 'status' in error && typeof error.status === 'number'
    ? error.status
    : null
}

function getRetryAfterSeconds(error: unknown): number | null {
  if (typeof error !== 'object' || error === null) {
    return null
  }

  const context = 'context' in error ? error.context : null
  if (
    typeof context === 'object'
    && context !== null
    && 'headers' in context
    && context.headers instanceof Headers
  ) {
    const value = context.headers.get('retry-after')
    const seconds = value ? Number(value) : Number.NaN
    return Number.isFinite(seconds) ? seconds : null
  }

  return null
}

type EntryKeyErrorCode =
  | 'INVALID_ENTRY_KEY'
  | 'JWT_AUTH_ERROR'
  | 'RATE_LIMITED'
  | 'SERVER_CONFIGURATION_ERROR'
  | 'NETWORK_ERROR'
  | 'UNKNOWN_ERROR'

function getEntryKeyErrorCode(
  error: unknown,
  status: number | null,
): EntryKeyErrorCode {
  if (error instanceof TypeError) {
    return 'NETWORK_ERROR'
  }

  if (status === 401) {
    const message = getErrorMessage(error).toLowerCase()
    if (
      message.includes('jwt')
      || message.includes('authorization')
      || message.includes('auth')
    ) {
      return 'JWT_AUTH_ERROR'
    }

    return 'INVALID_ENTRY_KEY'
  }

  if (status === 429) {
    return 'RATE_LIMITED'
  }

  if (status === 500 || status === 503) {
    return 'SERVER_CONFIGURATION_ERROR'
  }

  if (getErrorMessage(error).toLowerCase().includes('fetch')) {
    return 'NETWORK_ERROR'
  }

  return 'UNKNOWN_ERROR'
}

function createEntryKeyError(
  code: EntryKeyErrorCode,
  retryAfterSeconds: number | null = null,
) {
  const messages: Record<EntryKeyErrorCode, string> = {
    INVALID_ENTRY_KEY: '아직 생존을 증명하지 못했어요.',
    JWT_AUTH_ERROR: '인증 정보를 확인하지 못했어요. 다시 로그인해 주세요.',
    RATE_LIMITED: retryAfterSeconds
      ? `${Math.ceil(retryAfterSeconds / 60)}분 후 다시 시도해 주세요.`
      : '요청이 너무 많아요. 잠시 후 다시 시도해 주세요.',
    SERVER_CONFIGURATION_ERROR: '서버 설정을 확인할 수 없어요.',
    NETWORK_ERROR: '네트워크가 불안정해요. 잠시 후 다시 시도해 주세요.',
    UNKNOWN_ERROR: '입장 요청을 처리하지 못했어요.',
  }

  return new Error(code, { cause: messages[code] })
}

export function createSupabaseAuthService(): AuthService {
  const supabase = getSupabaseClient()

  return {
    async verifyEntryKey(entryKey) {
      const normalizedEntryKey = entryKey.trim().normalize('NFC')
      const { data, error } = await supabase.functions.invoke(
        'verify-entry-key',
        {
          body: { entryKey: normalizedEntryKey },
        },
      )

      if (error || !data?.grantToken) {
        const status = getErrorStatus(error)
        const retryAfterSeconds = getRetryAfterSeconds(error)
        if (import.meta.env.DEV) {
          console.warn('[Auth] verify-entry-key response', {
            status,
            code: getEntryKeyErrorCode(error, status),
            hasRetryAfter: retryAfterSeconds !== null,
          })
        }
        const code = getEntryKeyErrorCode(error, status)
        throw createEntryKeyError(code, retryAfterSeconds)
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
      const redirectTo = new URL(import.meta.env.BASE_URL, window.location.origin).href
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
        .from('participant_slots')
        .select('id, name, claimed_by, flower_name, flower_asset, theme_color')
        .order('name')

      if (error) {
        throw error
      }

      return data.map((row) => ({
        id: row.claimed_by ?? row.id,
        name: row.name,
        slotId: row.id,
        flowerName: row.flower_name,
        flowerAsset: row.flower_asset,
        themeColor: row.theme_color,
      }))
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
