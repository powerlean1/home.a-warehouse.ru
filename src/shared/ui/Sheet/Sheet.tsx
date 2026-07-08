import { type ReactNode, useEffect } from 'react'

import { createPortal } from 'react-dom'

import { cn } from '@/shared/lib/cn'



interface SheetProps {

  open: boolean

  onClose: () => void

  title?: string

  children: ReactNode

}



export function Sheet({ open, onClose, title, children }: SheetProps) {

  useEffect(() => {

    if (!open) return

    const onKey = (e: KeyboardEvent) => {

      if (e.key === 'Escape') onClose()

    }

    document.addEventListener('keydown', onKey)

    document.body.style.overflow = 'hidden'

    return () => {

      document.removeEventListener('keydown', onKey)

      document.body.style.overflow = ''

    }

  }, [open, onClose])



  if (!open) return null



  return createPortal(

    <div className="fixed inset-0 z-50 flex items-end justify-center overflow-hidden">

      <button

        type="button"

        className="absolute inset-0 bg-black/60 animate-fade-in"

        onClick={onClose}

        aria-label="Закрыть"

      />

      <div

        className={cn(

          'relative w-full max-w-md rounded-t-3xl bg-surface-elevated border border-border',

          'pb-safe animate-slide-up',

        )}

      >

        <div className="flex justify-center pt-3 pb-2">

          <div className="h-1 w-10 rounded-full bg-surface-muted" />

        </div>

        {title && (

          <h2 className="px-5 pb-3 text-lg font-semibold text-text">{title}</h2>

        )}

        <div className="max-h-[calc(100dvh-8rem)] overflow-y-auto overscroll-contain px-5 pb-6">

          {children}

        </div>

      </div>

    </div>,

    document.body,

  )

}


