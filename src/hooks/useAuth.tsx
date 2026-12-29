/* eslint-disable react-refresh/only-export-components */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'

import { createAuthService } from '../services/auth/authService'
import type {
  AuthService,
  AuthStage,
  EntryUser,
  ParticipantSlot,
} from '../types/auth'

const grantStorageKey = '4flowers-entry-grant'
const selectedStorageKey = '4flowers-selected-profile'

interface AuthContextValue {
  stage: AuthStage
  users: EntryUser[]
  participantSlots: ParticipantSlot[]
  selectedSlot: ParticipantSlot | null
  selectedProfileId: string | null
  selectedUserName: string | null
  error: string | null
  verifyEntryKey(entryKey: string): Promise<void>
  loadEntryUsers(): Promise<void>
  selectEntryUser(profileId: string): Promise<void>
  startPersonalAuth(): Promise<void>
  loadParticipantSlots(): Promise<void>
  selectParticipantSlot(slotId: string): void
  registerParticipant(inviteCode: string): Promise<void>
  completeRegistration(): void
  signOut(): Promise<void>
  clearError(): void
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [authService, setAuthService] = useState<AuthService | null>(null)
  const [stage, setStage] = useState<AuthStage>('loading')
  const [users, setUsers] = useState<EntryUser[]>([])
  const [participantSlots, setParticipantSlots] = useState<ParticipantSlot[]>([])
  const [selectedSlotId, setSelectedSlotId] = useState<string | null>(null)
  const [selectedProfileId, setSelectedProfileId] = useState<string | null>(
    sessionStorage.getItem(selectedStorageKey),
  )
  const [error, setError] = useState<string | null>(null)
  const restorePromiseRef = useRef<Promise<void> | null>(null)

  const selectedUserName = useMemo(
    () =>
      users.find((user) => user.id === selectedProfileId)?.name
      ?? null,
    [selectedProfileId, users],
  )

  const selectedSlot = useMemo(
    () =>
      participantSlots.find((slot) => slot.slot_id === selectedSlotId)
      ?? null,
    [participantSlots, selectedSlotId],
  )

  const clearSessionStorage = useCallback(() => {
    sessionStorage.removeItem(grantStorageKey)
    sessionStorage.removeItem(selectedStorageKey)
  }, [])

  const restoreSession = useCallback(
    async (service: AuthService) => {
      if (restorePromiseRef.current) {
        return restorePromiseRef.current
      }

      const promise = (async () => {
        let session
        try {
          session = await service.getSession()
        } catch {
          clearSessionStorage()
          setStage('entry')
          setError('인증 세션을 확인할 수 없습니다.')
          return
        }

        if (!session) {
          setStage('entry')
          return
        }

        const grantToken = sessionStorage.getItem(grantStorageKey)
        if (grantToken) {
          try {
            await service.bindEntryGrant(grantToken)
          } catch {
            // RLS can still validate an existing server-managed grant.
          }
        }

        try {
          const profiles = await service.getProfiles()
          if (!profiles.some((user) => user.id === session.userId)) {
            const slots = await service.getRegistrationStatus()
            if (!grantToken || slots.length === 0) {
              clearSessionStorage()
              setStage('entry')
              setError('입장 키를 다시 입력해 주세요.')
              return
            }

            setParticipantSlots(slots)
            setStage('registration')
            return
          }

          clearSessionStorage()
          setUsers(profiles)
          setSelectedProfileId(session.userId)
          setStage('authenticated')
        } catch {
          setStage('entry')
          setError('로그인을 확인하지 못했어요. 다시 시도해 주세요.')
        }
      })()

      restorePromiseRef.current = promise
      try {
        await promise
      } finally {
        restorePromiseRef.current = null
      }
    },
    [clearSessionStorage],
  )

