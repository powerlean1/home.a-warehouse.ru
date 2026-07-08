import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'

import { resolveExportPhoto } from '@/shared/api/exportPhotoTokenService'

export function ExportPhotoPage() {
  const { token } = useParams<{ token: string }>()

  const [photoUrl, setPhotoUrl] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!token) {
      setError('Ссылка недействительна')
      return
    }

    let objectUrl: string | null = null
    let cancelled = false

    void resolveExportPhoto(token).then((result) => {
      if (cancelled) return

      if (!result.ok) {
        setError(
          result.reason === 'expired'
            ? 'Ссылка на фото истекла'
            : 'Фото не найдено или ссылка недействительна',
        )
        return
      }

      objectUrl = URL.createObjectURL(result.blob)
      setPhotoUrl(objectUrl)
    })

    return () => {
      cancelled = true
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl)
      }
    }
  }, [token])

  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-surface px-6 text-center">
        <div>
          <p className="text-lg font-medium text-text-primary">403</p>
          <p className="mt-2 text-text-secondary">{error}</p>
        </div>
      </div>
    )
  }

  if (!photoUrl) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-surface">
        <p className="text-text-secondary">Загрузка фото…</p>
      </div>
    )
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-black p-4">
      <img
        src={photoUrl}
        alt="Экспортированное фото товара"
        className="max-h-screen max-w-full object-contain"
      />
    </div>
  )
}
