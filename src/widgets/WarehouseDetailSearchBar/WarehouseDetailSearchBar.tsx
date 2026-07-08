import { forwardRef, useId } from 'react'
import pinIcon from '@assets/icons/icon-pin-muted.svg'

interface WarehouseDetailSearchBarProps {
  value?: string
  onChange?: (value: string) => void
}

export const WarehouseDetailSearchBar = forwardRef<HTMLInputElement, WarehouseDetailSearchBarProps>(
  function WarehouseDetailSearchBar({ value = '', onChange }, ref) {
    const inputId = useId()

    return (
      <label
        htmlFor={inputId}
        className="relative flex h-[52px] w-full cursor-text items-center rounded-[25px] border border-[#f1f1f1] bg-[#f6f6f6] px-4 shadow-[0_0_2px_rgba(0,0,0,0.05)]"
        data-node-id="6:5024"
      >
        <img src={pinIcon} alt="" className="mr-3 h-[18px] w-[18px] shrink-0 pointer-events-none" aria-hidden />
        <input
          id={inputId}
          ref={ref}
          type="search"
          inputMode="search"
          enterKeyHint="search"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          placeholder="Поиск по товару или стеллажу"
          value={value}
          onChange={(e) => onChange?.(e.target.value)}
          className="min-w-0 flex-1 bg-transparent text-base font-medium text-text placeholder:text-text-subtle outline-none"
          data-node-id="6:5025"
        />
      </label>
    )
  },
)
