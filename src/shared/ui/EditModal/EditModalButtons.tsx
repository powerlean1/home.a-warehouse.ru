import { cn } from '@/shared/lib/cn'

interface EditModalTabButtonProps {
  active: boolean
  children: string
  onClick: () => void
}

export function EditModalTabButton({ active, children, onClick }: EditModalTabButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'flex h-[51px] min-w-0 flex-1 items-center justify-center rounded-[30px] px-3 text-lg font-medium text-accent-dark transition-colors max-[360px]:px-2 max-[360px]:text-base',
        active && 'bg-[#f3f3f3]',
      )}
    >
      <span className="whitespace-normal text-center leading-tight">{children}</span>
    </button>
  )
}

interface EditModalActionButtonProps {
  children: string
  disabled?: boolean
  onClick: () => void
  variant?: 'primary' | 'danger'
}

export function EditModalActionButton({
  children,
  disabled,
  onClick,
  variant = 'primary',
}: EditModalActionButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={cn(
        'flex h-[62px] w-full items-center justify-center rounded-[30px] text-toolbar font-medium text-white shadow-[0_0_2px_rgba(0,0,0,0.1)] active:scale-[0.98] transition-transform disabled:opacity-60',
        variant === 'primary' ? 'bg-accent-dark' : 'bg-[#b23535]',
      )}
    >
      {children}
    </button>
  )
}
