import type { ReactNode } from 'react'
import deleteIcon from '@assets/icons/icon-delete-bin-sheet.svg'
import editIcon from '@assets/icons/icon-edit-pen.svg'
import addIcon from '@assets/icons/icon-add-plus.svg'
import { cn } from '@/shared/lib/cn'

interface ItemEditActionBarProps {
  onDelete?: () => void
  onEdit?: () => void
  onAdd?: () => void
  deleteDisabled?: boolean
  className?: string
}

function ActionButton({
  label,
  onClick,
  disabled,
  nodeId,
  children,
}: {
  label: string
  onClick?: () => void
  disabled?: boolean
  nodeId?: string
  children: ReactNode
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      disabled={disabled || !onClick}
      data-node-id={nodeId}
      className="flex size-[22px] items-center justify-center active:scale-95 transition-transform disabled:opacity-60"
    >
      {children}
    </button>
  )
}

export function ItemEditActionBar({
  onDelete,
  onEdit,
  onAdd,
  deleteDisabled,
  className,
}: ItemEditActionBarProps) {
  return (
    <div
      className={cn(
        'fixed bottom-6 left-0 right-0 z-20 mx-auto flex w-full max-w-md justify-center px-page pb-safe',
        className,
      )}
      data-node-id="190:531"
    >
      <div
        className={cn(
          'flex h-[52px] min-w-[8.5rem] items-center rounded-[30px] border border-[#f2f2f2] bg-[rgba(217,217,217,0.1)] px-8 shadow-[0_0_4px_rgba(0,0,0,0.05)] backdrop-blur-[12.5px]',
          onEdit || onAdd ? 'w-auto max-w-full justify-between' : 'justify-center',
        )}
        data-node-id="190:532"
      >
        <ActionButton
          label="Удалить товар"
          onClick={onDelete}
          disabled={deleteDisabled}
          nodeId="203:720"
        >
          <img src={deleteIcon} alt="" className="size-[22px]" aria-hidden />
        </ActionButton>

        {onEdit && (
          <ActionButton label="Редактировать товар" onClick={onEdit} nodeId="190:533">
            <img src={editIcon} alt="" className="size-[22px]" aria-hidden />
          </ActionButton>
        )}

        {onAdd && (
          <ActionButton label="Добавить товар" onClick={onAdd} nodeId="190:537">
            <img src={addIcon} alt="" className="size-[22px]" aria-hidden />
          </ActionButton>
        )}
      </div>
    </div>
  )
}
