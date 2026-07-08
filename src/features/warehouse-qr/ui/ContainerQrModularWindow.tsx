import type { WarehouseType } from '@/entities/warehouse'
import type { CreatedContainerInfo } from '@/features/warehouse-qr/lib/containerQrUrl'
import { ContainerQrDownloadList } from '@/features/warehouse-qr/ui/ContainerQrDownloadList'
import { EditModalActionButton } from '@/shared/ui/EditModal'
import { ModularWindow, ModularWindowStickyFooter } from '@/shared/ui/ModularWindow'

interface ContainerQrModularWindowProps {
  open: boolean
  onClose: () => void
  warehouseId: string
  warehouseName?: string
  type: WarehouseType
  containers: CreatedContainerInfo[]
}

export function ContainerQrModularWindow({
  open,
  onClose,
  warehouseId,
  warehouseName,
  type,
  containers,
}: ContainerQrModularWindowProps) {
  const title = type === 'shelves' ? 'QR-код стеллажа' : 'QR-код коробки'
  const itemLabel = type === 'shelves' ? 'стеллажа' : 'коробки'

  return (
    <ModularWindow open={open} onClose={onClose}>
      <div className="flex flex-col gap-6 px-3 pt-8">
        <h2 className="px-3 text-modal-title font-medium text-accent-dark">{title}</h2>
        <p className="px-3 text-sm text-text-muted">
          Скачайте PDF для печати и наклейки на {itemLabel}.
        </p>

        <ContainerQrDownloadList
          warehouseId={warehouseId}
          warehouseName={warehouseName}
          type={type}
          containers={containers}
          showHeader={false}
        />
      </div>

      <ModularWindowStickyFooter>
        <EditModalActionButton onClick={onClose}>Готово</EditModalActionButton>
      </ModularWindowStickyFooter>
    </ModularWindow>
  )
}
