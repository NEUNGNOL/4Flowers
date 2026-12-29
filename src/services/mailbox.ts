import { getSupabaseClient } from './supabase'
import type { IncomingLetter, IncomingLetterService } from '../types/mailbox'

const mockLetters: IncomingLetter[] = [
  {
    id: '10000000-0000-4000-8000-000000000001',
    senderId: '11111111-1111-4111-8111-111111111111',
    senderName: '가상 사용자 1',
    senderFlowerName: 'Germander',
    senderThemeColor: '#A9A0C6',
    receiverName: '가상 사용자 2',
    content: '가상 편지 본문입니다.\n사진과 음악이 모두 있는 편지예요.',
    photoPath: '/mock/photo-one.jpg',
    youtubeId: '4fOvCwmIOtw',
    isRead: false,
    createdAt: '2026-12-30T10:00:00+09:00',
  },
  {
    id: '10000000-0000-4000-8000-000000000002',
    senderId: '22222222-2222-4222-8222-222222222222',
    senderName: '가상 사용자 2',
    senderFlowerName: 'Tulip Tree',
    senderThemeColor: '#A9B96B',
    receiverName: '가상 사용자 2',
    content: '사진만 있는 가상 편지입니다.',
    photoPath: '/mock/photo-two.jpg',
    youtubeId: null,
    isRead: true,
    createdAt: '2026-12-30T11:00:00+09:00',
  },
  {
    id: '10000000-0000-4000-8000-000000000003',
    senderId: '33333333-3333-4333-8333-333333333333',
    senderName: '가상 사용자 3',
    senderFlowerName: 'Elder Flower',
    senderThemeColor: '#F3E7CF',
    receiverName: '가상 사용자 2',
    content: '음악만 있는 가상 편지입니다.',
    photoPath: null,
    youtubeId: '4fOvCwmIOtw',
    isRead: false,
    createdAt: '2026-12-30T12:00:00+09:00',
  },
  {
    id: '10000000-0000-4000-8000-000000000004',
    senderId: '44444444-4444-4444-8444-444444444444',
    senderName: '가상 사용자 4',
    senderFlowerName: 'Oxalis',
    senderThemeColor: '#E2B94F',
    receiverName: '가상 사용자 2',
    content: `${'긴 편지 테스트 문장입니다.\n'.repeat(30)}마지막 문장입니다.`,
    photoPath: null,
    youtubeId: null,
    isRead: false,
    createdAt: '2026-12-30T13:00:00+09:00',
  },
]

function createRealMailboxService(): IncomingLetterService {
  const supabase = getSupabaseClient()

  return {
    async isEventOpen() {
      const { data, error } = await supabase.rpc('is_event_open')
      if (error) {
        throw error
      }

      return Boolean(data)
    },

    async listIncoming() {
      const { data: session } = await supabase.auth.getSession()
      const receiverId = session.session?.user.id
      if (!receiverId) {
        throw new Error('로그인이 필요해요.')
      }

      const { data, error } = await supabase
        .from('letters')
        .select(`
          id,
          sender_id,
          receiver_id,
          receiver_slot_id,
          content,
          photo_path,
          youtube_id,
          created_at,
          profiles:sender_id (
            name,
            flower_name,
            theme_color
          )
        `)
        .eq('is_sealed', true)
        .neq('sender_id', receiverId)

      if (error) {
        throw error
      }

      const { data: reads, error: readsError } = await supabase
        .from('letter_reads')
        .select('letter_id')
        .eq('receiver_id', receiverId)

      if (readsError) {
        throw readsError
      }

      const readIds = new Set(reads?.map((read) => read.letter_id) ?? [])
      const { data: receiverProfile } = await supabase
        .from('profiles')
        .select('name')
        .eq('id', receiverId)
        .maybeSingle()
      const receiverName = receiverProfile?.name ?? '나'

      return data.map((row) => ({
        id: row.id,
        senderId: row.sender_id,
        senderName: row.profiles.name,
        senderFlowerName: row.profiles.flower_name,
        senderThemeColor: row.profiles.theme_color,
        receiverName,
        content: row.content,
        photoPath: row.photo_path,
        youtubeId: row.youtube_id,
        isRead: readIds.has(row.id),
        createdAt: row.created_at,
      }))
    },

    async recordRead(letterId) {
      const { data: session } = await supabase.auth.getSession()
      const receiverId = session.session?.user.id
      if (!receiverId) {
        throw new Error('로그인이 필요해요.')
      }

      const { error } = await supabase
        .from('letter_reads')
        .upsert(
          {
            letter_id: letterId,
            receiver_id: receiverId,
          },
          {
            onConflict: 'letter_id',
            ignoreDuplicates: true,
          },
        )

      if (error) {
        throw error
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
  }
}

function createMockMailboxService(): IncomingLetterService {
  const readKey = '4flowers-mock-letter-reads'

  return {
    async isEventOpen() {
      return sessionStorage.getItem('4flowers-mock-event-open') === 'true'
    },

    async listIncoming() {
      const reads = new Set<string>(
        JSON.parse(localStorage.getItem(readKey) ?? '[]') as string[],
      )
      return mockLetters.map((letter) => ({
        ...letter,
        isRead: reads.has(letter.id) || letter.isRead,
      }))
    },

    async recordRead(letterId) {
      const reads = new Set<string>(
        JSON.parse(localStorage.getItem(readKey) ?? '[]') as string[],
      )
      reads.add(letterId)
      localStorage.setItem(readKey, JSON.stringify([...reads]))
    },

    async getPhotoUrl(path) {
      return path
    },
  }
}

export function createMailboxService(): IncomingLetterService {
  return import.meta.env.DEV
    && import.meta.env.VITE_USE_REAL_AUTH !== 'true'
    ? createMockMailboxService()
    : createRealMailboxService()
}
