import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import closeIcon from '@assets/icons/icon-close-sheet.svg'
import editIcon from '@assets/icons/icon-edit-sheet.svg'
import { useWarehouseRepo } from '@/shared/hooks/useRepositories'
import { cn } from '@/shared/lib/cn'

interface WarehouseNameRenameSheetProps {
  open: boolean
  warehouseId: string
  warehouseName: string
  onClose: () => void
  onRenamed?: () => void
}

function MenuPill({
  icon,
  label,
  onClick,
}: {
  icon: string
  label: string
  onClick?: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'flex h-[42px] w-full items-center gap-4 rounded-[30px] border border-[#e7e7e7] bg-white px-[22px]',
        'text-left text-sm font-medium text-accent-dark active:opacity-70 transition-opacity',
      )}
    >
      <img src={icon} alt="" className="size-[14px] shrink-0" aria-hidden />
      <span className="min-w-0 truncate">{label}</span>
    </button>
  )
}

export function WarehouseNameRenameSheet({
  open,
  warehouseId,
  warehouseName,
  onClose,
  onRenamed,
}: WarehouseNameRenameSheetProps) {
  const warehouseRepo = useWarehouseRepo()
  const [name, setName] = useState(warehouseName)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!open) return
    setName(warehouseName)
    setError('')
    setLoading(false)
  }, [open, warehouseName])

  useEffect(() => {
    if (!open) return

    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }

    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'

    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [open, onClose])

  const handleSave = async () => {
    const trimmed = name.trim()
    if (!trimmed) {
      setError('Введите название склада')
      return
    }

    setLoading(true)
    setError('')

    try {
      await warehouseRepo.update(warehouseId, { name: trimmed })
      onRenamed?.()
      setLoading(false)
    } catch {
      setError('Не удалось переименовать склад')
      setLoading(false)
    }
  }

  if (!open) return null

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center overflow-hidden">
      <button
        type="button"
        className="absolute inset-0 bg-black/20 animate-fade-in"
        onClick={onClose}
        aria-label="Закрыть"
      />

      <div className="relative w-full max-w-md rounded-t-[40px] bg-[#efefef] pb-safe animate-slide-up">
        <div className="flex justify-center pt-3 pb-5">
          <div className="h-1 w-[72px] rounded-[10px] bg-[#bababa]" />
        </div>

        <div className="flex flex-col gap-[22px] px-page pb-6">
          <MenuPill icon={closeIcon} label="Закрыть" onClick={onClose} />

          <div className="overflow-hidden rounded-[30px] border border-[#e7e7e7] bg-white p-[22px]">
            <div className="mb-4 flex items-center gap-3">
              <img src={editIcon} alt="" className="size-[14px] shrink-0" aria-hidden />
              <p className="text-sm font-medium text-accent-dark">Переименовать склад</p>
            </div>
            <input
              type="text"
              placeholder="Например, Хранилище"
              value={name}
              onChange={(event) => {
                setName(event.target.value)
                if (error) setError('')
              }}
              autoFocus
              className={cn(
                'mb-3 h-[62px] w-full rounded-[30px] border border-[#dadada] bg-white px-8 text-[20px] font-medium text-accent-dark placeholder:text-[rgba(44,44,44,0.5)] outline-none',
                error && 'border-danger text-danger placeholder:text-danger/50',
              )}
            />
            {error && <p className="mb-3 text-sm text-danger">{error}</p>}
            <button
              type="button"
              onClick={() => void handleSave()}
              disabled={loading}
              className="flex h-[42px] w-full items-center justify-center rounded-[20px] bg-accent-dark text-sm font-medium text-white disabled:opacity-50"
            >
              {loading ? 'Сохранение…' : 'Сохранить'}
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  )
}
