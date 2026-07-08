import { type ReactNode, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { cn } from '@/shared/lib/cn'

interface ModularPanelProps {
  open: boolean
  onClose: () => void
  children: ReactNode
  align?: 'left' | 'right' | 'center'
  className?: string
}

const alignClasses = {
  left: 'left-8',
  right: 'right-8',
  center: 'left-1/2 -translate-x-1/2',
}

const VIEWPORT_PADDING = 16

export function ModularPanel({
  open,
  onClose,
  children,
  align = 'left',
  className,
}: ModularPanelProps) {
  const panelRef = useRef<HTMLDivElement>(null)
  const [openDown, setOpenDown] = useState(false)

  useLayoutEffect(() => {
    if (!open) {
      setOpenDown(false)
      return
    }
    if (!panelRef.current) return

    const updatePlacement = () => {
      const rect = panelRef.current!.getBoundingClientRect()
      setOpenDown(rect.top < VIEWPORT_PADDING)
    }

    updatePlacement()
    window.addEventListener('resize', updatePlacement)
    window.addEventListener('orientationchange', updatePlacement)

    return () => {
      window.removeEventListener('resize', updatePlacement)
      window.removeEventListener('orientationchange', updatePlacement)
    }
  }, [open])

  useEffect(() => {
    if (!open) return

    const handlePointerDown = (event: MouseEvent | TouchEvent) => {
      const target = event.target as Node
      if (panelRef.current?.contains(target)) return
      onClose()
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }

    document.addEventListener('mousedown', handlePointerDown)
    document.addEventListener('touchstart', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)

    return () => {
      document.removeEventListener('mousedown', handlePointerDown)
      document.removeEventListener('touchstart', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [open, onClose])

  if (!open) return null

  return (
    <div
      ref={panelRef}
      role="menu"
      className={cn(
        'absolute z-30 w-max max-w-[calc(100vw-4rem)]',
        'max-h-[calc(100dvh-8rem)] overflow-y-auto overscroll-contain',
        'rounded-[30px] bg-black/5 shadow-[0_0_4px_rgba(0,0,0,0.1)] backdrop-blur-[12.5px]',
        'px-[22px] py-8',
        'animate-fade-in',
        openDown ? 'top-full mt-3 origin-top' : 'bottom-full mb-3 origin-bottom',
        alignClasses[align],
        className,
      )}
    >
      <div className="flex flex-col gap-5">{children}</div>
    </div>
  )
}
