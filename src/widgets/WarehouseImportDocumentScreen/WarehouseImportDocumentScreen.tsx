import { useRef, useState, type DragEvent } from 'react'

import arrowLeftIcon from '@assets/icons/icon-arrow-left.svg'
import uploadIcon from '@assets/icons/icon-import-download-sheet.svg'

import { resolveActiveTemplate } from '@/features/export-template'
import type { ImportedItemDraft } from '@/features/warehouse-import'
import { parseExcelImportFile } from '@/features/warehouse-import'
import { cn } from '@/shared/lib/cn'

interface WarehouseImportDocumentScreenProps {
  warehouseId: string
  onClose: () => void
  onItemsLoaded: (items: ImportedItemDraft[]) => void
}

interface ImportColumnRowProps {
  index: number
  label: string
}

function ImportColumnRow({ index, label }: ImportColumnRowProps) {
  return (
    <div
      className="flex h-[62px] w-full items-center rounded-[30px] border border-[#dadada] bg-white px-6 shadow-[0_0_2px_rgba(0,0,0,0.05)]"
      data-node-id="245:285"
    >
      <span className="w-8 shrink-0 text-center text-[20px] font-medium leading-normal text-accent-dark">
        {index + 1}
      </span>
      <span className="min-w-0 flex-1 truncate px-2 text-center text-[20px] font-medium leading-normal text-accent-dark">
        {label}
      </span>
      <span className="w-8 shrink-0" aria-hidden />
    </div>
  )
}

const ACCEPTED_FILE_TYPES = '.xlsx,.xls,.csv'

export function WarehouseImportDocumentScreen({
  warehouseId,
  onClose,
  onItemsLoaded,
}: WarehouseImportDocumentScreenProps) {
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [isDragging, setIsDragging] = useState(false)
  const [parsing, setParsing] = useState(false)
  const [error, setError] = useState('')

  const columns = resolveActiveTemplate(warehouseId).columns

  const processFile = async (file: File | undefined) => {
    if (!file) return

    setSelectedFile(file)
    setParsing(true)
    setError('')

    try {
      const items = await parseExcelImportFile(file, columns)
      onItemsLoaded(items)
    } catch (parseError) {
      const message =
        parseError instanceof Error ? parseError.message : 'Не удалось обработать файл'
      setError(message)
    } finally {
      setParsing(false)
    }
  }

  const handleDragOver = (event: DragEvent<HTMLButtonElement>) => {
    event.preventDefault()
    setIsDragging(true)
  }

  const handleDragLeave = () => {
    setIsDragging(false)
  }

  const handleDrop = (event: DragEvent<HTMLButtonElement>) => {
    event.preventDefault()
    setIsDragging(false)
    void processFile(event.dataTransfer.files[0])
  }

  return (
    <div className="flex flex-1 flex-col gap-6 animate-fade-in" data-node-id="245:177">
      <button
        type="button"
        onClick={onClose}
        aria-label="Вернуться назад"
        className="flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-[30px] border border-border-soft bg-surface-muted shadow-[0_0_2px_rgba(0,0,0,0.05)] active:scale-[0.98] transition-transform"
        data-node-id="245:257"
      >
        <img src={arrowLeftIcon} alt="" className="h-4 w-4" aria-hidden />
      </button>

      <h1
        className="px-1 text-page-heading font-medium leading-normal text-accent-dark"
        data-node-id="245:265"
      >
        Загрузить документ
      </h1>

      <input
        ref={fileInputRef}
        type="file"
        accept={ACCEPTED_FILE_TYPES}
        className="hidden"
        onChange={(event) => {
          void processFile(event.target.files?.[0])
          event.target.value = ''
        }}
      />

      <button
        type="button"
        onClick={() => fileInputRef.current?.click()}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        disabled={parsing}
        className={cn(
          'flex h-[142px] w-full flex-col items-center justify-center gap-3 rounded-[30px] border border-[#dadada] bg-[#fbfbfb] px-6 shadow-[0_0_2px_rgba(0,0,0,0.05)] transition-colors disabled:opacity-60',
          isDragging && 'border-accent-dark bg-white',
        )}
        data-node-id="245:269"
      >
        <img src={uploadIcon} alt="" className="h-8 w-8 opacity-60" aria-hidden />
        <p className="max-w-[174px] text-center text-[12px] font-medium leading-normal text-[#999]">
          {parsing
            ? 'Обработка файла…'
            : selectedFile
              ? selectedFile.name
              : 'Нажмите для загрузки или перетащите файл'}
        </p>
      </button>

      {error && (
        <p className="px-1 text-sm text-danger" role="alert">
          {error}
        </p>
      )}

      <div className="flex flex-col gap-3">
        <h2
          className="px-1 text-page-heading font-medium leading-normal text-accent-dark"
          data-node-id="245:282"
        >
          Сейчас структура файлов
        </h2>

        <div className="flex flex-col gap-3">
          {columns.map((column, index) => (
            <ImportColumnRow key={column.id} index={index} label={column.label} />
          ))}
        </div>
      </div>
    </div>
  )
}
