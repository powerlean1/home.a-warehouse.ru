import type { ButtonHTMLAttributes } from 'react'
import { cn } from '@/shared/lib/cn'

interface OAuthProviderButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  label: string
  iconSrc?: string
}

/** Figma 6:4976 — pill 356×62, icon 24px @ 22px inset, label 18px Medium */
export function OAuthProviderButton({
  label,
  iconSrc,
  className,
  disabled,
  ...props
}: OAuthProviderButtonProps) {
  return (
    <button
      type="button"
      disabled={disabled}
      className={cn(
        'relative flex min-h-[62px] w-full items-center gap-[clamp(1rem,5.91vw,1.625rem)] rounded-[25px]',
        'border border-border-soft bg-surface pl-[22px] pr-6',
        'login-oauth-label font-medium leading-[normal] text-text',
        'shadow-[0_0_2px_0_rgba(0,0,0,0.05)]',
        'transition-transform active:scale-[0.98] disabled:opacity-50',
        className,
      )}
      {...props}
    >
      {iconSrc && (
        <img src={iconSrc} alt="" className="size-6 shrink-0 object-contain" aria-hidden />
      )}
      <span className="min-w-0 flex-1 text-left whitespace-nowrap">{label}</span>
    </button>
  )
}
