import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'

import { UNASSIGNED_CELL_ID } from '@/entities/cell'
import { isPalletContainerName } from '@/entities/container'
import type { Item } from '@/entities/item'
import { getItemParameters, setItemParameters } from '@/entities/item'
import { getAddItemParameterLabels } from '@/features/export-template'
import {
  useCellRepo,
  useContainerRepo,
  useItemRepo,
} from '@/shared/hooks/useRepositories'
import { MobileLayout } from '@/shared/ui/MobileLayout'
import { PageTransition } from '@/shared/ui/PageTransition'
import { ItemEditActionBar } from '@/widgets/ItemEditActionBar'
import { ItemSummaryCard } from '@/widgets/ItemSummaryCard'
import { WarehouseDetailHeader } from '@/widgets/WarehouseDetailHeader'

function parseContainerTitle(name: string, typeLabel: string) {
  const trimmed = name.trim()
  const typeLower = typeLabel.toLowerCase()
  if (trimmed.toLowerCase().startsWith(typeLower)) {
    const shortName = trimmed.slice(typeLabel.length).trim()
    return { type: typeLabel, name: shortName || trimmed }
  }
  return { type: typeLabel, name: trimmed }
}

export function ItemEditPage() {
  const { id } = useParams<{ id: string }>()
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const itemRepo = useItemRepo()
  const containerRepo = useContainerRepo()
  const cellRepo = useCellRepo()

  const warehouseId = searchParams.get('warehouseId') ?? ''
  const templateParamLabels = warehouseId ? getAddItemParameterLabels(warehouseId) : null

  const [item, setItem] = useState<Item | null>(null)
  const [locationTitle, setLocationTitle] = useState<{ type: string; name: string; cell?: string } | null>(null)
  const [parameters, setParameters] = useState<[string, string, string]>(['', '', ''])
  const [pageError, setPageError] = useState('')
  const [savingParams, setSavingParams] = useState(false)
  const [deleting, setDeleting] = useState(false)

  const loadItem = useCallback(async () => {
    if (!id) return

    const loaded = await itemRepo.getById(id)
    if (!loaded) return

    setItem(loaded)
    setParameters(getItemParameters(loaded.tags))

    const container =
      loaded.parentType === 'shelf'
        ? await containerRepo.getShelfById(loaded.parentId)
        : await containerRepo.getBoxById(loaded.parentId)

    if (!container) {
      setLocationTitle(null)
      return
    }

    const containerTypeLabel =
      loaded.parentType === 'shelf'
        ? isPalletContainerName(container.name)
          ? 'Паллета'
          : 'Стеллаж'
        : 'Коробка'

    const titleParts = parseContainerTitle(container.name, containerTypeLabel)

    let cellName: string | undefined
    if (loaded.cellId && loaded.cellId !== UNASSIGNED_CELL_ID) {
      const cell = await cellRepo.getById(loaded.cellId)
      cellName = cell?.name
    }

    setLocationTitle({ ...titleParts, cell: cellName })
  }, [id, itemRepo, containerRepo, cellRepo])

  useEffect(() => {
    void loadItem()
  }, [loadItem])

  const goBackToContainer = useCallback(() => {
    if (warehouseId && item?.parentId) {
      navigate(`/warehouses/${warehouseId}/containers/${item.parentId}`, { replace: true })
      return
    }
    navigate(-1)
  }, [warehouseId, item?.parentId, navigate])

  const saveParameters = async (next: [string, string, string]) => {
    if (!id) return

    setSavingParams(true)
    setPageError('')

    try {
      const updated = await itemRepo.update({
        id,
        tags: setItemParameters(next, item?.tags),
      })
      setItem(updated)
      setParameters(getItemParameters(updated.tags))
    } catch (err) {
      console.error('Failed to save item parameters:', err)
      setPageError('Не удалось сохранить параметры')
    } finally {
      setSavingParams(false)
    }
  }

  const handleParameterChange = (index: number, value: string) => {
    setParameters((current) => {
      const next = [...current] as [string, string, string]
      next[index] = value
      return next
    })
  }

  const handleParameterBlur = () => {
    if (!item) return
    const current = getItemParameters(item.tags)
    if (
      parameters[0] === current[0] &&
      parameters[1] === current[1] &&
      parameters[2] === current[2]
    ) {
      return
    }
    void saveParameters(parameters)
  }

  const handleDelete = async () => {
    if (!id || deleting) return
    if (!window.confirm('Удалить этот товар?')) return

    setDeleting(true)
    setPageError('')

    try {
      await itemRepo.delete(id)
      goBackToContainer()
    } catch (err) {
      console.error('Failed to delete item:', err)
      setPageError('Не удалось удалить товар')
      setDeleting(false)
    }
  }

  const parameterFields = useMemo(() => {
    if (templateParamLabels?.length) {
      return templateParamLabels.map((label, index) => ({
        label,
        placeholder: label,
        index,
      }))
    }

    return parameters
      .map((value, index) => ({
        label: `Параметр ${index + 1}`,
        placeholder: `Данные параметра ${index + 1}`,
        index,
        value,
      }))
      .filter((field) => parameters[field.index].trim() !== '')
  }, [templateParamLabels, parameters])

  if (!id) return null

  return (
    <MobileLayout>
      <PageTransition>
        <main className="flex flex-1 flex-col gap-[37px] px-page pt-8 pb-36" data-node-id="148:882">
          <WarehouseDetailHeader onBack={goBackToContainer} />

          {!locationTitle && (
            <div className="h-[22px] w-64 animate-pulse rounded bg-surface-muted px-1" />
          )}

          {locationTitle && (
            <h1
              className="px-1 text-page-heading font-medium leading-normal text-accent-dark animate-fade-in"
              data-node-id="148:884"
            >
              {locationTitle.type}{' '}
              <span className="font-semibold">{locationTitle.name}</span>
              {locationTitle.cell && <> / Ячейка {locationTitle.cell}</>}
            </h1>
          )}

          {!item && (
            <div className="h-[96px] animate-pulse rounded-[25px] bg-surface-muted" />
          )}

          {item && (
            <ItemSummaryCard
              name={item.name}
              article={item.article}
              photo={item.photo}
            />
          )}

          {parameterFields.length > 0 && (
            <div className="flex flex-col gap-8">
              {parameterFields.map(({ label, placeholder, index }) => (
                <div key={index} className="flex flex-col gap-[17px]">
                  <p
                    className="px-1 text-page-heading font-medium leading-normal text-accent-dark"
                    data-node-id={index === 0 ? '148:975' : index === 1 ? '148:980' : '190:515'}
                  >
                    {label}
                  </p>
                  <input
                    type="text"
                    value={parameters[index]}
                    onChange={(event) => handleParameterChange(index, event.target.value)}
                    onBlur={handleParameterBlur}
                    placeholder={placeholder}
                    disabled={!item || savingParams}
                    className="h-[62px] w-full rounded-[30px] border border-[#dadada] bg-white px-8 text-[20px] font-medium text-accent-dark shadow-[0_0_2px_rgba(0,0,0,0.05)] placeholder:text-[rgba(44,44,44,0.5)] focus:outline-none focus:ring-2 focus:ring-primary/50 disabled:opacity-60"
                    data-node-id={index === 0 ? '148:977' : index === 1 ? '148:982' : '190:517'}
                  />
                </div>
              ))}
            </div>
          )}

          {(pageError || savingParams) && (
            <p className="px-1 text-sm text-danger">
              {savingParams ? 'Сохранение…' : pageError}
            </p>
          )}
        </main>

        <ItemEditActionBar
          onDelete={handleDelete}
          deleteDisabled={deleting || !item}
        />
      </PageTransition>
    </MobileLayout>
  )
}
