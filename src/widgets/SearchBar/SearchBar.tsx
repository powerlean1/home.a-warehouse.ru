import pinIcon from '@assets/icons/icon-pin.svg'
import voiceButtonBg from '@assets/icons/voice-button-bg.svg'
import voiceIcon from '@assets/icons/icon-voice.svg'
import { type RefObject } from 'react'

interface SearchBarProps {
  value?: string
  onChange?: (value: string) => void
  onSubmit?: () => void
  onScan?: () => void
  showScanButton?: boolean
  inputRef?: RefObject<HTMLInputElement | null>
  variant?: 'default' | 'home'
}

export function SearchBar({
  value = '',
  onChange,
  onSubmit,
  onScan,
  showScanButton = true,
  inputRef,
  variant = 'default',
}: SearchBarProps) {
  const isHome = variant === 'home'

  return (
    <form
      className="flex items-center gap-3 animate-fade-in"
      onSubmit={(event) => {
        event.preventDefault()
        onSubmit?.()
      }}
    >
      <label
        className={
          isHome
            ? 'relative flex h-[62px] min-w-0 flex-1 items-center rounded-[25px] border border-border bg-surface pl-[23px] pr-5 shadow-[0_0_2px_rgba(0,0,0,0.05)]'
            : 'relative flex h-[52px] min-w-0 flex-1 items-center rounded-[25px] border border-border bg-surface-muted px-4 shadow-[0_0_2px_rgba(0,0,0,0.05)]'
        }
      >
        <img src={pinIcon} alt="" className="mr-[18px] h-4 w-4 shrink-0 opacity-40" aria-hidden />
        <input
          ref={inputRef}
          type="search"
          enterKeyHint="search"
          placeholder="Поиск по номеру или стеллажу"
          value={value}
          onChange={(event) => onChange?.(event.target.value)}
          className={
            isHome
              ? 'min-w-0 flex-1 bg-transparent text-[14px] font-medium text-text placeholder:text-text-subtle outline-none'
              : 'min-w-0 flex-1 bg-transparent text-sm font-medium text-text placeholder:text-text-subtle outline-none'
          }
        />
      </label>

      {showScanButton && (
        <button
          type="button"
          onClick={onScan}
          aria-label="Сканировать QR-код"
          className="relative flex h-[52px] w-[52px] shrink-0 items-center justify-center active:scale-95 transition-transform"
        >
          <img src={voiceButtonBg} alt="" className="absolute inset-0 h-full w-full" aria-hidden />
          <img src={voiceIcon} alt="" className="relative h-6 w-6" aria-hidden />
        </button>
      )}
    </form>
  )
}
