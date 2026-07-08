import { type ReactNode, useEffect } from 'react'
import { createPortal } from 'react-dom'
import { cn } from '@/shared/lib/cn'

interface ModularWindowProps {
  open: boolean
  onClose: () => void
  children: ReactNode
  className?: string
  shellClassName?: string
}

interface ModularWindowStickyFooterProps {
  children: ReactNode
  className?: string
}

let modalStackDepth = 0

export function ModularWindowStickyFooter({ children, className }: ModularWindowStickyFooterProps) {
  return (
    <div
      className={cn(
        'sticky bottom-0 shrink-0 bg-surface px-3 pt-4 pb-8',
        className,
      )}
    >
      {children}
    </div>
  )
}

export function ModularWindow({
  open,
  onClose,
  children,
  className,
  shellClassName,
}: ModularWindowProps) {
  useEffect(() => {
    if (!open) return

    const layer = ++modalStackDepth

    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && layer === modalStackDepth) {
        onClose()
      }
    }

    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'

    return () => {
      document.removeEventListener('keydown', onKey)
      if (layer === modalStackDepth) {
        modalStackDepth -= 1
      }
      if (modalStackDepth === 0) {
        document.body.style.overflow = ''
      }
    }
  }, [open, onClose])

  if (!open) return null

  return createPortal(
    <div className={cn('fixed inset-0 z-50 overflow-hidden', shellClassName)}>
      <button
        type="button"
        className="absolute inset-0 bg-black/40 animate-fade-in"
        onClick={onClose}
        aria-label="Закрыть"
      />
      <div className="pointer-events-none fixed inset-0 flex items-center justify-center px-3 py-6 pb-safe">
        <div
          role="dialog"
          aria-modal="true"
          className={cn(
            'pointer-events-auto flex w-full max-w-[420px] max-h-[calc(100dvh-3rem)] flex-col overflow-hidden',
            'rounded-[30px] bg-surface shadow-[0_0_4px_rgba(0,0,0,0.1)]',
            'animate-fade-in',
            className,
          )}
        >
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
            {children}
          </div>
        </div>
      </div>
    </div>,
    document.body,
  )
}
