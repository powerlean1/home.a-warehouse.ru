import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'

import chevronIcon from '@assets/icons/icon-select-chevron.svg'
import { cn } from '@/shared/lib/cn'

interface ItemFormFieldProps {
  label: string
  children: ReactNode
  className?: string
}

export function ItemFormField({ label, children, className }: ItemFormFieldProps) {
  return (
    <div className={cn('flex flex-col gap-3', className)}>
      <p className="px-3 text-form-label font-medium text-accent-dark">{label}</p>
      <div className="flex flex-col gap-3">{children}</div>
    </div>
  )
}

interface ItemFormInputProps {
  value: string
  onChange: (value: string) => void
  placeholder?: string
  type?: string
}

export function ItemFormInput({
  value,
  onChange,
  placeholder,
  type = 'text',
}: ItemFormInputProps) {
  return (
    <input
      type={type}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className="h-[62px] w-full rounded-[30px] border border-border-soft bg-surface px-5 text-form-field font-medium text-accent-dark shadow-[0_0_2px_rgba(0,0,0,0.05)] placeholder:text-[rgba(44,44,44,0.5)] focus:outline-none focus:ring-2 focus:ring-primary/50 max-[360px]:px-4"
    />
  )
}

interface ItemFormSelectProps {
  value: string
  onChange: (value: string) => void
  options: { value: string; label: string }[]
  placeholder?: string
  variant?: 'default' | 'create'
  textAlign?: 'left' | 'center'
}

const fieldShellClassName =
  'overflow-hidden rounded-[30px] border border-border-soft bg-surface shadow-[0_0_2px_rgba(0,0,0,0.05)]'

const createFieldShellClassName =
  'overflow-hidden rounded-[30px] border border-[#dadada] bg-white shadow-[0_0_2px_rgba(0,0,0,0.05)]'

const optionButtonClassName =
  'flex min-h-[62px] w-full items-center px-5 py-3 text-left text-form-field font-medium text-accent-dark active:bg-surface-muted/50 transition-colors max-[360px]:px-4'

const createOptionButtonClassName =
  'flex min-h-[62px] w-full items-center justify-center px-6 py-3 text-center text-[20px] font-medium leading-normal text-accent-dark active:bg-surface-muted/50 transition-colors'

const DROPDOWN_MAX_HEIGHT = 248
const MIN_DROPDOWN_SPACE = 120
const VIEWPORT_PADDING = 16

interface DropdownPlacement {
  top: number
  left: number
  width: number
  maxHeight: number
}

function useDropdownPlacement(
  open: boolean,
  triggerRef: React.RefObject<HTMLButtonElement | null>,
): DropdownPlacement | null {
  const [placement, setPlacement] = useState<DropdownPlacement | null>(null)

  useLayoutEffect(() => {
    if (!open || !triggerRef.current) {
      setPlacement(null)
      return
    }

    const updatePlacement = () => {
      const rect = triggerRef.current!.getBoundingClientRect()
      const spaceBelow = window.innerHeight - rect.bottom - VIEWPORT_PADDING
      const maxHeight = Math.min(
        DROPDOWN_MAX_HEIGHT,
        Math.max(spaceBelow, MIN_DROPDOWN_SPACE),
      )

      setPlacement({
        top: rect.bottom,
        left: rect.left,
        width: rect.width,
        maxHeight,
      })
    }

    updatePlacement()
    triggerRef.current.scrollIntoView({ block: 'nearest' })
    window.addEventListener('resize', updatePlacement)
    window.addEventListener('orientationchange', updatePlacement)
    window.addEventListener('scroll', updatePlacement, true)

    return () => {
      window.removeEventListener('resize', updatePlacement)
      window.removeEventListener('orientationchange', updatePlacement)
      window.removeEventListener('scroll', updatePlacement, true)
    }
  }, [open, triggerRef])

  return placement
}

