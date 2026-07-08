import { cn } from '@/shared/lib/cn'
import { PlusIcon } from '@/shared/ui/IconButton'

interface FabProps {
  onClick: () => void
  label: string
  className?: string
}

export function Fab({ onClick, label, className }: FabProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className={cn(
        'fixed bottom-6 right-6 z-20 flex h-14 w-14 items-center justify-center rounded-full',
        'bg-primary text-white shadow-lg shadow-primary/30 active:scale-95 transition-transform pb-safe',
        className,
      )}
    >
      <PlusIcon />
    </button>
  )
}
