import { useEffect, useMemo, useRef, useState } from 'react'
import { useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import arrowLeftIcon from '@assets/icons/icon-arrow-left.svg'
import { useWarehouseDetail } from '@/features/warehouse-detail'
import { useItemFormFields } from '@/features/item-form'
import { setItemParameters } from '@/entities/item'
import {
  DEFAULT_EXPORT_TEMPLATE_ID,
  freezeStandardTemplate,
  getActiveTemplateId,
  getAddItemParameterLabels,
  isStandardFrozen,
} from '@/features/export-template'
import { isPalletContainerName } from '@/entities/container'
import { defaultItemPhoto } from '@/shared/assets/defaultItemPhoto'
import { saveItemPhoto, deleteItemPhoto } from '@/shared/api/photoService'
import {
  useCellRepo,
  useItemRepo,
} from '@/shared/hooks/useRepositories'
import { useItemPhotoUrl } from '@/shared/hooks/useItemPhotoUrl'
import { MobileLayout } from '@/shared/ui/MobileLayout'
import { PageTransition } from '@/shared/ui/PageTransition'
import { AddItemFieldPill } from '@/shared/ui/AddItemFieldPill'
import { AddItemParameterPill } from '@/shared/ui/AddItemParameterPill'
import { AddItemFormSelect } from '@/shared/ui/ItemFormField'
import { WarehouseDetailActionBar } from '@/widgets/WarehouseDetailActionBar'
import { cn } from '@/shared/lib/cn'

const MIN_PARAMETERS = 1
const MAX_PARAMETERS = 3

type ParameterItem = {
  id: string
  value: string
}

function createParameter(value = ''): ParameterItem {
  return { id: crypto.randomUUID(), value }
}

function parameterLabel(index: number, parameters: ParameterItem[]) {
  if (parameters.length === 1) {
    return 'Необязательно'
  }

  const firstRenamed = Boolean(parameters[0]?.value.trim())

  if (!firstRenamed) {
    return `Параметр ${index + 1}`
  }

  if (index === 0) {
    return 'Необязательно'
  }

  return `Параметр ${index}`
}

export function WarehouseAddItemPage() {
  const { id } = useParams<{ id: string }>()
  const location = useLocation()
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const itemRepo = useItemRepo()
  const cellRepo = useCellRepo()
  const photoInputRef = useRef<HTMLInputElement>(null)

  const defaultContainerId = searchParams.get('containerId') ?? ''
  const defaultCellId = searchParams.get('cellId') ?? ''

  const { zones, containersByZone, loading, isBoxes, itemCountByContainerId } = useWarehouseDetail(id)

  const {
    name,
    setName,
    article,
    setArticle,
    photo,
    setPhoto,
    error,
    setError,
    loading: saving,
    setLoading,
    validateName,
    resetFields,
  } = useItemFormFields()

  const [zoneId, setZoneId] = useState('')
  const [containerId, setContainerId] = useState('')
  const [cellId, setCellId] = useState('')
  const [cells, setCells] = useState<Array<{ id: string; name: string }>>([])
  const [cellsLoaded, setCellsLoaded] = useState(false)
  const [parameters, setParameters] = useState<ParameterItem[]>([createParameter()])
  const [reorderMode, setReorderMode] = useState(false)
  const [removeMode, setRemoveMode] = useState(false)
  const [dragIndex, setDragIndex] = useState<number | null>(null)
  const [overIndex, setOverIndex] = useState<number | null>(null)
  const dragIndexRef = useRef<number | null>(null)
  const overIndexRef = useRef<number | null>(null)
  const [photoError, setPhotoError] = useState<string | null>(null)

  const templateParamLabels = id ? getAddItemParameterLabels(id) : null
  const templateParamLabelsKey = templateParamLabels?.join('\0') ?? ''

  const totalItems = useMemo(
    () => Object.values(itemCountByContainerId).reduce((sum, count) => sum + count, 0),
    [itemCountByContainerId],
  )

  const getParamPillLabel = (index: number, currentParameters: ParameterItem[]) => {
    if (templateParamLabels?.[index]) {
      return templateParamLabels[index]
    }

    return parameterLabel(index, currentParameters)
  }

  const photoUrl = useItemPhotoUrl(photo)
  const isShelves = !isBoxes
  const containerOptions = zoneId ? (containersByZone[zoneId] ?? []) : []
  const shelfContainers = containerOptions.filter((c) => !isPalletContainerName(c.name))

  useEffect(() => {
    if (!templateParamLabels?.length) return

    setParameters(templateParamLabels.map(() => createParameter()))
  }, [id, location.pathname, templateParamLabelsKey, templateParamLabels])

  useEffect(() => {
    if (!zoneId && zones[0]) setZoneId(zones[0].id)
  }, [zoneId, zones])

  useEffect(() => {
    if (!containerId && defaultContainerId) {
      setContainerId(defaultContainerId)
      return
    }

    const options = isShelves ? shelfContainers : containerOptions
    if (!containerId && options[0]) {
      setContainerId(options[0].id)
    }
  }, [containerId, shelfContainers, containerOptions, defaultContainerId, isShelves])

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

      if (defaultCellId && nextCells.some((cell) => cell.id === defaultCellId)) {
        setCellId(defaultCellId)
        return
      }

      setCellId(nextCells[0]?.id ?? '')
    })

    return () => {
      cancelled = true
    }
  }, [isShelves, containerId, cellRepo, defaultCellId])

  const canAddParameter = parameters.length < MAX_PARAMETERS
  const noCellsOnShelf = isShelves && cellsLoaded && cells.length === 0
  const canSubmit = !isShelves || (cells.length > 0 && Boolean(cellId))

  const handleZoneChange = (nextZoneId: string) => {
    setZoneId(nextZoneId)
    setContainerId('')
    setCellId('')
  }

  const handleContainerChange = (nextContainerId: string) => {
    setContainerId(nextContainerId)
    setCellId('')
  }

  const handleBack = () => {
    resetFields()
    navigate(id ? `/warehouses/${id}` : '/')
  }

  const toggleReorderMode = () => {
    setReorderMode((current) => {
      const next = !current
      if (next) setRemoveMode(false)
      return next
    })
  }

  const toggleRemoveMode = () => {
    setRemoveMode((current) => {
      const next = !current
      if (next) setReorderMode(false)
      return next
    })
  }

  const reorderParameters = (fromIndex: number, toIndex: number) => {
    if (fromIndex === toIndex) return

    setParameters((items) => {
      const next = [...items]
      const [moved] = next.splice(fromIndex, 1)
      next.splice(toIndex, 0, moved)
      return next
    })
  }

  const handlePointerDown = (index: number) => {
    if (!reorderMode) return
    dragIndexRef.current = index
    setDragIndex(index)
  }

  const handlePointerEnter = (index: number) => {
    if (!reorderMode || dragIndexRef.current === null) return
    overIndexRef.current = index
    setOverIndex(index)
  }

  const handlePointerUp = () => {
    const fromIndex = dragIndexRef.current
    const toIndex = overIndexRef.current
    if (reorderMode && fromIndex !== null && toIndex !== null) {
      reorderParameters(fromIndex, toIndex)
    }
    dragIndexRef.current = null
    overIndexRef.current = null
    setDragIndex(null)
    setOverIndex(null)
  }

  const handleAddParameter = () => {
    if (parameters.length >= MAX_PARAMETERS) return
    setParameters((items) => [...items, createParameter()])
  }

  const handleRemoveParameter = (parameterId: string) => {
    setParameters((items) => {
      if (items.length <= MIN_PARAMETERS) return items
      return items.filter((item) => item.id !== parameterId)
    })
  }

  const handlePhotoChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    setPhotoError(null)

    try {
      if (photo) {
        await deleteItemPhoto(photo)
      }
      const photoId = await saveItemPhoto(file)
      setPhoto(photoId)
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Не удалось загрузить фото'
      setPhotoError(message)
    } finally {
      event.target.value = ''
    }
  }

  const handleSubmit = async () => {
    if (!id || !validateName()) return

    if (!zoneId) {
      setError('Выберите зону')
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

    if (!containerId) {
      setError(isShelves ? 'Выберите стеллаж' : 'Выберите коробку')
      return
    }

    setLoading(true)
    setError('')

    const parameterValues: [string, string, string] = [
      parameters[0]?.value ?? '',
      parameters[1]?.value ?? '',
      parameters[2]?.value ?? '',
    ]

    try {
      const isFirstItem = totalItems === 0
      const usesStandardTemplate =
        id &&
        getActiveTemplateId(id) === DEFAULT_EXPORT_TEMPLATE_ID &&
        !isStandardFrozen(id)

      if (isFirstItem && usesStandardTemplate) {
        freezeStandardTemplate(
          id,
          parameters.map((_, index) => getParamPillLabel(index, parameters)),
        )
      }

      await itemRepo.create({
        parentId: containerId,
        parentType: isShelves ? 'shelf' : 'box',
        cellId: isShelves ? cellId : undefined,
        name: name.trim(),
        article: article.trim() || undefined,
        quantity: 1,
        photo,
        tags: setItemParameters(parameterValues),
      })

      if (defaultContainerId) {
        navigate(`/warehouses/${id}/containers/${defaultContainerId}`)
        return
      }

      handleBack()
    } catch (err) {
      console.error('Failed to add item:', err)
      setError('Не удалось добавить товар')
      setLoading(false)
    }
  }

  if (!id) return null

  return (
    <MobileLayout>
      <PageTransition>
        <main
          className="flex min-h-dvh flex-1 flex-col px-page pb-page-form pt-8"
          data-node-id="231:103"
        >
          <div className="flex flex-col gap-6">
            <button
              type="button"
              onClick={handleBack}
              aria-label="Вернуться назад"
              className="flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-[30px] border border-border-soft bg-surface-muted shadow-[0_0_2px_rgba(0,0,0,0.05)] active:scale-[0.98] transition-transform"
              data-node-id="231:104"
            >
              <img src={arrowLeftIcon} alt="" className="h-4 w-4" aria-hidden />
            </button>

            <h1
              className="px-1 text-page-heading font-medium leading-normal text-accent-dark"
              data-node-id="231:110"
            >
              Добавление товара
            </h1>
          </div>

          {loading ? (
            <div className="mt-10 space-y-3">
              {[1, 2, 3, 4, 5].map((item) => (
                <div key={item} className="h-[62px] animate-pulse rounded-[30px] bg-surface-muted" />
              ))}
            </div>
          ) : (
            <div className="mt-[37px] flex flex-col gap-3">
              <AddItemFieldPill
                label="Фото"
                value={photo ? 'Фото загружено' : undefined}
                onClick={() => photoInputRef.current?.click()}
                nodeId="231:111"
                preview={
                  <img
                    src={photoUrl ?? defaultItemPhoto}
                    alt=""
                    className="h-[42px] w-[34px] shrink-0 rounded-[10px] object-cover"
                  />
                }
              />

              <AddItemFieldPill
                label="Название"
                value={name}
                onChange={setName}
                editable
                nodeId="231:114"
              />

              <AddItemFieldPill
                label="Артикул (необязательно)"
                value={article}
                onChange={setArticle}
                editable
                nodeId="231:117"
              />

              <section>
                <p className="mb-3 px-1 text-page-heading font-medium leading-normal text-accent-dark">
                  Куда разместить
                </p>
                <div className="flex flex-col gap-3">
                  <AddItemFormSelect
                    variant="create"
                    textAlign="left"
                    value={zoneId}
                    onChange={handleZoneChange}
                    options={zones.map((zone) => ({ value: zone.id, label: zone.name }))}
                    placeholder="Нет зон"
                  />
                  <AddItemFormSelect
                    variant="create"
                    textAlign="left"
                    value={containerId}
                    onChange={handleContainerChange}
                    options={(isShelves ? shelfContainers : containerOptions).map((container) => ({
                      value: container.id,
                      label: container.name,
                    }))}
                    placeholder={isShelves ? 'Нет стеллажей' : 'Нет коробок'}
                  />
                  {isShelves && cellsLoaded && cells.length > 0 && (
                    <AddItemFormSelect
                      variant="create"
                      textAlign="left"
                      value={cellId}
                      onChange={setCellId}
                      options={cells.map((cell) => ({ value: cell.id, label: cell.name }))}
                      placeholder="Выберите ячейку"
                    />
                  )}
                </div>
              </section>

              <section className="mt-[29px]">
                <h2
                  className="px-1 text-page-heading font-medium leading-normal text-accent-dark"
                  data-node-id="231:147"
                >
                  Дополнительные параметры
                </h2>

                <div className="mt-[17px] flex flex-col gap-3">
                  {parameters.map((parameter, index) => (
                    <AddItemParameterPill
                      key={parameter.id}
                      index={index}
                      label={getParamPillLabel(index, parameters)}
                      value={parameter.value}
                      onChange={(value) => {
                        setParameters((items) =>
                          items.map((item) =>
                            item.id === parameter.id ? { ...item, value } : item,
                          ),
                        )
                      }}
                      removeMode={removeMode}
                      reorderMode={reorderMode}
                      canRemove={parameters.length > MIN_PARAMETERS}
                      onRemove={() => handleRemoveParameter(parameter.id)}
                      isDragging={dragIndex === index}
                      isDropTarget={overIndex === index && dragIndex !== null && dragIndex !== index}
                      onPointerDown={handlePointerDown}
                      onPointerEnter={handlePointerEnter}
                      onPointerUp={handlePointerUp}
                      nodeId={index === 0 ? '231:120' : index === 1 ? '231:148' : undefined}
                    />
                  ))}
                </div>
              </section>

              {(error || photoError) && (
                <p className="px-1 text-sm text-danger">{error || photoError}</p>
              )}
            </div>
          )}

          <input
            ref={photoInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={handlePhotoChange}
          />
        </main>

        <WarehouseDetailActionBar
          variant="placement"
          editActive={reorderMode}
          removeActive={removeMode}
          onEdit={toggleReorderMode}
          onRemove={toggleRemoveMode}
          onAdd={canAddParameter ? handleAddParameter : undefined}
        />

        <div className="fixed bottom-6 left-0 right-0 z-20 mx-auto w-full max-w-md px-page pb-safe">
          <button
            type="button"
            onClick={() => void handleSubmit()}
            disabled={
              saving ||
              loading ||
              noCellsOnShelf ||
              (isShelves && !cellsLoaded) ||
              !canSubmit
            }
            className={cn(
              'flex h-[62px] w-full items-center justify-center rounded-[25px] text-page-heading font-medium shadow-[0_0_2px_rgba(0,0,0,0.1)] transition-transform',
              noCellsOnShelf
                ? 'cursor-default border border-border bg-surface-muted text-text-muted'
                : 'bg-accent-dark text-white active:scale-[0.98] disabled:opacity-50',
            )}
            data-node-id="231:151"
          >
            <span data-node-id="231:153">
              {saving ? 'Сохранение…' : noCellsOnShelf ? 'Ячейка не найдена' : 'Продолжить'}
            </span>
          </button>
        </div>
      </PageTransition>
    </MobileLayout>
  )
}
