import { useState } from 'react'
import boxIcon from '@assets/icons/icon-cell-box.svg'
import downloadIcon from '@assets/icons/icon-download-dark.svg'
import dividerIcon from '@assets/icons/icon-divider.svg'
import palletIcon from '@assets/icons/icon-pallet.svg'
import shelfIcon from '@assets/icons/icon-shelf.svg'
import type { WarehouseType } from '@/entities/warehouse'
import { isPalletContainerName } from '@/entities/container'
import {
  downloadContainerQrPdf,
  downloadSingleContainerQrPdf,
} from '@/features/warehouse-qr/lib/downloadContainerQrPdf'
import type { CreatedContainerInfo } from '@/features/warehouse-qr/lib/containerQrUrl'

interface QrDownloadGroupCardProps {
  items: CreatedContainerInfo[]
  icon: string
  downloadingId: string | null
  downloadingAll: boolean
  onDownload: (container: CreatedContainerInfo) => void
}

function QrDownloadGroupCard({
  items,
  icon,
  downloadingId,
  downloadingAll,
  onDownload,
}: QrDownloadGroupCardProps) {
  if (items.length === 0) return null

  return (
    <div className="overflow-hidden rounded-[25px] border border-[#dadada] bg-white shadow-[0_0_2px_rgba(0,0,0,0.05)]">
      {items.map((item, index) => (
        <div key={item.id}>
          {index > 0 && (
            <div className="px-[22px]">
              <img src={dividerIcon} alt="" className="h-px w-full" aria-hidden />
            </div>
          )}
          <div className="flex h-[62px] items-center gap-4 px-5">
            <img src={icon} alt="" className="h-[24px] w-[24px] shrink-0 object-contain" aria-hidden />
            <span className="min-w-0 flex-1 truncate text-sm font-medium text-accent-dark">
              {item.name}
            </span>
            <button
              type="button"
              onClick={() => onDownload(item)}
              disabled={downloadingId === item.id || downloadingAll}
              aria-label={`Скачать QR для ${item.name}`}
              className="flex h-5 w-5 shrink-0 items-center justify-center active:opacity-70 transition-opacity disabled:opacity-40"
            >
              <img src={downloadIcon} alt="" className="h-5 w-5" aria-hidden />
            </button>
          </div>
        </div>
      ))}
    </div>
  )
}

interface WarehouseQrDownloadBlockProps {
  warehouseId: string
  warehouseName?: string
  type: WarehouseType
  containers: CreatedContainerInfo[]
}

export function WarehouseQrDownloadBlock({
  warehouseId,
  warehouseName,
  type,
  containers,
}: WarehouseQrDownloadBlockProps) {
  const [downloadingAll, setDownloadingAll] = useState(false)
  const [downloadingId, setDownloadingId] = useState<string | null>(null)
  const [error, setError] = useState('')

  if (containers.length === 0) return null

  const shelfContainers =
    type === 'shelves'
      ? containers.filter((container) => !isPalletContainerName(container.name))
      : []
  const palletContainers =
    type === 'shelves'
      ? containers.filter((container) => isPalletContainerName(container.name))
      : []
  const boxContainers = type === 'boxes' ? containers : []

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
    <div className="flex flex-col gap-3">
      <p className="px-1 text-sm font-medium text-accent-dark">Скачайте QR-коды</p>

      <div className="flex flex-col gap-[14px]">
        {type === 'shelves' ? (
          <>
            <QrDownloadGroupCard
              items={shelfContainers}
              icon={shelfIcon}
              downloadingId={downloadingId}
              downloadingAll={downloadingAll}
              onDownload={(container) => void handleDownloadOne(container)}
            />
            <QrDownloadGroupCard
              items={palletContainers}
              icon={palletIcon}
              downloadingId={downloadingId}
              downloadingAll={downloadingAll}
              onDownload={(container) => void handleDownloadOne(container)}
            />
          </>
        ) : (
          <QrDownloadGroupCard
            items={boxContainers}
            icon={boxIcon}
            downloadingId={downloadingId}
            downloadingAll={downloadingAll}
            onDownload={(container) => void handleDownloadOne(container)}
          />
        )}
      </div>

      {containers.length > 1 && (
        <button
          type="button"
          onClick={() => void handleDownloadAll()}
          disabled={downloadingAll || downloadingId !== null}
          className="flex h-[42px] w-full items-center justify-center gap-3 rounded-[30px] border border-[#e7e7e7] bg-white text-sm font-medium text-accent-dark active:opacity-70 transition-opacity disabled:opacity-50"
        >
          <img src={downloadIcon} alt="" className="h-4 w-4 shrink-0" aria-hidden />
          {downloadingAll ? 'Подготовка PDF…' : 'Скачать все сразу'}
        </button>
      )}

      {error && <p className="px-1 text-sm text-danger">{error}</p>}
    </div>
  )
}
