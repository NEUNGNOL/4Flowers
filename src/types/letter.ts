export interface LetterDraftPayload {
  id: string
  receiverSlotId: string
  content: string
  photoFile: File | null
  photoRemoved: boolean
  youtubeId: string | null
}

export interface LetterRecord {
  id: string
  receiverSlotId: string
  content: string
  photoPath: string | null
  youtubeId: string | null
  isSealed: boolean
  updatedAt: string
}

export interface LetterWriteCallbacks {
  onSaveDraft(payload: LetterDraftPayload): Promise<void>
  onSeal(payload: LetterDraftPayload): Promise<void>
  onUnseal?(payload: LetterDraftPayload): Promise<void>
  onBack(): void
}
