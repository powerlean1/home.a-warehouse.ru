import { useState } from 'react'
import arrowLeftIcon from '@assets/icons/icon-arrow-left.svg'
import palletIcon from '@assets/icons/icon-pallet.svg'
import shelfIcon from '@assets/icons/icon-shelf.svg'
import boxIcon from '@assets/icons/icon-cell-box.svg'
import downloadIcon from '@assets/icons/icon-download-dark.svg'
import dividerIcon from '@assets/icons/icon-divider.svg'
import {
  downloadContainerQrPdf,
  downloadSingleContainerQrPdf,
} from '@/features/warehouse-qr/lib/downloadContainerQrPdf'
import {
  isPalletContainerName,
  type CreatedContainerInfo,
} from '@/pages/WarehouseCreatePage/types'
import type { WarehouseType } from '@/entities/warehouse'

interface WarehouseCreateStepThreeProps {
  warehouseId?: string
  warehouseName: string
  type: WarehouseType
  containers: CreatedContainerInfo[]
  preparing: boolean
  prepareError?: string
  loading: boolean
  onBack: () => void
  onFinish: () => void
}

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
    <div className="overflow-hidden rounded-[25px] border border-[#dadada] bg-surface shadow-[0_0_2px_rgba(0,0,0,0.05)]">
      {items.map((item, index) => (
        <div key={item.id}>
          {index > 0 && (
            <div className="px-[22px]">
              <img src={dividerIcon} alt="" className="h-px w-full" aria-hidden />
            </div>
          )}
          <div className="flex h-[62px] items-center gap-4 px-5">
            <img src={icon} alt="" className="h-[24px] w-[24px] shrink-0 object-contain" aria-hidden />
            <span className="min-w-0 flex-1 truncate text-card-title font-medium text-accent-dark">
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

export function WarehouseCreateStepThree({
  warehouseId,
  warehouseName,
  type,
  containers,
  preparing,
  prepareError = '',
  loading,
  onBack,
  onFinish,
}: WarehouseCreateStepThreeProps) {
  const [downloadingAll, setDownloadingAll] = useState(false)
  const [downloadingId, setDownloadingId] = useState<string | null>(null)
  const [error, setError] = useState('')

  const shelfContainers =
    type === 'shelves'
      ? containers.filter((container) => !isPalletContainerName(container.name))
      : []
  const palletContainers =
    type === 'shelves'
      ? containers.filter((container) => isPalletContainerName(container.name))
      : []
  const boxContainers = type === 'boxes' ? containers : []
  const canDownload = Boolean(warehouseId) && !preparing

  const handleDownloadAll = async () => {
    if (!warehouseId) {
      setError('Подождите, идёт подготовка QR-кодов')
      return
    }

    setDownloadingAll(true)
    setError('')

    try {
      await downloadContainerQrPdf({
        warehouseId,
        warehouseName,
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
    if (!warehouseId) {
      setError('Подождите, идёт подготовка QR-кодов')
      return
    }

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
    <div className="flex min-h-0 flex-1 flex-col animate-fade-in" data-node-id="148:748">
      <div className="flex flex-col gap-6">
        <button
          type="button"
          onClick={onBack}
          aria-label="Вернуться назад"
          className="flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-[30px] border border-border-soft bg-surface-muted shadow-[0_0_2px_rgba(0,0,0,0.05)] active:scale-[0.98] transition-transform"
          data-node-id="148:872"
        >
          <img src={arrowLeftIcon} alt="" className="h-4 w-4" aria-hidden />
        </button>

        <h1
          className="px-1 text-page-title font-semibold text-accent-dark"
          data-node-id="148:876"
        >
          {warehouseName}
        </h1>
      </div>

      <section className="mt-10 flex min-h-0 flex-1 flex-col">
        <h2
          className="mb-[22px] px-2 text-page-heading font-medium text-accent-dark"
          data-node-id="148:861"
        >
          Скачайте QR-коды
        </h2>

        <div className="min-h-0 flex-1 overflow-y-auto">
          <div className="flex flex-col gap-[22px] pb-4">
            {type === 'shelves' ? (
              <>
                <QrDownloadGroupCard
                  items={shelfContainers}
                  icon={shelfIcon}
                  downloadingId={downloadingId}
                  downloadingAll={downloadingAll}
                  onDownload={handleDownloadOne}
                />
                <QrDownloadGroupCard
                  items={palletContainers}
                  icon={palletIcon}
                  downloadingId={downloadingId}
                  downloadingAll={downloadingAll}
                  onDownload={handleDownloadOne}
                />
              </>
            ) : (
              <QrDownloadGroupCard
                items={boxContainers}
                icon={boxIcon}
                downloadingId={downloadingId}
                downloadingAll={downloadingAll}
                onDownload={handleDownloadOne}
              />
            )}
          </div>

          {preparing && containers.length === 0 && (
            <p className="px-2 text-sm text-text-muted">Подготовка QR-кодов…</p>
          )}
          {(error || prepareError) && (
            <p className="px-2 text-sm text-danger">{error || prepareError}</p>
          )}
        </div>
      </section>

      <div className="fixed bottom-6 left-0 right-0 z-20 mx-auto flex w-full max-w-md flex-col gap-3 px-page pb-safe">
        <button
          type="button"
          onClick={handleDownloadAll}
          disabled={!canDownload || downloadingAll || containers.length === 0 || preparing}
          className="flex h-[62px] w-full items-center justify-center gap-3 rounded-[25px] bg-surface-muted text-page-heading font-medium text-accent-dark shadow-[0_0_2px_rgba(0,0,0,0.05)] active:scale-[0.98] transition-transform disabled:opacity-50"
          data-node-id="148:863"
        >
          <img src={downloadIcon} alt="" className="h-5 w-5 shrink-0" aria-hidden />
          <span data-node-id="148:864">
            {downloadingAll ? 'Подготовка PDF…' : 'Скачать все сразу'}
          </span>
        </button>

        <button
          type="button"
          onClick={onFinish}
          disabled={loading}
          className="flex h-[62px] w-full items-center justify-center rounded-[25px] bg-accent-dark text-page-heading font-medium text-white shadow-[0_0_2px_rgba(0,0,0,0.1)] active:scale-[0.98] transition-transform disabled:opacity-60"
          data-node-id="148:879"
        >
          <span data-node-id="148:880">{loading ? 'Создание…' : 'Продолжить'}</span>
        </button>
      </div>
    </div>
  )
}
