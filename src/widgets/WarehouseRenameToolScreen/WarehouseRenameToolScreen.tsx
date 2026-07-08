import arrowLeftIcon from '@assets/icons/icon-arrow-left.svg'

interface RenameToolAction {
  id: string
  label: string
  onClick?: () => void
}

interface WarehouseRenameToolScreenProps {
  onClose: () => void
  isBoxes?: boolean
  onRenameWarehouse?: () => void
  onRenameZone?: () => void
  onRenameContainer?: () => void
  onRenamePallet?: () => void
  onRenameCell?: () => void
}

function RenameToolButton({ label, onClick }: { label: string; onClick?: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex h-[62px] w-full items-center justify-center rounded-[30px] border border-[#dadada] bg-white text-[20px] font-medium text-[#307db4] shadow-[0_0_2px_rgba(0,0,0,0.05)] active:opacity-70 transition-opacity"
    >
      {label}
    </button>
  )
}

export function WarehouseRenameToolScreen({
  onClose,
  isBoxes = false,
  onRenameWarehouse,
  onRenameZone,
  onRenameContainer,
  onRenamePallet,
  onRenameCell,
}: WarehouseRenameToolScreenProps) {
  const actions: RenameToolAction[] = [
    { id: 'warehouse', label: 'Склад', onClick: onRenameWarehouse },
    { id: 'zone', label: 'Зона', onClick: onRenameZone },
    {
      id: 'container',
      label: isBoxes ? 'Коробка' : 'Стеллаж',
      onClick: onRenameContainer,
    },
    ...(isBoxes ? [] : [{ id: 'pallet', label: 'Паллета', onClick: onRenamePallet }]),
    { id: 'cell', label: 'Ячейка', onClick: onRenameCell },
  ]

  return (
    <div className="flex flex-1 flex-col gap-6 animate-fade-in" data-node-id="148:31">
      <button
        type="button"
        onClick={onClose}
        aria-label="Вернуться назад"
        className="flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-[30px] border border-border-soft bg-surface-muted shadow-[0_0_2px_rgba(0,0,0,0.05)] active:scale-[0.98] transition-transform"
        data-node-id="148:34"
      >
        <img src={arrowLeftIcon} alt="" className="h-4 w-4" aria-hidden />
      </button>

      <h1 className="px-1 text-page-heading font-medium text-accent-dark" data-node-id="148:38">
        Переименовать
      </h1>

      <div className="flex flex-col gap-3">
        {actions.map((action) => (
          <RenameToolButton key={action.id} label={action.label} onClick={action.onClick} />
        ))}

        <div className="mt-8">
          <RenameToolButton label="Закрыть" onClick={onClose} />
        </div>
      </div>
    </div>
  )
}
