export interface IncomingLetter {
  id: string
  senderId: string
  senderName: string
  senderFlowerName: string
  senderThemeColor: string
  receiverName: string
  content: string
  photoPath: string | null
  youtubeId: string | null
  isRead: boolean
  createdAt: string
}

export interface IncomingLetterService {
  isEventOpen(): Promise<boolean>
  listIncoming(): Promise<IncomingLetter[]>
  recordRead(letterId: string): Promise<void>
  getPhotoUrl(path: string): Promise<string>
}
