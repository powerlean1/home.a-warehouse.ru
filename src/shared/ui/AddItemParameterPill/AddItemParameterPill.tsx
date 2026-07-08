import { useEffect, useRef, useState } from 'react'

import removeIcon from '@assets/icons/icon-remove-toolbar.svg'
import { cn } from '@/shared/lib/cn'

interface AddItemParameterPillProps {
  index: number
  label: string
  value: string
  onChange: (value: string) => void
  onRemove?: () => void
  removeMode?: boolean
  reorderMode?: boolean
  canRemove?: boolean
  isDragging?: boolean
  isDropTarget?: boolean
  onPointerDown?: (index: number) => void
  onPointerEnter?: (index: number) => void
  onPointerUp?: () => void
  nodeId?: string
}

export function AddItemParameterPill({
  index,
  label,
  value,
  onChange,
  onRemove,
  removeMode = false,
  reorderMode = false,
  canRemove = true,
  isDragging = false,
  isDropTarget = false,
  onPointerDown,
  onPointerEnter,
  onPointerUp,
  nodeId,
}: AddItemParameterPillProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [isEditing, setIsEditing] = useState(false)
  const [draft, setDraft] = useState(value)
  const hasValue = Boolean(value.trim())
  const canReorder = reorderMode && !removeMode && !isEditing

  useEffect(() => {
    if (!isEditing) setDraft(value)
  }, [value, isEditing])

  useEffect(() => {
    if (!isEditing) return
    inputRef.current?.focus()
    inputRef.current?.select()
  }, [isEditing])

  const commitDraft = () => {
    onChange(draft.trim())
    setIsEditing(false)
  }

  const startEditing = () => {
    if (removeMode || reorderMode) return
    setDraft(value)
    setIsEditing(true)
  }

  return (
    <div
      data-node-id={nodeId}
      data-parameter-index={index}
      draggable={canReorder}
      onDragStart={(event) => {
        if ((event.target as HTMLElement).closest('button, input')) {
          event.preventDefault()
          return
        }
        onPointerDown?.(index)
      }}
      onDragEnter={() => onPointerEnter?.(index)}
      onDragOver={(event) => {
        if (canReorder) event.preventDefault()
      }}
      onDrop={(event) => {
        event.preventDefault()
        onPointerUp?.()
      }}
      onDragEnd={onPointerUp}
      onTouchStart={(event) => {
        if (!canReorder) return
        if ((event.target as HTMLElement).closest('button, input')) return
        onPointerDown?.(index)
      }}
      onTouchMove={(event) => {
        if (!canReorder) return
        const touch = event.touches[0]
        const target = document.elementFromPoint(touch.clientX, touch.clientY)
        const row = target?.closest('[data-parameter-index]')
        const overIndex = row ? Number(row.getAttribute('data-parameter-index')) : NaN
        if (!Number.isNaN(overIndex)) {
          onPointerEnter?.(overIndex)
        }
      }}
      onTouchEnd={onPointerUp}
      onTouchCancel={onPointerUp}
      className={cn(
        'relative flex h-[62px] w-full select-none items-center rounded-[30px] border border-[#dadada] bg-white px-6 shadow-[0_0_2px_rgba(0,0,0,0.05)] touch-manipulation',
        canReorder && 'animate-shake cursor-grab border-[#c8c8c8] bg-surface-muted active:cursor-grabbing',
        isDragging && 'animate-none opacity-50',
        isDropTarget && canReorder && 'border-[#b0b0b0] ring-2 ring-[#d8d8d8]',
        isEditing && 'ring-2 ring-primary/20',
      )}
      style={canReorder && !isDragging ? { animationDelay: `${index * 0.12}s` } : undefined}
    >
      {removeMode ? (
        <button
          type="button"
          onClick={onRemove}
          disabled={!canRemove}
          aria-label={`Удалить ${label}`}
          className="absolute left-4 top-1/2 flex h-8 w-8 -translate-y-1/2 shrink-0 items-center justify-center active:scale-95 transition-transform disabled:opacity-30"
        >
          <img src={removeIcon} alt="" className="h-5 w-5" aria-hidden />
        </button>
      ) : null}

      {isEditing ? (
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
          className="w-full min-w-0 bg-transparent px-10 text-center text-[20px] font-medium leading-normal text-accent-dark placeholder:text-text-muted outline-none"
        />
      ) : (
        <button
          type="button"
          onClick={startEditing}
          disabled={removeMode || reorderMode}
          className={cn(
            'w-full min-w-0 truncate px-10 text-center text-[20px] font-medium leading-normal disabled:cursor-default',
            hasValue ? 'text-text-legal' : 'text-text-muted',
          )}
        >
          {hasValue ? value : label}
        </button>
      )}
    </div>
  )
}
