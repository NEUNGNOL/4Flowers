import { getSupabaseClient, isSupabaseConfigured } from './supabase'
import type { LetterRecord } from '../types/letter'

interface LetterWriteInput {
  id: string
  receiverSlotId: string
  content: string
  photoFile: File | null
  photoRemoved: boolean
  youtubeId: string | null
  isSealed: boolean
}

interface LetterService {
  listDrafts(): Promise<LetterRecord[]>
  getOpenAt(): Promise<string>
  save(input: LetterWriteInput): Promise<LetterRecord>
  getPhotoUrl(path: string): Promise<string>
  deleteDraft(id: string): Promise<void>
}

async function compressImage(file: File) {
  const bitmap = await createImageBitmap(file)
  const maxDimension = 1600
  const scale = Math.min(1, maxDimension / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  const context = canvas.getContext('2d')

  if (!context) {
    bitmap.close()
    throw new Error('이미지 처리에 실패했어요.')
  }

  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (value) => value ? resolve(value) : reject(new Error('이미지 압축에 실패했어요.')),
      'image/webp',
      0.82,
    )
  })

  return new File([blob], 'letter-photo.webp', { type: 'image/webp' })
}

function createRealLetterService(): LetterService {
  const supabase = getSupabaseClient()

  return {
    async listDrafts() {
      const { data, error } = await supabase
        .from('letters')
        .select('*')
        .order('updated_at', { ascending: false })

      if (error) {
        throw error
      }

      return data
        .filter((row) => row.receiver_slot_id)
        .map((row) => ({
          id: row.id,
          receiverSlotId: row.receiver_slot_id!,
          content: row.content,
          photoPath: row.photo_path,
          youtubeId: row.youtube_id,
          isSealed: row.is_sealed,
          updatedAt: row.updated_at,
        }))
    },

    async getOpenAt() {
      const { data, error } = await supabase
        .from('event_settings')
        .select('open_at')
        .eq('id', 1)
        .single()

      if (error) {
        throw error
      }

      return data.open_at
    },

    async save(input) {
      const { data: session } = await supabase.auth.getSession()
      const senderId = session.session?.user.id
      if (!senderId) {
        throw new Error('로그인이 필요해요.')
      }

      const existing = await supabase
        .from('letters')
        .select('photo_path')
        .eq('id', input.id)
        .maybeSingle()

      if (existing.error) {
        throw existing.error
      }

      const previousPhotoPath = existing.data?.photo_path ?? null
      let photoPath = previousPhotoPath

      if (input.photoFile) {
        const compressed = await compressImage(input.photoFile)
        const filename = `${crypto.randomUUID()}.webp`
        const nextPath = `${senderId}/${input.id}/${filename}`
        const uploaded = await supabase.storage
          .from('letter-photos')
          .upload(nextPath, compressed, {
            contentType: 'image/webp',
            upsert: false,
          })

        if (uploaded.error) {
          throw uploaded.error
        }

        photoPath = nextPath
      } else if (input.photoRemoved && previousPhotoPath) {
        photoPath = null
      }

      const saved = await supabase
        .from('letters')
        .upsert(
          {
            id: input.id,
            sender_id: senderId,
            receiver_slot_id: input.receiverSlotId,
            receiver_id: null,
            content: input.content,
            photo_path: photoPath,
            youtube_id: input.youtubeId,
            is_sealed: input.isSealed,
          },
          { onConflict: 'id' },
        )
        .select()
        .single()

      if (saved.error) {
        throw saved.error
      }

      if (
        previousPhotoPath
        && previousPhotoPath !== photoPath
        && !previousPhotoPath.endsWith('/placeholder')
      ) {
        await supabase.storage
          .from('letter-photos')
          .remove([previousPhotoPath])
      }

      return {
        id: saved.data.id,
        receiverSlotId: input.receiverSlotId,
        content: saved.data.content,
        photoPath: saved.data.photo_path,
        youtubeId: saved.data.youtube_id,
        isSealed: saved.data.is_sealed,
        updatedAt: saved.data.updated_at,
      }
    },

    async getPhotoUrl(path) {
      const { data, error } = await supabase.storage
        .from('letter-photos')
        .createSignedUrl(path, 300)

      if (error) {
        throw error
      }

      return data.signedUrl
    },

    async deleteDraft(id) {
      const { error } = await supabase
        .from('letters')
        .delete()
        .eq('id', id)

      if (error) {
        throw error
      }
    },
  }
}

const mockStorageKey = '4flowers-mock-letters'

function createMockLetterService(): LetterService {
  const read = (): LetterRecord[] => {
    const value = localStorage.getItem(mockStorageKey)
    return value ? JSON.parse(value) as LetterRecord[] : []
  }

  const write = (records: LetterRecord[]) => {
    localStorage.setItem(mockStorageKey, JSON.stringify(records))
  }

  return {
    async listDrafts() {
      return read()
    },

    async getOpenAt() {
      return '2026-12-31T22:00:00+09:00'
    },

    async save(input) {
      const records = read()
      const existingIndex = records.findIndex((record) => record.id === input.id)
      const record: LetterRecord = {
        id: input.id,
        receiverSlotId: input.receiverSlotId,
        content: input.content,
        photoPath: input.photoFile ? URL.createObjectURL(input.photoFile) : null,
        youtubeId: input.youtubeId,
        isSealed: input.isSealed,
        updatedAt: new Date().toISOString(),
      }

      if (existingIndex >= 0) {
        records[existingIndex] = record
      } else {
        records.push(record)
      }

      write(records)
      return record
    },

    async getPhotoUrl(path) {
      return path
    },

    async deleteDraft(id) {
      write(read().filter((record) => record.id !== id))
    },
  }
}

export function createLetterService(): LetterService {
  return import.meta.env.DEV && !isSupabaseConfigured
    ? createMockLetterService()
    : createRealLetterService()
}
