import { useEffect, useMemo, useState } from 'react'

import arrowLeftIcon from '@assets/icons/icon-arrow-left.svg'
import { defaultItemPhoto } from '@/shared/assets/defaultItemPhoto'

import { setItemParameters } from '@/entities/item'
import { isPalletContainerName } from '@/entities/container'
import type { ImportedItemDraft } from '@/features/warehouse-import'
import { useWarehouseDetail } from '@/features/warehouse-detail'
import { useCellRepo, useItemRepo } from '@/shared/hooks/useRepositories'
import { AddItemFormSelect } from '@/shared/ui/ItemFormField'
import { cn } from '@/shared/lib/cn'

interface WarehouseImportDistributionScreenProps {
  warehouseId: string
  items: ImportedItemDraft[]
  initialIndex?: number
  onBack: () => void
  onComplete: () => void
}

function formatDistributedCount(distributed: number, total: number): string {
  const mod10 = total % 10
  const mod100 = total % 100

  let noun = 'товаров'
  if (mod10 === 1 && mod100 !== 11) noun = 'товар'
  else if (mod10 >= 2 && mod10 <= 4 && (mod100 < 10 || mod100 >= 20)) noun = 'товара'

  return `Распределено ${distributed}/${total} ${noun}`
}

function isPhotoUrl(value: string): boolean {
  return /^https?:\/\//i.test(value)
}

