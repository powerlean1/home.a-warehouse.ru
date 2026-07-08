import { useState } from 'react'

import arrowLeftIcon from '@assets/icons/icon-arrow-left.svg'

import type { ImportedItemDraft } from '@/features/warehouse-import'
import { ItemFormInput } from '@/shared/ui/ItemFormField'
import { ItemSummaryCard } from '@/widgets/ItemSummaryCard'
import { cn } from '@/shared/lib/cn'

interface WarehouseImportDuplicateEditScreenProps {
  importedItem: ImportedItemDraft
  onBack: () => void
  onSave: (name: string, article: string) => void
  saving?: boolean
  error?: string
}

function isPhotoUrl(value: string): boolean {
  return /^https?:\/\//i.test(value)
}

function resolveImportedPhoto(photo: string): string | undefined {
  if (!photo) return undefined
  if (isPhotoUrl(photo) || photo.startsWith('data:')) return photo
  return photo
}

export function WarehouseImportDuplicateEditScreen({
  importedItem,
  onBack,
  onSave,
  saving = false,
  error,
}: WarehouseImportDuplicateEditScreenProps) {
  const [name, setName] = useState('')
  const [article, setArticle] = useState('')

  const handleSave = () => {
    onSave(name, article)
  }

  return (
    <div className="flex flex-1 flex-col gap-6 animate-fade-in" data-node-id="249:429">
      <button
        type="button"
        onClick={onBack}
        aria-label="Вернуться назад"
        className="flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-[30px] border border-border-soft bg-surface-muted shadow-[0_0_2px_rgba(0,0,0,0.05)] active:scale-[0.98] transition-transform"
        data-node-id="249:432"
      >
        <img src={arrowLeftIcon} alt="" className="h-4 w-4" aria-hidden />
      </button>

      <h1
        className="px-1 text-page-heading font-medium leading-normal text-accent-dark"
        data-node-id="249:458"
      >
        Добавленный товар
      </h1>

      <ItemSummaryCard
        name={importedItem.name}
        article={importedItem.article.trim() || undefined}
        photo={resolveImportedPhoto(importedItem.photo)}
      />

      <section className="flex flex-col gap-3">
        <h2
          className="px-1 text-page-heading font-medium leading-normal text-accent-dark"
          data-node-id="249:464"
        >
          Новое название
        </h2>
        <ItemFormInput
          value={name}
          onChange={setName}
          placeholder="Название товара"
        />
      </section>

      <section className="flex flex-col gap-3">
        <h2
          className="px-1 text-page-heading font-medium leading-normal text-accent-dark"
          data-node-id="249:465"
        >
          Новый артикул
        </h2>
        <ItemFormInput
          value={article}
          onChange={setArticle}
          placeholder="Артикул"
        />
      </section>

      {error && (
        <p className="px-1 text-sm text-danger" role="alert">
          {error}
        </p>
      )}

      <div className="fixed bottom-6 left-0 right-0 z-20 mx-auto w-full max-w-md px-page pb-safe">
        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          className={cn(
            'flex h-[62px] w-full items-center justify-center rounded-[25px] bg-accent-dark text-page-heading font-medium leading-normal text-white shadow-[0_0_2px_rgba(0,0,0,0.05)] active:scale-[0.98] transition-transform',
            saving && 'opacity-60',
          )}
          data-node-id="249:452"
        >
          <span data-node-id="249:453">{saving ? 'Сохранение…' : 'Сохранить'}</span>
        </button>
      </div>
    </div>
  )
}
