import type { AuthService } from '../../types/auth'

export async function createAuthService(): Promise<AuthService> {
  if (
    import.meta.env.DEV
    && import.meta.env.VITE_USE_REAL_AUTH !== 'true'
  ) {
    if (import.meta.env.DEV) {
      console.info('[Auth] Mock')
    }
    const { createMockAuthService } = await import('./mockAuthService')
    return createMockAuthService()
  }

  if (import.meta.env.DEV) {
    console.info('[Auth] Supabase')
  }
  const { createSupabaseAuthService } =
    await import('./supabaseAuthService')
  return createSupabaseAuthService()
}