export function WarehouseImportDistributionScreen({
  warehouseId,
  items,
  initialIndex = 0,
  onBack,
  onComplete,
}: WarehouseImportDistributionScreenProps) {
  const itemRepo = useItemRepo()
  const cellRepo = useCellRepo()
  const { zones, containersByZone, loading, isBoxes } = useWarehouseDetail(warehouseId)

  const [currentIndex, setCurrentIndex] = useState(initialIndex)
  const [containerId, setContainerId] = useState('')
  const [cellId, setCellId] = useState('')
  const [cells, setCells] = useState<Array<{ id: string; name: string }>>([])
  const [cellsLoaded, setCellsLoaded] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const isShelves = !isBoxes
  const currentItem = items[currentIndex]
  const distributedCount = currentIndex

  const placementOptions = useMemo(() => {
    return zones.flatMap((zone) => {
      const containers = (containersByZone[zone.id] ?? []).filter(
        (container) => !isShelves || !isPalletContainerName(container.name),
      )

      return containers.map((container) => ({
        value: container.id,
        label: `${zone.name}, ${container.name}`,
        zoneId: zone.id,
      }))
    })
  }, [zones, containersByZone, isShelves])

  useEffect(() => {
    setContainerId('')
    setCellId('')
    setCells([])
    setCellsLoaded(!isShelves)
    setError('')
  }, [currentIndex, isShelves])

  useEffect(() => {
    if (!containerId && placementOptions[0]) {
      setContainerId(placementOptions[0].value)
    }
  }, [containerId, placementOptions])

  useEffect(() => {
    if (!isShelves || !containerId) {
      setCells([])
      setCellId('')
      setCellsLoaded(!isShelves)
      return
    }

    let cancelled = false
    setCellsLoaded(false)

    void cellRepo.getByShelf(containerId).then((list) => {
      if (cancelled) return

      const nextCells = list.map((cell) => ({ id: cell.id, name: cell.name }))
      setCells(nextCells)
      setCellsLoaded(true)
      setCellId(nextCells[0]?.id ?? '')
    })

    return () => {
      cancelled = true
    }
  }, [isShelves, containerId, cellRepo])

  const handleContinue = async () => {
    if (!currentItem || saving) return

    if (!containerId) {
      setError(isShelves ? 'Выберите стеллаж' : 'Выберите коробку')
      return
    }

    if (isShelves) {
      if (!cellsLoaded) return

      if (cells.length === 0) {
        setError('Сначала создайте ячейку на стеллаже')
        return
      }

      if (!cellId) {
        setError('Выберите ячейку')
        return
      }
    }

    setSaving(true)
    setError('')

    try {
      await itemRepo.create({
        parentId: containerId,
        parentType: isShelves ? 'shelf' : 'box',
        cellId: isShelves ? cellId : undefined,
        name: currentItem.name.trim(),
        article: currentItem.article.trim() || undefined,
        quantity: currentItem.quantity,
        photo: isPhotoUrl(currentItem.photo) ? undefined : currentItem.photo || undefined,
        tags: setItemParameters(currentItem.parameters),
      })

      const nextIndex = currentIndex + 1
      if (nextIndex >= items.length) {
        onComplete()
        return
      }

      setCurrentIndex(nextIndex)
    } catch (continueError) {
      console.error('Failed to import item:', continueError)
      setError('Не удалось сохранить товар')
    } finally {
      setSaving(false)
    }
  }

  if (!currentItem) {
    return null
  }

  const photoPreview = isPhotoUrl(currentItem.photo) ? currentItem.photo : defaultItemPhoto

  return (
    <div className="flex flex-1 flex-col gap-6 animate-fade-in" data-node-id="245:305">
      <button
        type="button"
        onClick={onBack}
        aria-label="Вернуться назад"
        className="flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-[30px] border border-border-soft bg-surface-muted shadow-[0_0_2px_rgba(0,0,0,0.05)] active:scale-[0.98] transition-transform"
        data-node-id="245:308"
      >
        <img src={arrowLeftIcon} alt="" className="h-4 w-4" aria-hidden />
      </button>

      <div className="flex flex-col gap-1">
        <h1
          className="px-1 text-page-heading font-medium leading-normal text-accent-dark"
          data-node-id="245:312"
        >
          Добавленные товары
        </h1>
        <p
          className="px-1 text-[16px] font-medium leading-normal text-[rgba(44,44,44,0.6)]"
          data-node-id="246:364"
        >
          {formatDistributedCount(distributedCount, items.length)}
        </p>
      </div>

      {loading ? (
        <div className="h-[96px] animate-pulse rounded-[25px] bg-surface-muted" />
      ) : (
        <div
          className="flex h-[96px] items-center gap-4 rounded-[25px] border border-[#dadada] bg-white px-[22px] shadow-[0_0_2px_rgba(0,0,0,0.05)]"
          data-node-id="246:366"
        >
          <img
            src={photoPreview}
            alt=""
            className="h-[52px] w-[52px] shrink-0 rounded-[14px] object-cover"
            data-node-id="246:367"
          />
          <div className="min-w-0 flex-1">
            <p
              className="truncate text-[20px] font-medium leading-normal text-accent-dark"
              data-node-id="246:368"
            >
              {currentItem.name}
            </p>
            {currentItem.article && (
              <p
                className="truncate text-card-title font-medium leading-normal text-[rgba(44,44,44,0.5)]"
                data-node-id="246:369"
              >
                {currentItem.article}
              </p>
            )}
          </div>
        </div>
      )}

      <section className="flex flex-col gap-3">
        <h2
          className="px-1 text-page-heading font-medium leading-normal text-accent-dark"
          data-node-id="246:371"
        >
          Куда разместить
        </h2>
        <AddItemFormSelect
          variant="create"
          textAlign="left"
          value={containerId}
          onChange={setContainerId}
          options={placementOptions.map((option) => ({
            value: option.value,
            label: option.label,
          }))}
          placeholder={isShelves ? 'Нет стеллажей' : 'Нет коробок'}
        />
      </section>

      {isShelves && (
        <section className="flex flex-col gap-3">
          <h2
            className="px-1 text-page-heading font-medium leading-normal text-accent-dark"
            data-node-id="246:376"
          >
            Выберите ячейку
          </h2>
          {cellsLoaded && cells.length > 0 ? (
            <AddItemFormSelect
              variant="create"
              textAlign="left"
              value={cellId}
              onChange={setCellId}
              options={cells.map((cell) => ({ value: cell.id, label: cell.name }))}
              placeholder="Выберите ячейку"
            />
          ) : (
            <div className="flex h-[62px] items-center rounded-[30px] border border-[#dadada] bg-white px-6 text-left text-[20px] font-medium text-[rgba(44,44,44,0.5)] shadow-[0_0_2px_rgba(0,0,0,0.05)]">
              {cellsLoaded ? 'Ячейки не найдены' : 'Загрузка ячеек…'}
            </div>
          )}
        </section>
      )}

      {error && (
        <p className="px-1 text-sm text-danger" role="alert">
          {error}
        </p>
      )}

      <div className="fixed bottom-6 left-0 right-0 z-20 mx-auto w-full max-w-md px-page pb-safe">
        <button
          type="button"
          onClick={() => void handleContinue()}
          disabled={saving || loading}
          className={cn(
            'flex h-[62px] w-full items-center justify-center rounded-[25px] bg-accent-dark text-page-heading font-medium leading-normal text-white shadow-[0_0_2px_rgba(0,0,0,0.05)] active:scale-[0.98] transition-transform',
            (saving || loading) && 'opacity-60',
          )}
          data-node-id="246:385"
        >
          <span data-node-id="246:382">{saving ? 'Сохранение…' : 'Продолжить'}</span>
        </button>
      </div>
    </div>
  )
}