export function ItemFormSelect({
  value,
  onChange,
  options,
  placeholder,
  variant = 'default',
  textAlign = 'center',
}: ItemFormSelectProps) {
  const isCreate = variant === 'create'
  const isLeftAligned = isCreate && textAlign === 'left'
  const shellClassName = isCreate ? createFieldShellClassName : fieldShellClassName
  const optionClassName = isLeftAligned
    ? 'flex min-h-[62px] w-full items-center justify-start px-6 py-3 text-left text-[20px] font-medium leading-normal text-accent-dark active:bg-surface-muted/50 transition-colors'
    : isCreate
      ? createOptionButtonClassName
      : optionButtonClassName
  const [open, setOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const dropdownRef = useRef<HTMLDivElement>(null)
  const listboxId = useId()

  const selectedOption = options.find((option) => option.value === value)
  const hasValue = Boolean(value)
  const canOpen = options.length > 0
  const placement = useDropdownPlacement(open, triggerRef)

  useEffect(() => {
    if (!open) return

    const handlePointerDown = (event: MouseEvent | TouchEvent) => {
      const target = event.target as Node
      if (containerRef.current?.contains(target)) return
      if (dropdownRef.current?.contains(target)) return
      setOpen(false)
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }

    document.addEventListener('mousedown', handlePointerDown)
    document.addEventListener('touchstart', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)

    return () => {
      document.removeEventListener('mousedown', handlePointerDown)
      document.removeEventListener('touchstart', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [open])

  const handleToggle = () => {
    if (!canOpen) return
    setOpen((current) => !current)
  }

  const handleSelect = (nextValue: string) => {
    onChange(nextValue)
    setOpen(false)
  }

  return (
    <div ref={containerRef} className={cn('relative', open && 'z-50')}>
      <div className={shellClassName}>
        <button
          ref={triggerRef}
          type="button"
          onClick={handleToggle}
          disabled={!canOpen}
          aria-expanded={open}
          aria-haspopup="listbox"
          aria-controls={listboxId}
          className={cn(
            'relative flex w-full items-center font-medium',
            isCreate
              ? cn(
                  'h-[62px] px-6 pr-12 text-[20px] leading-normal',
                  isLeftAligned ? 'justify-start text-left' : 'justify-center text-center',
                )
              : 'min-h-[62px] px-5 py-3 pr-12 text-left text-form-field max-[360px]:px-4 max-[360px]:pr-10',
            canOpen && 'active:bg-surface-muted/30 transition-colors',
            hasValue
              ? isCreate
                ? 'text-text-legal'
                : 'text-accent-dark'
              : isCreate
                ? 'text-text-muted'
                : 'text-[rgba(44,44,44,0.5)]',
            !canOpen && 'cursor-default',
          )}
        >
          <span className="line-clamp-2 whitespace-normal break-words">
            {selectedOption?.label ?? placeholder ?? 'Выберите'}
          </span>
          {canOpen && (
            <img
              src={chevronIcon}
              alt=""
              className={cn(
                'pointer-events-none absolute top-1/2 h-5 w-5 -translate-y-1/2 transition-transform',
                isCreate ? 'right-6' : 'right-5 max-[360px]:right-4',
                open && 'rotate-180',
              )}
              aria-hidden
            />
          )}
        </button>
      </div>

      {open &&
        placement &&
        createPortal(
          <div
            ref={dropdownRef}
            id={listboxId}
            role="listbox"
            style={{
              position: 'fixed',
              top: placement.top + 4,
              left: placement.left,
              width: placement.width,
              maxHeight: placement.maxHeight,
            }}
            className={cn(
              'z-50 overflow-y-auto overscroll-contain rounded-[30px] border border-[#dadada] bg-white shadow-[0_4px_12px_rgba(0,0,0,0.12)]',
              !isCreate && 'border-border-soft bg-surface',
            )}
          >
            {options.map((option) => {
              const isSelected = option.value === value

              return (
                <button
                  key={option.value}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => handleSelect(option.value)}
                  className={cn(
                    optionClassName,
                    isSelected && 'bg-surface-muted/30',
                  )}
                >
                  <span className="whitespace-normal break-words">{option.label}</span>
                </button>
              )
            })}
          </div>,
          document.body,
        )}
    </div>
  )
}

// Backward-compatible aliases for AddItemModularWindow
export const AddItemFormField = ItemFormField
export const AddItemFormInput = ItemFormInput
export const AddItemFormSelect = ItemFormSelect
