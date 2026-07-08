import { useState } from 'react'
import { defaultItemPhoto } from '@/shared/assets/defaultItemPhoto'
import { useItemPhotoUrl } from '@/shared/hooks/useItemPhotoUrl'
import { cn } from '@/shared/lib/cn'

interface ItemPhotoThumbProps {
  photo?: string
  fallback?: string
  className?: string
}

export function ItemPhotoThumb({
  photo,
  fallback = defaultItemPhoto,
  className,
}: ItemPhotoThumbProps) {
  const photoUrl = useItemPhotoUrl(photo)
  const [imageFailed, setImageFailed] = useState(false)
  const resolvedSrc = photoUrl && !imageFailed ? photoUrl : fallback

  return (
    <img
      src={resolvedSrc}
      alt=""
      onError={() => setImageFailed(true)}
      className={cn('shrink-0 object-cover', className)}
      aria-hidden
    />
  )
}