  useEffect(() => {
    let active = true
    let unsubscribe: (() => void) | undefined

    createAuthService()
      .then((service) => {
        if (!active) {
          return
        }

        setAuthService(service)
        void restoreSession(service)

        unsubscribe = service.onAuthStateChange((event) => {
          if (event === 'SIGNED_IN') {
            window.setTimeout(() => {
              if (active) {
                void restoreSession(service)
              }
            }, 0)
          } else {
            clearSessionStorage()
            setStage('entry')
          }
        })

      })
      .catch(() => {
        if (active) {
          setStage('entry')
          setError('인증 서비스를 시작할 수 없습니다.')
        }
      })

    return () => {
      active = false
      unsubscribe?.()
    }
  }, [clearSessionStorage, restoreSession])

  const verifyEntryKey = useCallback(
    async (entryKey: string) => {
      if (!authService) {
        throw new Error('Authentication service is unavailable')
      }

      setError(null)
      const { grantToken } = await authService.verifyEntryKey(entryKey)
      sessionStorage.setItem(grantStorageKey, grantToken)
      window.setTimeout(() => setStage('login'), 900)
    },
    [authService],
  )

  const loadEntryUsers = useCallback(async () => {
    if (!authService) {
      throw new Error('Authentication service is unavailable')
    }

    const grantToken = sessionStorage.getItem(grantStorageKey)
    if (!grantToken) {
      setStage('entry')
      throw new Error('Entry grant is missing')
    }

    setUsers(await authService.getEntryUsers(grantToken))
  }, [authService])

  const selectEntryUser = useCallback(
    async (profileId: string) => {
      if (!authService) {
        throw new Error('Authentication service is unavailable')
      }

      const grantToken = sessionStorage.getItem(grantStorageKey)
      if (!grantToken) {
        setStage('entry')
        throw new Error('Entry grant is missing')
      }

      await authService.selectEntryUser(grantToken, profileId)
      sessionStorage.setItem(selectedStorageKey, profileId)
      setSelectedProfileId(profileId)
      setStage('login')
    },
    [authService],
  )

  const startPersonalAuth = useCallback(async () => {
    if (!authService) {
      throw new Error('Authentication service is unavailable')
    }

    setError(null)
    await authService.startPersonalAuth()
  }, [authService])

  const loadParticipantSlots = useCallback(async () => {
    if (!authService) {
      throw new Error('Authentication service is unavailable')
    }

    setParticipantSlots(await authService.getRegistrationStatus())
  }, [authService])

  const selectParticipantSlot = useCallback((slotId: string) => {
    setSelectedSlotId(slotId)
    setStage('registration-code')
  }, [])

  const registerParticipant = useCallback(
    async (inviteCode: string) => {
      if (!authService || !selectedSlotId) {
        throw new Error('Participant slot is missing')
      }

      const grantToken = sessionStorage.getItem(grantStorageKey)
      if (!grantToken) {
        throw new Error('Entry grant is missing')
      }

      await authService.registerParticipant(
        grantToken,
        selectedSlotId,
        inviteCode,
      )
      const profiles = await authService.getProfiles()
      setUsers(profiles)
      const registeredSession = await authService.getSession()
      setSelectedProfileId(registeredSession?.userId ?? null)
      setStage('registration-success')
    },
    [authService, selectedSlotId],
  )

  const signOut = useCallback(async () => {
    if (!authService) {
      return
    }

    await authService.signOut()
    clearSessionStorage()
    setSelectedProfileId(null)
    setUsers([])
    setStage('entry')
  }, [authService, clearSessionStorage])

  const completeRegistration = useCallback(() => {
    setStage('authenticated')
  }, [])

  const value = useMemo<AuthContextValue>(
    () => ({
      stage,
      users,
      participantSlots,
      selectedSlot,
      selectedProfileId,
      selectedUserName,
      error,
      verifyEntryKey,
      loadEntryUsers,
      selectEntryUser,
      startPersonalAuth,
      loadParticipantSlots,
      selectParticipantSlot,
      registerParticipant,
      completeRegistration,
      signOut,
      clearError: () => setError(null),
    }),
    [
      error,
      loadEntryUsers,
      selectEntryUser,
      selectedUserName,
      signOut,
      stage,
      startPersonalAuth,
      users,
      participantSlots,
      selectedSlot,
      loadParticipantSlots,
      selectParticipantSlot,
      registerParticipant,
      completeRegistration,
      selectedProfileId,
      verifyEntryKey,
    ],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider')
  }

  return context
}
