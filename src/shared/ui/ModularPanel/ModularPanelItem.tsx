import type { ReactNode } from 'react'
import { cn } from '@/shared/lib/cn'

interface ModularPanelItemProps {
  icon: ReactNode
  label: string
  onClick: () => void
  className?: string
}

export function ModularPanelItem({ icon, label, onClick, className }: ModularPanelItemProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'flex w-full min-w-0 items-center gap-2 rounded-2xl px-0 py-1 text-left',
        'text-card-title font-medium leading-normal text-text',
        'active:opacity-70 transition-opacity',
        className,
      )}
    >
      <span className="flex h-5 w-5 shrink-0 items-center justify-center [&_img]:!size-5 [&_svg]:!size-5">
        {icon}
      </span>
      <span className="min-w-0 truncate">{label}</span>
    </button>
  )
}
