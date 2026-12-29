import type { AuthService } from '../../types/auth'

export async function createAuthService(): Promise<AuthService> {
  if (import.meta.env.DEV) {
    const { createMockAuthService } = await import('./mockAuthService')
    return createMockAuthService()
  }

  const { createSupabaseAuthService } =
    await import('./supabaseAuthService')
  return createSupabaseAuthService()
}
