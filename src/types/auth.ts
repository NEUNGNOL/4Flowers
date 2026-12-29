export interface EntryUser {
  slotId?: string
  id: string
  name: string
  flowerName?: string
  flowerAsset?: string
  themeColor?: string
}

export interface AuthSession {
  userId: string
  sessionId: string
}

export type AuthStage =
  | 'loading'
  | 'entry'
  | 'select-user'
  | 'login'
  | 'registration'
  | 'registration-code'
  | 'registration-success'
  | 'authenticated'

export interface ParticipantSlot {
  slot_id: string
  name: string
  claimed: boolean
}

export interface AuthService {
  verifyEntryKey(entryKey: string): Promise<{ grantToken: string }>
  getEntryUsers(grantToken: string): Promise<EntryUser[]>
  selectEntryUser(
    grantToken: string,
    profileId: string,
  ): Promise<void>
  startPersonalAuth(): Promise<void>
  bindEntryGrant(grantToken: string): Promise<void>
  getSession(): Promise<AuthSession | null>
  getProfiles(): Promise<EntryUser[]>
  getRegistrationStatus(): Promise<ParticipantSlot[]>
  registerParticipant(
    grantToken: string,
    slotId: string,
    inviteCode: string,
  ): Promise<void>
  signOut(): Promise<void>
  onAuthStateChange(
    callback: (event: 'SIGNED_IN' | 'SIGNED_OUT') => void,
  ): () => void
}
