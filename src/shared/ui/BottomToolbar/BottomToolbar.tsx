import { type ReactNode } from 'react'
import { cn } from '@/shared/lib/cn'

interface BottomToolbarProps {
  children: ReactNode
  className?: string
}

export function BottomToolbar({ children, className }: BottomToolbarProps) {
  return (
    <div
      className={cn(
        'fixed bottom-6 left-0 right-0 z-20 mx-auto w-full max-w-md px-page pb-safe',
        className,
      )}
    >
      <div className="relative flex w-full items-center justify-between gap-3">{children}</div>
    </div>
  )
}

interface BottomToolbarButtonProps {
  children: ReactNode
  onClick?: () => void
  type?: 'button' | 'submit'
  disabled?: boolean
  className?: string
}

export function BottomToolbarButton({
  children,
  onClick,
  type = 'button',
  disabled,
  className,
}: BottomToolbarButtonProps) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={cn(
        'flex h-[62px] min-w-0 flex-1 items-center justify-center rounded-[30px]',
        'bg-accent-dark text-toolbar font-medium text-white',
        'shadow-[0_0_2px_rgba(0,0,0,0.1)] backdrop-blur-[7.5px]',
        'active:scale-[0.98] transition-transform disabled:opacity-60',
        className,
      )}
      >
        <span className="truncate">{children}</span>
      </button>
  )
}

interface BottomToolbarFabProps {
  onClick: () => void
  'aria-label': string
  'aria-expanded'?: boolean
  icon: string
  backgroundIcon?: string
}

export function BottomToolbarFab({
  onClick,
  'aria-label': ariaLabel,
  'aria-expanded': ariaExpanded,
  icon,
  backgroundIcon,
}: BottomToolbarFabProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={ariaLabel}
      aria-expanded={ariaExpanded}
      className="relative flex h-[62px] w-[62px] shrink-0 items-center justify-center active:scale-95 transition-transform"
    >
      {backgroundIcon && (
        <img src={backgroundIcon} alt="" className="absolute inset-0 h-full w-full" aria-hidden />
      )}
      <img src={icon} alt="" className="relative h-[22px] w-[22px]" aria-hidden />
    </button>
  )
}
