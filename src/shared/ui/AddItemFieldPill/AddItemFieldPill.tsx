import { useEffect, useRef, useState, type ReactNode } from 'react'

import { cn } from '@/shared/lib/cn'

interface AddItemFieldPillProps {
  label: string
  value?: string
  onChange?: (value: string) => void
  onClick?: () => void
  nodeId?: string
  preview?: ReactNode
  disabled?: boolean
  editable?: boolean
}

export function AddItemFieldPill({
  label,
  value = '',
  onChange,
  onClick,
  nodeId,
  preview,
  disabled,
  editable = false,
}: AddItemFieldPillProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [isEditing, setIsEditing] = useState(false)
  const [draft, setDraft] = useState(value)
  const hasValue = Boolean(value.trim())

  useEffect(() => {
    if (!isEditing) setDraft(value)
  }, [value, isEditing])

  useEffect(() => {
    if (!isEditing) return
    inputRef.current?.focus()
    inputRef.current?.select()
  }, [isEditing])

  const commitDraft = () => {
    const trimmed = draft.trim()
    onChange?.(trimmed)
    setIsEditing(false)
  }

  const handleActivate = () => {
    if (disabled) return

    if (editable) {
      setDraft(value)
      setIsEditing(true)
      return
    }

    onClick?.()
  }

  if (editable && isEditing) {
    return (
      <div
        data-node-id={nodeId}
        className={cn(
          'flex h-[62px] w-full items-center rounded-[30px] border border-[#dadada] bg-white px-6 shadow-[0_0_2px_rgba(0,0,0,0.05)]',
          preview && 'gap-4 px-5',
        )}
      >
        {preview}
        <input
          ref={inputRef}
          type="text"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onBlur={commitDraft}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.currentTarget.blur()
            }
          }}
          placeholder={label}
          className="min-w-0 flex-1 bg-transparent px-6 text-center text-[20px] font-medium leading-normal text-accent-dark placeholder:text-text-muted outline-none"
        />
      </div>
    )
  }

  return (
    <button
      type="button"
      onClick={handleActivate}
      disabled={disabled}
      data-node-id={nodeId}
      className={cn(
        'flex h-[62px] w-full items-center justify-center rounded-[30px] border border-[#dadada] bg-white px-6 shadow-[0_0_2px_rgba(0,0,0,0.05)] transition-transform active:scale-[0.99] disabled:opacity-50',
        preview && 'justify-start gap-4 px-5',
      )}
    >
      {preview}
      <span
        className={cn(
          'truncate text-center text-[20px] font-medium leading-normal',
          hasValue ? 'text-text-legal' : 'text-text-muted',
        )}
      >
        {hasValue ? value : label}
      </span>
    </button>
  )
}
