import { type ReactNode, useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import closeIcon from '@assets/icons/icon-close-sheet.svg'
import editIcon from '@assets/icons/icon-edit-sheet.svg'
import dividerIcon from '@assets/icons/icon-divider.svg'
import { isPalletContainerName } from '@/entities/container'
import type { Zone } from '@/entities/zone'
import type { Box, Shelf } from '@/entities/container'
import {
  useCellRepo,
  useContainerRepo,
} from '@/shared/hooks/useRepositories'
import { cn } from '@/shared/lib/cn'

export type WarehouseDetailRenameMode = 'shelf' | 'pallet' | 'cell'

interface WarehouseDetailRenameSheetProps {
  open: boolean
  mode: WarehouseDetailRenameMode
  isBoxes: boolean
  zones: Zone[]
  containersByZone: Record<string, (Shelf | Box)[]>
  onClose: () => void
}

interface RenameItem {
  id: string
  label: string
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
      className="flex h-[42px] w-full items-center gap-4 rounded-[30px] border border-[#e7e7e7] bg-white px-[22px] text-left text-sm font-medium text-accent-dark active:opacity-70 transition-opacity"
    >
      <img src={icon} alt="" className="size-[14px] shrink-0" aria-hidden />
      <span className="min-w-0 truncate">{label}</span>
    </button>
  )
}

function MenuGroup({ children }: { children: ReactNode }) {
  return (
    <div className="overflow-hidden rounded-[30px] border border-[#e7e7e7] bg-white">
      {children}
    </div>
  )
}

function modeTitle(mode: WarehouseDetailRenameMode, isBoxes: boolean) {
  if (mode === 'pallet') return 'Переименовать паллету'
  if (mode === 'cell') return 'Переименовать ячейку'
  return isBoxes ? 'Переименовать коробку' : 'Переименовать стеллаж'
}

export function WarehouseDetailRenameSheet({
  open,
  mode,
  isBoxes,
  zones,
  containersByZone,
  onClose,
}: WarehouseDetailRenameSheetProps) {
  const containerRepo = useContainerRepo()
  const cellRepo = useCellRepo()

  const [activeId, setActiveId] = useState<string | null>(null)
  const [nextName, setNextName] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [cellItems, setCellItems] = useState<RenameItem[]>([])

  const containerItems = useMemo(() => {
    if (mode === 'cell') return []

    return zones.flatMap((zone) =>
      (containersByZone[zone.id] ?? [])
        .filter((container) => {
          const isPallet = isPalletContainerName(container.name)
          return mode === 'pallet' ? isPallet : !isPallet
        })
        .map((container) => ({
          id: container.id,
          label: container.name,
        })),
    )
  }, [mode, zones, containersByZone])

  const items = mode === 'cell' ? cellItems : containerItems

  useEffect(() => {
    if (!open) {
      setActiveId(null)
      setNextName('')
      setLoading(false)
      setError('')
      setCellItems([])
      return
    }
  }, [open])

  useEffect(() => {
    if (!open || mode !== 'cell') {
      setCellItems([])
      return
    }

    let cancelled = false

    const shelfContainers = zones.flatMap((zone) =>
      (containersByZone[zone.id] ?? [])
        .filter((container) => !isPalletContainerName(container.name))
        .map((container) => container.id),
    )

    void Promise.all(
      shelfContainers.map(async (shelfId) => {
        const cells = await cellRepo.getByShelf(shelfId)
        return cells.map((cell) => ({
          id: cell.id,
          label: cell.name,
        }))
      }),
    ).then((groups) => {
      if (!cancelled) setCellItems(groups.flat())
    })

    return () => {
      cancelled = true
    }
  }, [open, mode, zones, containersByZone, cellRepo])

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

  const startEdit = (item: RenameItem) => {
    setActiveId(item.id)
    setNextName(item.label)
    setError('')
  }

  const handleSave = async () => {
    if (!activeId) return

    const trimmed = nextName.trim()
    if (!trimmed) {
      setError('Введите название')
      return
    }

    setLoading(true)
    setError('')

    try {
      if (mode === 'cell') {
        await cellRepo.update(activeId, { name: trimmed })
      } else if (isBoxes) {
        await containerRepo.updateBox(activeId, { name: trimmed })
      } else {
        await containerRepo.updateShelf(activeId, { name: trimmed })
      }

      setActiveId(null)
      setNextName('')
      setLoading(false)
    } catch {
      setError('Не удалось сохранить')
      setLoading(false)
    }
  }

  if (!open) return null

  const title = modeTitle(mode, isBoxes)
  const activeItem = items.find((item) => item.id === activeId)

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

        <div className="flex max-h-[min(450px,calc(100dvh-4rem))] flex-col gap-[22px] overflow-y-auto overscroll-contain px-page pb-6">
          <MenuPill icon={closeIcon} label="Закрыть" onClick={onClose} />

          {activeItem ? (
            <MenuGroup>
              <div className="p-[22px]">
                <div className="mb-4 flex items-center gap-3">
                  <img src={editIcon} alt="" className="size-[14px] shrink-0" aria-hidden />
                  <p className="text-sm font-medium text-accent-dark">{title}</p>
                </div>
                <input
                  type="text"
                  placeholder="Например, Хранилище"
                  value={nextName}
                  onChange={(event) => {
                    setNextName(event.target.value)
                    if (error) setError('')
                  }}
                  autoFocus
                  className={cn(
                    'mb-3 h-[62px] w-full rounded-[30px] border border-[#dadada] bg-white px-8 text-[20px] font-medium text-accent-dark placeholder:text-[rgba(44,44,44,0.5)] outline-none',
                    error && 'border-danger text-danger placeholder:text-danger/50',
                  )}
                />
                {error && <p className="mb-3 text-sm text-danger">{error}</p>}
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => void handleSave()}
                    disabled={loading}
                    className="flex h-[42px] flex-1 items-center justify-center rounded-[20px] bg-accent-dark text-sm font-medium text-white disabled:opacity-50"
                  >
                    {loading ? 'Сохранение…' : 'Сохранить'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveId(null)
                      setNextName('')
                      setError('')
                    }}
                    disabled={loading}
                    className="h-[42px] rounded-[20px] bg-surface-muted px-4 text-sm font-medium text-accent-dark disabled:opacity-50"
                  >
                    Отмена
                  </button>
                </div>
              </div>
            </MenuGroup>
          ) : (
            <MenuGroup>
              {items.length > 0 ? (
                items.map((item, index) => (
                  <div key={item.id}>
                    {index > 0 && (
                      <div className="px-[22px]">
                        <img src={dividerIcon} alt="" className="h-px w-full" aria-hidden />
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={() => startEdit(item)}
                      className="flex h-[42px] w-full items-center gap-3 px-[22px] text-left active:bg-surface-muted/50 transition-colors"
                    >
                      <img src={editIcon} alt="" className="size-[14px] shrink-0" aria-hidden />
                      <span className="min-w-0 truncate text-sm font-medium text-accent-dark">
                        Переименовать {item.label}
                      </span>
                    </button>
                  </div>
                ))
              ) : (
                <p className="px-[22px] py-4 text-sm text-[#8c8c8c]">Нет элементов для переименования</p>
              )}
            </MenuGroup>
          )}
        </div>
      </div>
    </div>,
    document.body,
  )
}
