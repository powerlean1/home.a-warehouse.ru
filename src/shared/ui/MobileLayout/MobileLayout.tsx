import { type ReactNode } from 'react'
import { cn } from '@/shared/lib/cn'

interface MobileLayoutProps {
  children: ReactNode
  className?: string
}

export function MobileLayout({ children, className }: MobileLayoutProps) {
  return (
    <div
      className={cn(
        'mx-auto flex min-h-dvh w-full min-w-0 max-w-md flex-col overflow-x-hidden bg-surface',
        className,
      )}
    >
      {children}
    </div>
  )
}
