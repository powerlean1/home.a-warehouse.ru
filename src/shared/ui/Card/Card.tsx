import { type HTMLAttributes, forwardRef } from 'react'
import { cn } from '@/shared/lib/cn'

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  interactive?: boolean
}

export const Card = forwardRef<HTMLDivElement, CardProps>(
  ({ className, interactive, ...props }, ref) => (
    <div
      ref={ref}
      className={cn(
        'rounded-2xl bg-surface-elevated border border-border p-4',
        interactive && 'active:scale-[0.98] transition-transform cursor-pointer',
        className,
      )}
      {...props}
    />
  ),
)

Card.displayName = 'Card'
