import { useId, useRef, useState } from 'react'
import { defaultItemPhoto } from '@/shared/assets/defaultItemPhoto'
import { saveItemPhoto, deleteItemPhoto } from '@/shared/api/photoService'
import { useItemPhotoUrl } from '@/shared/hooks/useItemPhotoUrl'

interface ItemPhotoFieldProps {
  photo?: string
  onPhotoChange: (photo: string | undefined) => void
}

export function ItemPhotoField({ photo, onPhotoChange }: ItemPhotoFieldProps) {
  const photoInputId = useId()
  const photoInputRef = useRef<HTMLInputElement>(null)
  const [error, setError] = useState<string | null>(null)
  const photoUrl = useItemPhotoUrl(photo)

  const handlePhotoChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    setError(null)

    try {
      if (photo) {
        await deleteItemPhoto(photo)
      }
      const photoId = await saveItemPhoto(file)
      onPhotoChange(photoId)
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Не удалось загрузить фото'
      setError(message)
    } finally {
      event.target.value = ''
    }
  }

  const handleRemovePhoto = async () => {
    if (photo) {
      await deleteItemPhoto(photo)
    }
    onPhotoChange(undefined)
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-start gap-5 px-3">
        <div className="h-[112px] w-[90px] shrink-0 overflow-hidden rounded-[20px] bg-surface-muted">
          {photoUrl ? (
            <img src={photoUrl} alt="" className="h-full w-full object-cover" />
          ) : (
            <img
              src={defaultItemPhoto}
              alt=""
              className="h-full w-full object-cover"
              aria-hidden
            />
          )}
        </div>

        <div className="flex flex-col gap-3 pt-7">
          <button
            type="button"
            onClick={() => photoInputRef.current?.click()}
            className="text-left text-card-title font-medium text-accent-dark underline"
          >
            Загрузить фото
          </button>
          {photo && (
            <button
              type="button"
              onClick={handleRemovePhoto}
              className="text-left text-card-title font-medium text-danger underline"
            >
              Удалить фото
            </button>
          )}
          <input
            ref={photoInputRef}
            id={photoInputId}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={handlePhotoChange}
          />
        </div>
      </div>
      {error && <p className="px-3 text-sm text-danger">{error}</p>}
    </div>
  )
}
