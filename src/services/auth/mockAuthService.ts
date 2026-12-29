import type {
  AuthService,
  EntryUser,
  ParticipantSlot,
} from '../../types/auth'

const mockUsers: EntryUser[] = [
  {
    id: '11111111-1111-4111-8111-111111111111',
    name: '가상 사용자 1',
    flowerName: 'Germander',
    flowerAsset: '/assets/flowers/germander.svg',
    themeColor: '#A9A0C6',
  },
  {
    id: '22222222-2222-4222-8222-222222222222',
    name: '가상 사용자 2',
    flowerName: 'Tulip Tree',
    flowerAsset: '/assets/flowers/tulip-tree.svg',
    themeColor: '#A9B96B',
  },
  {
    id: '33333333-3333-4333-8333-333333333333',
    name: '가상 사용자 3',
    flowerName: 'Elder Flower',
    flowerAsset: '/assets/flowers/elder-flower.svg',
    themeColor: '#F3E7CF',
  },
  {
    id: '44444444-4444-4444-8444-444444444444',
    name: '가상 사용자 4',
    flowerName: 'Oxalis',
    flowerAsset: '/assets/flowers/oxalis.svg',
    themeColor: '#E2B94F',
  },
  {
    id: '55555555-5555-4555-8555-555555555555',
    name: '가상 사용자 5',
    flowerName: 'Double Cherry Blossom',
    flowerAsset: '/assets/flowers/cherry-blossom.svg',
    themeColor: '#E5A9B5',
  },
]

const grantStorageKey = '4flowers-mock-entry-grant'
const sessionStorageKey = '4flowers-mock-session'
const selectedStorageKey = '4flowers-mock-selected-user'

const mockSlots: ParticipantSlot[] = mockUsers.map((user) => ({
  slot_id: user.id,
  name: user.name,
  claimed: false,
}))

export function createMockAuthService(): AuthService {
  const listeners = new Set<(event: 'SIGNED_IN' | 'SIGNED_OUT') => void>()

  return {
    async verifyEntryKey(entryKey) {
      if (entryKey.trim() !== 'flower-test') {
        throw new Error('INVALID_ENTRY_KEY')
      }

      sessionStorage.setItem(grantStorageKey, 'mock-entry-grant')
      return { grantToken: 'mock-entry-grant' }
    },

    async getEntryUsers(grantToken) {
      if (grantToken !== sessionStorage.getItem(grantStorageKey)) {
        throw new Error('Invalid entry grant')
      }

      return mockUsers
    },

    async selectEntryUser(grantToken, profileId) {
      if (
        grantToken !== sessionStorage.getItem(grantStorageKey)
        || !mockUsers.some((user) => user.id === profileId)
      ) {
        throw new Error('Invalid user selection')
      }

      sessionStorage.setItem(selectedStorageKey, profileId)
    },

    async startPersonalAuth() {
      sessionStorage.setItem(
        sessionStorageKey,
        JSON.stringify({
          userId: '99999999-9999-4999-8999-999999999999',
          sessionId: 'mock-session',
        }),
      )
      listeners.forEach((listener) => listener('SIGNED_IN'))
    },

    async bindEntryGrant() {},

    async getSession() {
      const value = sessionStorage.getItem(sessionStorageKey)
      return value ? JSON.parse(value) as { userId: string; sessionId: string } : null
    },

    async getProfiles() {
      const sessionValue = sessionStorage.getItem(sessionStorageKey)
      const session = sessionValue
        ? JSON.parse(sessionValue) as { userId: string }
        : null
      const isRegistered = mockUsers.some((user) => user.id === session?.userId)
      if (!isRegistered) {
        throw new Error('Profile is not registered')
      }

      return mockUsers.map((user) => ({
        ...user,
        slotId: user.id,
      }))
    },

    async getRegistrationStatus() {
      const registeredId = sessionStorage
        .getItem(sessionStorageKey)
      const userId = registeredId
        ? (JSON.parse(registeredId) as { userId: string }).userId
        : null

      return mockSlots.map((slot) => ({
        ...slot,
        claimed: slot.slot_id === userId,
      }))
    },

    async registerParticipant(grantToken, slotId, inviteCode) {
      if (
        grantToken !== sessionStorage.getItem(grantStorageKey)
        || !mockSlots.some((slot) => slot.slot_id === slotId)
        || inviteCode.trim() !== 'invite-test'
      ) {
        throw new Error('Invalid registration')
      }

      sessionStorage.setItem(selectedStorageKey, slotId)
      sessionStorage.setItem(
        sessionStorageKey,
        JSON.stringify({ userId: slotId, sessionId: 'mock-session' }),
      )
    },

    async signOut() {
      sessionStorage.removeItem(sessionStorageKey)
      sessionStorage.removeItem(grantStorageKey)
      sessionStorage.removeItem(selectedStorageKey)
      listeners.forEach((listener) => listener('SIGNED_OUT'))
    },

    onAuthStateChange(callback) {
      listeners.add(callback)
      return () => listeners.delete(callback)
    },
  }
}
