import { useState } from 'react'
import { cn } from '@/shared/lib/cn'
import { defaultAvatar } from '@/shared/assets/defaultAvatar'

interface AvatarProps {
  name: string
  src?: string
  size?: 'sm' | 'md' | 'lg' | 'xl'
  className?: string
}

const sizeClasses = {
  sm: 'h-8 w-8 text-sm',
  md: 'h-12 w-12 text-base',
  lg: 'h-16 w-16 text-xl',
  xl: 'h-[62px] w-[62px] text-2xl',
}

export function Avatar({ name, src, size = 'md', className }: AvatarProps) {
  const [imageFailed, setImageFailed] = useState(false)
  const resolvedSrc = src && !imageFailed ? src : defaultAvatar

  return (
    <img
      src={resolvedSrc}
      alt={name}
      onError={() => setImageFailed(true)}
      className={cn('rounded-full object-cover', sizeClasses[size], className)}
    />
  )
}