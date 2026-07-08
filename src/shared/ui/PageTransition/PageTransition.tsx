import { type ReactNode } from 'react'
import { cn } from '@/shared/lib/cn'

interface PageTransitionProps {
  children: ReactNode
  className?: string
}

export function PageTransition({ children, className }: PageTransitionProps) {
  return (
    <div className={cn('animate-slide-in-right flex min-h-0 flex-1 flex-col', className)}>
      {children}
    </div>
  )
}
