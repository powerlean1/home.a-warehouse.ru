import { useEffect, useMemo, useState } from 'react'
import { Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useWarehouseDetail } from '@/features/warehouse-detail'
import { resolveCellNames } from '@/entities/cell'
import {
  isPalletContainerName,
  resolveBoxNames,
  resolvePalletNames,
  resolveShelfNames,
} from '@/entities/container'
import {
  useCellRepo,
  useContainerRepo,
  useZoneRepo,
} from '@/shared/hooks/useRepositories'
import { MobileLayout } from '@/shared/ui/MobileLayout'
import { PageTransition } from '@/shared/ui/PageTransition'
import { StepperInput } from '@/shared/ui/StepperInput'
import { cn } from '@/shared/lib/cn'
import arrowLeftIcon from '@assets/icons/icon-arrow-left.svg'
import { AddItemFormSelect } from '@/shared/ui/ItemFormField'

export type WarehouseAddKind = 'zone' | 'shelf' | 'pallet' | 'cell'

export function WarehouseAddMasterPage() {
  const { id, kind } = useParams<{ id: string; kind: string }>()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const zoneRepo = useZoneRepo()
  const containerRepo = useContainerRepo()
  const cellRepo = useCellRepo()

  const { zones, containersByZone, loading, isBoxes } = useWarehouseDetail(id)
  const addKind = kind as WarehouseAddKind | undefined

  const [zoneName, setZoneName] = useState('')
  const [shelfName, setShelfName] = useState('')
  const [shelfCount, setShelfCount] = useState(1)
  const [shelfZoneId, setShelfZoneId] = useState('')
  const [cellName, setCellName] = useState('')
  const [cellCount, setCellCount] = useState(1)
  const [cellShelfId, setCellShelfId] = useState('')
  const [palletName, setPalletName] = useState('')
  const [palletCount, setPalletCount] = useState(1)
  const [palletZoneId, setPalletZoneId] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const zoneOptions = useMemo(
    () => zones.map((zone) => ({ value: zone.id, label: zone.name })),
    [zones],
  )

  const cellShelfOptions = useMemo(
    () =>
      zones.flatMap((zone) =>
        (containersByZone[zone.id] ?? [])
          .filter((container) => !isPalletContainerName(container.name))
          .map((container) => ({
            value: container.id,
            label: `${zone.name}, ${container.name}`,
          })),
      ),
    [zones, containersByZone],
  )

  useEffect(() => {
    if (!addKind || loading) return

    if (addKind === 'shelf' && zoneOptions[0] && !shelfZoneId) {
      setShelfZoneId(zoneOptions[0].value)
    }

    if (addKind === 'cell') {
      const shelfIdFromUrl = searchParams.get('shelfId')
      if (
        shelfIdFromUrl &&
        cellShelfOptions.some((option) => option.value === shelfIdFromUrl)
      ) {
        setCellShelfId(shelfIdFromUrl)
      } else if (cellShelfOptions[0] && !cellShelfId) {
        setCellShelfId(cellShelfOptions[0].value)
      }
    }

    if (addKind === 'pallet' && zoneOptions[0] && !palletZoneId) {
      setPalletZoneId(zoneOptions[0].value)
    }
  }, [
    addKind,
    loading,
    zoneOptions,
    shelfZoneId,
    cellShelfOptions,
    cellShelfId,
    palletZoneId,
    searchParams,
  ])

  if (!id || !addKind) return null

  if (!['zone', 'shelf', 'pallet', 'cell'].includes(addKind)) {
    return <Navigate to={`/warehouses/${id}`} replace />
  }

  if (addKind === 'pallet' && isBoxes) {
    return <Navigate to={`/warehouses/${id}`} replace />
  }

  const handleBack = () => {
    navigate(`/warehouses/${id}`)
  }

  const handleSaveZone = async () => {
    const trimmed = zoneName.trim()
    if (!trimmed) {
      setError('Введите название зоны')
      return
    }

    setSaving(true)
    setError('')
    try {
      await zoneRepo.create({ warehouseId: id, name: trimmed })
      handleBack()
    } catch {
      setError('Не удалось добавить зону')
      setSaving(false)
    }
  }

  const handleSaveShelf = async () => {
    if (!shelfZoneId) {
      setError('Выберите зону')
      return
    }

    const trimmed = shelfName.trim()
    if (!trimmed) {
      setError(isBoxes ? 'Введите название коробки' : 'Введите название стеллажа')
      return
    }

    setSaving(true)
    setError('')

    try {
      const existingContainers = (containersByZone[shelfZoneId] ?? [])
        .filter((container) => !isPalletContainerName(container.name))
        .map((container) => container.name)

      const resolved = isBoxes
        ? resolveBoxNames(trimmed, shelfCount, existingContainers)
        : resolveShelfNames(trimmed, shelfCount, existingContainers)

      if (!resolved.ok) {
        setError(resolved.error)
        setSaving(false)
        return
      }

      await Promise.all(
        resolved.names.map((name) =>
          isBoxes
            ? containerRepo.createBox({ zoneId: shelfZoneId, name })
            : containerRepo.createShelf({ zoneId: shelfZoneId, name }),
        ),
      )
      handleBack()
    } catch {
      setError(isBoxes ? 'Не удалось добавить коробку' : 'Не удалось добавить стеллаж')
      setSaving(false)
    }
  }

  const handleSaveCell = async () => {
    if (!cellShelfId) {
      setError('Выберите зону и стеллаж')
      return
    }

    const trimmed = cellName.trim()
    if (!trimmed) {
      setError('Введите название ячейки')
      return
    }

    setSaving(true)
    setError('')

    try {
      const existingCells = await cellRepo.getByShelf(cellShelfId)
      const resolved = resolveCellNames(
        trimmed,
        cellCount,
        existingCells.map((cell) => cell.name),
      )

      if (!resolved.ok) {
        setError(resolved.error)
        setSaving(false)
        return
      }

      await Promise.all(
        resolved.names.map((name) => cellRepo.create({ shelfId: cellShelfId, name })),
      )
      handleBack()
    } catch {
      setError('Не удалось добавить ячейку')
      setSaving(false)
    }
  }

  const handleSavePallet = async () => {
    if (!palletZoneId) {
      setError('Выберите зону')
      return
    }

    const trimmed = palletName.trim()
    if (!trimmed) {
      setError('Введите название паллеты')
      return
    }

    setSaving(true)
    setError('')

    try {
      const existingPallets = (containersByZone[palletZoneId] ?? [])
        .filter((container) => isPalletContainerName(container.name))
        .map((container) => container.name)

      const resolved = resolvePalletNames(trimmed, palletCount, existingPallets)

      if (!resolved.ok) {
        setError(resolved.error)
        setSaving(false)
        return
      }

      await Promise.all(
        resolved.names.map((name) => containerRepo.createShelf({ zoneId: palletZoneId, name })),
      )
      handleBack()
    } catch {
      setError('Не удалось добавить паллету')
      setSaving(false)
    }
  }

  const fixedContinueWrapClass =
    'fixed bottom-6 left-0 right-0 z-20 mx-auto w-full max-w-md px-page pb-safe'
  const fixedContinueButtonClass =
    'flex h-[62px] w-full items-center justify-center rounded-[25px] bg-accent-dark text-page-heading font-medium text-white shadow-[0_0_2px_rgba(0,0,0,0.1)] transition-transform active:scale-[0.98]'

  if (addKind === 'zone') {
    return (
      <MobileLayout>
        <PageTransition>
          <main className="flex min-h-dvh flex-1 flex-col px-page pb-page-form pt-8" data-node-id="148:396">
            <div className="flex flex-col gap-6">
              <button
                type="button"
                onClick={handleBack}
                aria-label="Вернуться назад"
                className="flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-[30px] border border-border-soft bg-surface-muted shadow-[0_0_2px_rgba(0,0,0,0.05)]"
                data-node-id="148:468"
              >
                <img src={arrowLeftIcon} alt="" className="h-4 w-4" aria-hidden />
              </button>

              <h1 className="px-1 text-page-title font-semibold text-accent-dark" data-node-id="148:473">
                Добавление зоны
              </h1>
            </div>

            <section className="mt-10">
              <h2 className="mb-3 px-2 text-page-heading font-medium text-accent-dark">
                Название зоны
              </h2>
              <div className="relative flex h-[62px] w-full items-center rounded-[30px] border border-[#dadada] bg-surface px-8 shadow-[0_0_2px_rgba(0,0,0,0.05)]">
                <input
                  type="text"
                  placeholder="Например, Электроника"
                  value={zoneName}
                  onChange={(event) => setZoneName(event.target.value)}
                  className={cn(
                    'min-w-0 flex-1 bg-transparent text-[20px] font-medium text-accent-dark placeholder:text-[rgba(44,44,44,0.5)] outline-none',
                    error && 'text-danger placeholder:text-danger/50',
                  )}
                />
              </div>
              {error && <p className="mt-2 px-2 text-sm text-danger">{error}</p>}
            </section>
          </main>

          <div className={fixedContinueWrapClass} data-node-id="177:1113">
            <button
              type="button"
              onClick={() => void handleSaveZone()}
              disabled={saving}
              className={cn(fixedContinueButtonClass, 'disabled:opacity-50')}
              data-node-id="177:1114"
            >
              {saving ? 'Сохранение…' : 'Продолжить'}
            </button>
          </div>
        </PageTransition>
      </MobileLayout>
    )
  }

  if (addKind === 'shelf') {
    const title = isBoxes ? 'Добавление коробки' : 'Добавление стеллажа'
    const nameLabel = isBoxes ? 'Название коробки' : 'Название стеллажа'
    const countLabel = isBoxes ? 'Количество коробок' : 'Количество стеллажей'

    return (
      <MobileLayout>
        <PageTransition>
          <main className="flex min-h-dvh flex-1 flex-col px-page pb-page-form pt-8" data-node-id="148:396">
            <div className="flex flex-col gap-6">
              <button
                type="button"
                onClick={handleBack}
                aria-label="Вернуться назад"
                className="flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-[30px] border border-border-soft bg-surface-muted shadow-[0_0_2px_rgba(0,0,0,0.05)]"
              >
                <img src={arrowLeftIcon} alt="" className="h-4 w-4" aria-hidden />
              </button>

              <h1 className="px-1 text-page-title font-semibold text-accent-dark">{title}</h1>
            </div>

            <div className="mt-10 flex flex-col gap-8">
              <section>
                <h2 className="mb-3 px-2 text-page-heading font-medium text-accent-dark">{nameLabel}</h2>
                <div className="relative flex h-[62px] w-full items-center rounded-[30px] border border-[#dadada] bg-surface px-8 shadow-[0_0_2px_rgba(0,0,0,0.05)]">
                  <input
                    type="text"
                    placeholder="Например, С-1"
                    value={shelfName}
                    onChange={(event) => setShelfName(event.target.value)}
                    className={cn(
                      'min-w-0 flex-1 bg-transparent text-[20px] font-medium text-accent-dark placeholder:text-[rgba(44,44,44,0.5)] outline-none',
                      error && !shelfName.trim() && 'text-danger placeholder:text-danger/50',
                    )}
                  />
                </div>
              </section>

              <section>
                <h2 className="mb-3 px-2 text-page-heading font-medium text-accent-dark">{countLabel}</h2>
                <StepperInput value={shelfCount} onChange={setShelfCount} min={1} />
              </section>

              <section>
                <h2 className="mb-3 px-2 text-page-heading font-medium text-accent-dark">
                  Куда разместить
                </h2>
                <AddItemFormSelect
                  variant="create"
                  value={shelfZoneId}
                  onChange={setShelfZoneId}
                  options={zoneOptions}
                  placeholder="Нет зон"
                />
              </section>

              {error && <p className="px-2 text-sm text-danger">{error}</p>}
            </div>
          </main>

          <div className={fixedContinueWrapClass}>
            <button
              type="button"
              onClick={() => void handleSaveShelf()}
              disabled={saving || zoneOptions.length === 0}
              className={cn(fixedContinueButtonClass, 'disabled:opacity-50')}
            >
              {saving ? 'Сохранение…' : 'Продолжить'}
            </button>
          </div>
        </PageTransition>
      </MobileLayout>
    )
  }

  if (addKind === 'cell') {
    return (
      <MobileLayout>
        <PageTransition>
          <main className="flex min-h-dvh flex-1 flex-col px-page pb-page-form pt-8" data-node-id="148:396">
            <div className="flex flex-col gap-6">
              <button
                type="button"
                onClick={handleBack}
                aria-label="Вернуться назад"
                className="flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-[30px] border border-border-soft bg-surface-muted shadow-[0_0_2px_rgba(0,0,0,0.05)]"
              >
                <img src={arrowLeftIcon} alt="" className="h-4 w-4" aria-hidden />
              </button>

              <h1 className="px-1 text-page-title font-semibold text-accent-dark">
                Добавление ячейки
              </h1>
            </div>

            <div className="mt-10 flex flex-col gap-8">
              <section>
                <h2 className="mb-3 px-2 text-page-heading font-medium text-accent-dark">
                  Название ячейки
                </h2>
                <div className="relative flex h-[62px] w-full items-center rounded-[30px] border border-[#dadada] bg-surface px-8 shadow-[0_0_2px_rgba(0,0,0,0.05)]">
                  <input
                    type="text"
                    placeholder="Например, А-1"
                    value={cellName}
                    onChange={(event) => setCellName(event.target.value)}
                    className={cn(
                      'min-w-0 flex-1 bg-transparent text-[20px] font-medium text-accent-dark placeholder:text-[rgba(44,44,44,0.5)] outline-none',
                      error && !cellName.trim() && 'text-danger placeholder:text-danger/50',
                    )}
                  />
                </div>
              </section>

              <section>
                <h2 className="mb-3 px-2 text-page-heading font-medium text-accent-dark">
                  Количество ячеек
                </h2>
                <StepperInput value={cellCount} onChange={setCellCount} min={1} />
              </section>

              <section>
                <h2 className="mb-3 px-2 text-page-heading font-medium text-accent-dark">
                  Куда разместить
                </h2>
                <AddItemFormSelect
                  variant="create"
                  value={cellShelfId}
                  onChange={setCellShelfId}
                  options={cellShelfOptions}
                  placeholder="Нет стеллажей"
                />
              </section>

              {error && <p className="px-2 text-sm text-danger">{error}</p>}
            </div>
          </main>

          <div className={fixedContinueWrapClass}>
            <button
              type="button"
              onClick={() => void handleSaveCell()}
              disabled={saving || cellShelfOptions.length === 0}
              className={cn(fixedContinueButtonClass, 'disabled:opacity-50')}
            >
              {saving ? 'Сохранение…' : 'Продолжить'}
            </button>
          </div>
        </PageTransition>
      </MobileLayout>
    )
  }

  if (addKind === 'pallet') {
    return (
      <MobileLayout>
        <PageTransition>
          <main className="flex min-h-dvh flex-1 flex-col px-page pb-page-form pt-8" data-node-id="148:396">
            <div className="flex flex-col gap-6">
              <button
                type="button"
                onClick={handleBack}
                aria-label="Вернуться назад"
                className="flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-[30px] border border-border-soft bg-surface-muted shadow-[0_0_2px_rgba(0,0,0,0.05)]"
              >
                <img src={arrowLeftIcon} alt="" className="h-4 w-4" aria-hidden />
              </button>

              <h1 className="px-1 text-page-title font-semibold text-accent-dark">
                Добавление паллеты
              </h1>
            </div>

            <div className="mt-10 flex flex-col gap-8">
              <section>
                <h2 className="mb-3 px-2 text-page-heading font-medium text-accent-dark">
                  Название паллеты
                </h2>
                <div className="relative flex h-[62px] w-full items-center rounded-[30px] border border-[#dadada] bg-surface px-8 shadow-[0_0_2px_rgba(0,0,0,0.05)]">
                  <input
                    type="text"
                    placeholder="Например, П-1"
                    value={palletName}
                    onChange={(event) => setPalletName(event.target.value)}
                    className={cn(
                      'min-w-0 flex-1 bg-transparent text-[20px] font-medium text-accent-dark placeholder:text-[rgba(44,44,44,0.5)] outline-none',
                      error && !palletName.trim() && 'text-danger placeholder:text-danger/50',
                    )}
                  />
                </div>
              </section>

              <section>
                <h2 className="mb-3 px-2 text-page-heading font-medium text-accent-dark">
                  Количество паллет
                </h2>
                <StepperInput value={palletCount} onChange={setPalletCount} min={1} />
              </section>

              <section>
                <h2 className="mb-3 px-2 text-page-heading font-medium text-accent-dark">
                  Куда разместить
                </h2>
                <AddItemFormSelect
                  variant="create"
                  value={palletZoneId}
                  onChange={setPalletZoneId}
                  options={zoneOptions}
                  placeholder="Нет зон"
                />
              </section>

              {error && <p className="px-2 text-sm text-danger">{error}</p>}
            </div>
          </main>

          <div className={fixedContinueWrapClass}>
            <button
              type="button"
              onClick={() => void handleSavePallet()}
              disabled={saving || zoneOptions.length === 0}
              className={cn(fixedContinueButtonClass, 'disabled:opacity-50')}
            >
              {saving ? 'Сохранение…' : 'Продолжить'}
            </button>
          </div>
        </PageTransition>
      </MobileLayout>
    )
  }

  return <Navigate to={`/warehouses/${id}`} replace />
}
