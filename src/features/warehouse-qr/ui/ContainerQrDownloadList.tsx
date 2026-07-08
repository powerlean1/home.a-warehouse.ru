import { useState } from 'react'

import boxIcon from '@assets/icons/icon-cell-box.svg'
import downloadDarkIcon from '@assets/icons/icon-download-dark.svg'
import shelfIcon from '@assets/icons/icon-shelf.svg'
import type { WarehouseType } from '@/entities/warehouse'
import {
  downloadContainerQrPdf,
  downloadSingleContainerQrPdf,
} from '@/features/warehouse-qr/lib/downloadContainerQrPdf'
import type { CreatedContainerInfo } from '@/features/warehouse-qr/lib/containerQrUrl'

interface ContainerQrDownloadListProps {
  warehouseId: string
  warehouseName?: string
  type: WarehouseType
  containers: CreatedContainerInfo[]
  showDownloadAll?: boolean
  showHeader?: boolean
}

export function ContainerQrDownloadList({
  warehouseId,
  warehouseName,
  type,
  containers,
  showDownloadAll = true,
  showHeader = true,
}: ContainerQrDownloadListProps) {
  const [downloadingAll, setDownloadingAll] = useState(false)
  const [downloadingId, setDownloadingId] = useState<string | null>(null)
  const [error, setError] = useState('')

  if (containers.length === 0) return null

  const containerIcon = type === 'shelves' ? shelfIcon : boxIcon
  const itemLabel = type === 'shelves' ? 'стеллажа' : 'коробки'

  const handleDownloadAll = async () => {
    setDownloadingAll(true)
    setError('')

    try {
      await downloadContainerQrPdf({
        warehouseId,
        warehouseName: warehouseName ?? 'Склад',
        type,
        containers,
      })
    } catch {
      setError('Не удалось создать PDF')
    } finally {
      setDownloadingAll(false)
    }
  }

  const handleDownloadOne = async (container: CreatedContainerInfo) => {
    setDownloadingId(container.id)
    setError('')

    try {
      await downloadSingleContainerQrPdf(warehouseId, container)
    } catch {
      setError('Не удалось создать PDF')
    } finally {
      setDownloadingId(null)
    }
  }

  return (
    <div className="flex flex-col gap-3 px-3">
      {showHeader && (
        <div>
          <p className="text-form-label font-medium text-accent-dark">
            QR-код{type === 'shelves' ? ' стеллажа' : ' коробки'}
          </p>
          <p className="mt-1 text-sm text-text-muted">
            Скачайте PDF для печати и наклейки на {itemLabel}.
          </p>
        </div>
      )}

      <div className="flex flex-col gap-3">
        {containers.map((container) => (
          <div
            key={container.id}
            className="flex items-center gap-4 rounded-[25px] border border-border-soft bg-surface px-5 py-4 shadow-[0_0_2px_rgba(0,0,0,0.05)]"
          >
            <img src={containerIcon} alt="" className="h-[24px] w-[24px] shrink-0 object-contain" aria-hidden />
            <div className="min-w-0 flex-1">
              <p className="whitespace-normal break-words text-lg font-medium text-accent-dark">
                {container.name}
              </p>
              <p className="whitespace-normal break-words text-sm text-text-muted">
                {container.zoneName}
              </p>
            </div>
            <button
              type="button"
              onClick={() => void handleDownloadOne(container)}
              disabled={downloadingId === container.id || downloadingAll}
              aria-label={`Скачать QR для ${container.name}`}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full active:scale-95 transition-transform disabled:opacity-40"
            >
              <img src={downloadDarkIcon} alt="" className="h-6 w-6" aria-hidden />
            </button>
          </div>
        ))}
      </div>

      {showDownloadAll && containers.length > 1 && (
        <button
          type="button"
          onClick={() => void handleDownloadAll()}
          disabled={downloadingAll || downloadingId !== null}
          className="flex h-[51px] w-full items-center justify-center gap-3 rounded-[30px] border border-border-soft bg-surface-muted text-base font-medium text-accent-dark shadow-[0_0_2px_rgba(0,0,0,0.05)] active:scale-[0.98] transition-transform disabled:opacity-50"
        >
          <img src={downloadDarkIcon} alt="" className="h-5 w-5" aria-hidden />
          {downloadingAll ? 'Подготовка PDF…' : 'Скачать все'}
        </button>
      )}

      {error && <p className="text-sm text-danger">{error}</p>}
    </div>
  )
}
