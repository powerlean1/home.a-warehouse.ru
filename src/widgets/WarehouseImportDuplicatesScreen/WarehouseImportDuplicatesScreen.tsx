import arrowLeftIcon from '@assets/icons/icon-arrow-left.svg'

import type { ImportDuplicateConflict } from '@/features/warehouse-import'
import { ItemSummaryCard } from '@/widgets/ItemSummaryCard'
import { cn } from '@/shared/lib/cn'

interface WarehouseImportDuplicatesScreenProps {
  conflicts: ImportDuplicateConflict[]
  currentIndex: number
  onBack: () => void
  onReplace: () => void
  onEdit: () => void
  replacing?: boolean
}

function formatDuplicateCount(currentIndex: number, total: number): string {
  const mod10 = total % 10
  const mod100 = total % 100

  let noun = 'товаров'
  if (mod10 === 1 && mod100 !== 11) noun = 'товар'
  else if (mod10 >= 2 && mod10 <= 4 && (mod100 < 10 || mod100 >= 20)) noun = 'товара'

  return `Всего ${currentIndex + 1}/${total} ${noun}`
}

function isPhotoUrl(value: string): boolean {
  return /^https?:\/\//i.test(value)
}

function resolveImportedPhoto(photo: string): string | undefined {
  if (!photo) return undefined
  if (isPhotoUrl(photo) || photo.startsWith('data:')) return photo
  return photo
}

export function WarehouseImportDuplicatesScreen({
  conflicts,
  currentIndex,
  onBack,
  onReplace,
  onEdit,
  replacing = false,
}: WarehouseImportDuplicatesScreenProps) {
  const conflict = conflicts[currentIndex]
  if (!conflict) return null

  const { importedItem, existingItem } = conflict

  return (
    <div className="flex flex-1 flex-col gap-6 animate-fade-in" data-node-id="246:393">
      <button
        type="button"
        onClick={onBack}
        aria-label="Вернуться назад"
        className="flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-[30px] border border-border-soft bg-surface-muted shadow-[0_0_2px_rgba(0,0,0,0.05)] active:scale-[0.98] transition-transform"
        data-node-id="246:396"
      >
        <img src={arrowLeftIcon} alt="" className="h-4 w-4" aria-hidden />
      </button>

      <div className="flex flex-col gap-1">
        <h1
          className="px-1 text-page-heading font-medium leading-normal text-accent-dark"
          data-node-id="246:400"
        >
          Найдены дубликаты
        </h1>
        <p
          className="px-1 text-[16px] font-medium leading-normal text-[rgba(44,44,44,0.6)]"
          data-node-id="246:402"
        >
          {formatDuplicateCount(currentIndex, conflicts.length)}
        </p>
      </div>

      <section className="flex flex-col gap-3">
        <h2
          className="px-1 text-page-heading font-medium leading-normal text-accent-dark"
          data-node-id="246:419"
        >
          Существующий товар
        </h2>
        <ItemSummaryCard
          name={existingItem.name}
          article={existingItem.article}
          photo={existingItem.photo}
        />
      </section>

      <section className="flex flex-col gap-3">
        <h2
          className="px-1 text-page-heading font-medium leading-normal text-accent-dark"
          data-node-id="246:425"
        >
          Добавленный товар
        </h2>
        <ItemSummaryCard
          name={importedItem.name}
          article={importedItem.article.trim() || undefined}
          photo={resolveImportedPhoto(importedItem.photo)}
        />
      </section>

      <div className="fixed bottom-6 left-0 right-0 z-20 mx-auto flex w-full max-w-md flex-col gap-3 px-page pb-safe">
        <button
          type="button"
          onClick={onReplace}
          disabled={replacing}
          className={cn(
            'flex h-[62px] w-full items-center justify-center rounded-[25px] bg-surface-muted text-page-heading font-medium leading-normal text-accent-dark shadow-[0_0_2px_rgba(0,0,0,0.05)] active:scale-[0.98] transition-transform',
            replacing && 'opacity-60',
          )}
          data-node-id="246:427"
        >
          <span data-node-id="246:428">
            {replacing ? 'Сохранение…' : 'Заменить на новый'}
          </span>
        </button>
        <button
          type="button"
          onClick={onEdit}
          disabled={replacing}
          className={cn(
            'flex h-[62px] w-full items-center justify-center rounded-[25px] bg-accent-dark text-page-heading font-medium leading-normal text-white shadow-[0_0_2px_rgba(0,0,0,0.05)] active:scale-[0.98] transition-transform',
            replacing && 'opacity-60',
          )}
          data-node-id="246:417"
        >
          <span data-node-id="246:418">Редактировать товар</span>
        </button>
      </div>
    </div>
  )
}
