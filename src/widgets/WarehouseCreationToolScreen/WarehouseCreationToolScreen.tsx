import arrowLeftIcon from '@assets/icons/icon-arrow-left.svg'

interface CreationToolAction {
  id: string
  label: string
  onClick?: () => void
}

interface WarehouseCreationToolScreenProps {
  onClose: () => void
  isBoxes?: boolean
  onCreateZone?: () => void
  onCreateContainer?: () => void
  onCreatePallet?: () => void
  onCreateCell?: () => void
  onAddItem?: () => void
}

function CreationToolButton({ label, onClick }: { label: string; onClick?: () => void }) {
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

export function WarehouseCreationToolScreen({
  onClose,
  isBoxes = false,
  onCreateZone,
  onCreateContainer,
  onCreatePallet,
  onCreateCell,
  onAddItem,
}: WarehouseCreationToolScreenProps) {
  const primaryActions: CreationToolAction[] = [
    { id: 'zone', label: 'Создать зону', onClick: onCreateZone },
    {
      id: 'container',
      label: isBoxes ? 'Создать коробку' : 'Создать стеллаж',
      onClick: onCreateContainer,
    },
    ...(isBoxes
      ? []
      : [{ id: 'pallet', label: 'Создать паллету', onClick: onCreatePallet }]),
    { id: 'cell', label: 'Создать ячейку', onClick: onCreateCell },
    { id: 'item', label: 'Добавить товар', onClick: onAddItem },
  ]

  return (
    <div className="flex flex-1 flex-col gap-6 animate-fade-in" data-node-id="146:117">
      <button
        type="button"
        onClick={onClose}
        aria-label="Вернуться назад"
        className="flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-[30px] border border-border-soft bg-surface-muted shadow-[0_0_2px_rgba(0,0,0,0.05)] active:scale-[0.98] transition-transform"
        data-node-id="146:120"
      >
        <img src={arrowLeftIcon} alt="" className="h-4 w-4" aria-hidden />
      </button>

      <h1
        className="px-1 text-page-heading font-medium text-accent-dark"
        data-node-id="146:125"
      >
        Инструмент создания
      </h1>

      <div className="flex flex-col gap-3">
        {primaryActions.map((action) => (
          <CreationToolButton key={action.id} label={action.label} onClick={action.onClick} />
        ))}

        <div className="mt-[42px]">
          <CreationToolButton label="Закрыть" onClick={onClose} />
        </div>
      </div>
    </div>
  )
}
