export interface ExportPhotoToken {
  token: string
  photoId?: string
  inlineData?: string
  sessionId: string
  expiresAt: number
  createdAt: string
}
