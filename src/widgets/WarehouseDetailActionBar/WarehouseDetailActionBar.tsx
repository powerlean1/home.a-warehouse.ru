import type { ReactNode } from 'react'
import addIcon from '@assets/icons/icon-add-plus.svg'
import deleteIcon from '@assets/icons/icon-delete-bin-sheet.svg'
import editIcon from '@assets/icons/icon-edit-pen.svg'
import pinIcon from '@assets/icons/icon-pin-toolbar.svg'
import removeIcon from '@assets/icons/icon-remove-toolbar.svg'
import saveIcon from '@assets/icons/icon-save-toolbar.svg'
import uploadIcon from '@assets/icons/icon-upload-toolbar.svg'
import { cn } from '@/shared/lib/cn'

type WarehouseDetailActionBarVariant = 'default' | 'export' | 'placement'

interface WarehouseDetailActionBarProps {
  variant?: WarehouseDetailActionBarVariant
  editActive?: boolean
  removeActive?: boolean
  onEdit?: () => void
  onSearch?: () => void
  onAdd?: () => void
  onRemove?: () => void
  onExport?: () => void
  onSave?: () => void
  onDelete?: () => void
}

function ActionButton({
  label,
  onClick,
  disabled,
  active,
  className,
  nodeId,
  children,
}: {
  label: string
  onClick?: () => void
  disabled?: boolean
  active?: boolean
  className?: string
  nodeId?: string
  children: ReactNode
}) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={active}
      onClick={onClick}
      disabled={disabled}
      data-node-id={nodeId}
      className={cn(
        'flex items-center justify-center rounded-full transition-all active:scale-95 disabled:opacity-60',
        active && 'bg-surface-muted ring-2 ring-[#dadada]',
        className,
      )}
    >
      {children}
    </button>
  )
}

export function WarehouseDetailActionBar({
  variant = 'default',
  editActive = false,
  removeActive = false,
  onEdit,
  onSearch,
  onAdd,
  onRemove,
  onExport,
  onSave,
  onDelete,
}: WarehouseDetailActionBarProps) {
  const isExport = variant === 'export'
  const isPlacement = variant === 'placement'
  const isCompact = isExport || isPlacement

  const wrapperNodeId = isPlacement ? '148:496' : isExport ? '242:138' : isCompact ? '148:279' : '146:96'
  const barNodeId = isPlacement ? '148:497' : isExport ? '242:139' : isCompact ? '148:280' : '146:97'
  const editNodeId = isPlacement ? '148:498' : isExport ? '242:140' : isCompact ? '148:286' : '146:103'
  const removeNodeId = isPlacement ? '148:506' : isExport ? '242:148' : '148:312'
  const addNodeId = isPlacement ? '148:502' : isExport ? '242:144' : isCompact ? '148:290' : '146:107'

  return (
    <div
      className={cn(
        'fixed left-0 right-0 z-20 mx-auto flex w-full max-w-md justify-center px-page pb-safe',
        isPlacement || isExport ? 'bottom-[108px]' : 'bottom-6',
      )}
      data-node-id={wrapperNodeId}
    >
      <div
        className={cn(
          'flex h-[52px] max-w-full items-center rounded-[30px] border border-[#f2f2f2] bg-[rgba(217,217,217,0.1)] shadow-[0_0_4px_rgba(0,0,0,0.05)] backdrop-blur-[12.5px]',
          isExport
            ? 'min-w-[12.5rem] justify-between gap-3 px-4 min-[360px]:min-w-[18.875rem] min-[360px]:px-6'
            : isCompact
              ? 'min-w-[8.5rem] justify-between gap-3 px-4 min-[360px]:px-6'
              : 'min-w-[10rem] justify-between gap-2 px-4 min-[360px]:min-w-[15.5rem] min-[360px]:gap-3 min-[360px]:px-6',
        )}
        data-node-id={barNodeId}
      >
        {isExport ? (
          <>
            <ActionButton
              label="Удалить шаблон"
              onClick={onDelete}
              disabled={!onDelete}
              className="h-[22px] w-[22px]"
              nodeId="242:150"
            >
              <img src={deleteIcon} alt="" className="h-[22px] w-[22px]" aria-hidden />
            </ActionButton>

            <ActionButton
              label="Сохранить шаблон"
              onClick={onSave}
              disabled={!onSave}
              className="h-5 w-5"
              nodeId="242:157"
            >
              <img src={saveIcon} alt="" className="h-5 w-5" aria-hidden />
            </ActionButton>
          </>
        ) : null}

        <ActionButton
          label="Редактировать"
          onClick={onEdit}
          disabled={!onEdit}
          active={editActive}
          className="h-8 w-8"
          nodeId={editNodeId}
        >
          <img
            src={editIcon}
            alt=""
            className={cn('h-[22px] w-[22px] transition-[filter]', editActive && 'toolbar-icon-active')}
            aria-hidden
          />
        </ActionButton>

        {isPlacement ? (
          <ActionButton
            label="Убрать"
            onClick={onRemove}
            disabled={!onRemove}
            active={removeActive}
            className="h-8 w-8"
            nodeId={removeNodeId}
          >
            <img
              src={removeIcon}
              alt=""
              className={cn('h-5 w-5 transition-[filter]', removeActive && 'toolbar-icon-active')}
              aria-hidden
            />
          </ActionButton>
        ) : isExport ? (
          <ActionButton
            label="Убрать колонку"
            onClick={onRemove}
            disabled={!onRemove}
            active={removeActive}
            className="h-6 w-6"
            nodeId={removeNodeId}
          >
            <img
              src={removeIcon}
              alt=""
              className={cn('h-6 w-6 transition-[filter]', removeActive && 'toolbar-icon-active')}
              aria-hidden
            />
          </ActionButton>
        ) : (
          <ActionButton
            label="Поиск"
            onClick={onSearch}
            disabled={!onSearch}
            className="h-6 w-6"
            nodeId="146:111"
          >
            <img src={pinIcon} alt="" className="h-6 w-6" aria-hidden />
          </ActionButton>
        )}

        <ActionButton
          label={isPlacement ? 'Добавить' : isCompact ? 'Добавить колонку' : 'Добавить'}
          onClick={onAdd}
          disabled={!onAdd}
          className="h-[22px] w-[22px]"
          nodeId={addNodeId}
        >
          <img src={addIcon} alt="" className="h-[22px] w-[22px]" aria-hidden />
        </ActionButton>

        {!isCompact && (
          <ActionButton
            label="Экспорт"
            onClick={onExport}
            disabled={!onExport}
            className="h-5 w-5"
            nodeId="146:98"
          >
            <img src={uploadIcon} alt="" className="h-5 w-5" aria-hidden />
          </ActionButton>
        )}
      </div>
    </div>
  )
}
