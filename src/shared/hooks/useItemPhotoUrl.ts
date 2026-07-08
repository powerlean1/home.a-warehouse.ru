import { useEffect, useState } from 'react'
import {
  getItemPhotoUrl,
  revokeItemPhotoUrl,
} from '@/shared/api/photoService'
export function useItemPhotoUrl(photoRef: string | undefined) {
  const [url, setUrl] = useState<string | undefined>(() =>
    photoRef?.startsWith('data:') ? photoRef : undefined,
  )

  useEffect(() => {
    let cancelled = false

    if (!photoRef) {
      setUrl(undefined)
      return
    }

    if (photoRef.startsWith('data:')) {
      setUrl(photoRef)
      return
    }

    if (/^https?:\/\//i.test(photoRef)) {
      setUrl(photoRef)
      return
    }

    void getItemPhotoUrl(photoRef).then((resolved) => {
      if (!cancelled) setUrl(resolved)
    })

    return () => {
      cancelled = true
      revokeItemPhotoUrl(photoRef)
    }
  }, [photoRef])

  return url
}
