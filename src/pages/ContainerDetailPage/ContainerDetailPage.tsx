import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'

import { getUnassignedCellLabel, UNASSIGNED_CELL_ID } from '@/entities/cell'
import type { Item } from '@/entities/item'
import { isPalletContainerName } from '@/entities/container'
import { useContainerDetail } from '@/features/container-detail'
import { BackupImportModal } from '@/features/warehouse-export'
import { buildCellQrPath, buildCreatedContainerInfo } from '@/features/warehouse-qr/lib/containerQrUrl'
import {
  downloadCellQrPdf,
  downloadContainerQrPdf,
} from '@/features/warehouse-qr/lib/downloadContainerQrPdf'
import { useWarehouseDetail } from '@/features/warehouse-detail'
import { QrScanOverlay, useQrScanNavigation } from '@/features/qr-scan'
import { EMPTY_CELL_IDS, useAppStore } from '@/shared/stores/appStore'
import { MobileLayout } from '@/shared/ui/MobileLayout'
import { PageTransition } from '@/shared/ui/PageTransition'
import { EmptyState } from '@/shared/ui/EmptyState'
import { ContainerCellCard } from '@/widgets/ContainerCellCard'
import { WarehouseDetailHeader } from '@/widgets/WarehouseDetailHeader'
import { WarehouseDetailActionBar } from '@/widgets/WarehouseDetailActionBar'
import { WarehouseDetailMenuSheet } from '@/widgets/WarehouseDetailMenuSheet'
import { WarehouseCreatePlacementEditSheet } from '@/widgets/WarehouseCreatePlacementEditSheet'
import {
  WarehouseDetailRenameSheet,
  type WarehouseDetailRenameMode,
} from '@/widgets/WarehouseDetailRenameSheet'
import {
  WarehouseDeletePickerSheet,
  type WarehouseDeletePickerMode,
} from '@/widgets/WarehouseDeletePickerSheet'
import { WarehouseNameRenameSheet } from '@/widgets/WarehouseNameRenameSheet'
import {
  useCellRepo,
  useContainerRepo,
  useWarehouseRepo,
} from '@/shared/hooks/useRepositories'

export function ContainerDetailPage() {
  const { id: warehouseId, containerId } = useParams<{ id: string; containerId: string }>()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()

  const warehouseRepo = useWarehouseRepo()
  const containerRepo = useContainerRepo()
  const cellRepo = useCellRepo()

  const {
    zoneName,
    containerName,
    unassignedLabel,
    parentType,
    cells,
    items,
    loading,
  } = useContainerDetail(warehouseId, containerId)

  const {
    warehouse,
    zones,
    containersByZone,
    isBoxes,
  } = useWarehouseDetail(warehouseId)

  const expandedCellIdList = useAppStore(
    (s) => s.expandedCellIdsByContainerId[containerId ?? ''] ?? EMPTY_CELL_IDS,
  )
  const toggleExpandedCell = useAppStore((s) => s.toggleExpandedCell)
  const expandCell = useAppStore((s) => s.expandCell)
  const activeWarehouseId = useAppStore((s) => s.activeWarehouseId)
  const setActiveWarehouseId = useAppStore((s) => s.setActiveWarehouseId)
  const expandedCellIds = useMemo(() => new Set(expandedCellIdList), [expandedCellIdList])

  const [menuOpen, setMenuOpen] = useState(false)
  const [addEditOpen, setAddEditOpen] = useState(false)
  const [renameEditOpen, setRenameEditOpen] = useState(false)
  const [detailRenameOpen, setDetailRenameOpen] = useState(false)
  const [detailRenameMode, setDetailRenameMode] = useState<WarehouseDetailRenameMode>('shelf')
  const [renameSheetOpen, setRenameSheetOpen] = useState(false)
  const [renameFromPicker, setRenameFromPicker] = useState(false)
  const [importModalOpen, setImportModalOpen] = useState(false)
  const [deletePickerOpen, setDeletePickerOpen] = useState(false)
  const [deletePickerMode, setDeletePickerMode] = useState<WarehouseDeletePickerMode>('shelf')

  const { qrScanOpen, openQrScan, closeQrScan, handleQrContinue } = useQrScanNavigation()

  const isShelf = parentType === 'shelf'
  const isPallet = isPalletContainerName(containerName)
  const containerTypeLabel = isShelf ? (isPallet ? 'Паллета' : 'Стеллаж') : 'Коробка'

  const containerTitleParts = useMemo(() => {
    const trimmed = containerName.trim()
    const typeLower = containerTypeLabel.toLowerCase()
    if (trimmed.toLowerCase().startsWith(typeLower)) {
      const name = trimmed.slice(containerTypeLabel.length).trim()
      return { type: containerTypeLabel, name: name || trimmed }
    }
    return { type: containerTypeLabel, name: trimmed }
  }, [containerName, containerTypeLabel])

  const qrContainer = useMemo(() => {
    if (!warehouseId || !containerId || !zoneName) return null
    return buildCreatedContainerInfo(warehouseId, { id: containerId, name: containerName }, zoneName)
  }, [warehouseId, containerId, zoneName, containerName])

  const goToWarehouse = () => {
    if (warehouseId) {
      navigate(`/warehouses/${warehouseId}`)
    }
  }

  useEffect(() => {
    if (!containerId || loading) return

    const cellId = searchParams.get('cellId')
    if (cellId) {
      expandCell(containerId, cellId)
    }

    const itemId = searchParams.get('itemId')
    if (itemId && warehouseId) {
      navigate(`/items/${itemId}/edit?warehouseId=${warehouseId}`, { replace: true })
    }
  }, [containerId, warehouseId, loading, searchParams, expandCell, navigate])

  const itemsByCell = useMemo(() => {
    const map = new Map<string, Item[]>()

    for (const cell of cells) {
      map.set(cell.id, [])
    }

    for (const item of items) {
      const key = item.cellId ?? UNASSIGNED_CELL_ID
      const list = map.get(key) ?? []
      list.push(item)
      map.set(key, list)
    }

    return map
  }, [cells, items])

  const unassignedCellLabel = getUnassignedCellLabel({ unassignedLabel })

  const handleToggleCell = (cellId: string) => {
    if (!containerId) return
    toggleExpandedCell(containerId, cellId)
  }

  const handleEditItem = (itemId: string) => {
    navigate(`/items/${itemId}/edit?warehouseId=${warehouseId}`)
  }

  const mapItemRow = (item: Item) => ({
    id: item.id,
    name: item.name,
    subtitle: item.article ?? item.notes,
    photo: item.photo,
    quantity: item.quantity,
  })

  const hasContent = cells.length > 0 || items.length > 0

  const openAddEditSheet = () => {
    setRenameEditOpen(false)
    setDetailRenameOpen(false)
    setAddEditOpen(true)
  }

  const openRenameEditSheet = () => {
    setAddEditOpen(false)
    setDetailRenameOpen(false)
    setRenameEditOpen(true)
  }

  const navigateToAdd = (kind: 'zone' | 'shelf' | 'pallet' | 'cell') => {
    setAddEditOpen(false)
    const params = new URLSearchParams()
    if (kind === 'cell' && containerId) {
      params.set('shelfId', containerId)
    }
    const query = params.toString()
    navigate(`/warehouses/${warehouseId}/add/${kind}${query ? `?${query}` : ''}`)
  }

  const handleAddZone = () => navigateToAdd('zone')
  const handleAddContainer = () => navigateToAdd('shelf')
  const handleAddPallet = () => navigateToAdd('pallet')
  const handleAddCell = () => navigateToAdd('cell')
  const handleAddItem = () => {
    setAddEditOpen(false)
    const params = new URLSearchParams()
    if (containerId) {
      params.set('containerId', containerId)
    }
    const query = params.toString()
    navigate(`/warehouses/${warehouseId}/add-item${query ? `?${query}` : ''}`)
  }

  const handleRenameWarehouse = () => {
    setRenameEditOpen(false)
    setRenameFromPicker(true)
    setRenameSheetOpen(true)
  }

  const handleRenameContainer = () => {
    setRenameEditOpen(false)
    setDetailRenameMode('shelf')
    setDetailRenameOpen(true)
  }

  const handleRenamePallet = () => {
    setRenameEditOpen(false)
    setDetailRenameMode('pallet')
    setDetailRenameOpen(true)
  }

  const handleRenameCell = () => {
    setRenameEditOpen(false)
    setDetailRenameMode('cell')
    setDetailRenameOpen(true)
  }

  const handleCloseRenameSheet = () => {
    setRenameSheetOpen(false)
    if (renameFromPicker) {
      setRenameFromPicker(false)
      setRenameEditOpen(true)
    }
  }

  const handleCloseDetailRenameSheet = () => {
    setDetailRenameOpen(false)
    setRenameEditOpen(true)
  }

  const openDeletePicker = (mode: WarehouseDeletePickerMode) => {
    setDeletePickerMode(mode)
    setDeletePickerOpen(true)
  }

  const handleDownloadContainerQr = async () => {
    if (!warehouseId || !qrContainer) return

    try {
      await downloadContainerQrPdf({
        warehouseId,
        warehouseName: warehouse?.name ?? 'Склад',
        type: isBoxes ? 'boxes' : 'shelves',
        containers: [qrContainer],
      })
    } catch (error) {
      console.error('Container QR download failed:', error)
    }
  }

  const handleDownloadCellQr = async () => {
    if (!warehouseId || !containerId || !isShelf || isPallet) return

    try {
      const cellList = await cellRepo.getByShelf(containerId)
      if (cellList.length === 0) return

      await downloadCellQrPdf({
        warehouseId,
        warehouseName: warehouse?.name ?? 'Склад',
        cells: cellList.map((cell) => ({
          id: cell.id,
          name: cell.name,
          shelfId: containerId,
          shelfName: containerName,
          qrCode: buildCellQrPath(warehouseId, containerId, cell.id),
        })),
      })
    } catch (error) {
      console.error('Cell QR download failed:', error)
    }
  }

  const handleDeleteWarehouse = async () => {
    if (!warehouseId) return

    const confirmed = window.confirm(
      warehouse?.name
        ? `Удалить «${warehouse.name}»? Все зоны, ${isBoxes ? 'коробки' : 'стеллажи'} и товары будут удалены без возможности восстановления.`
        : 'Удалить склад? Все данные будут удалены без возможности восстановления.',
    )
    if (!confirmed) return

    await warehouseRepo.delete(warehouseId)

    if (activeWarehouseId === warehouseId) {
      const remaining = await warehouseRepo.getAll()
      setActiveWarehouseId(remaining[0]?.id ?? null)
    }

    navigate('/')
  }

  const handleDeletePickerDeleted = async () => {
    if (!containerId) return
    if (deletePickerMode !== 'shelf' && deletePickerMode !== 'pallet') return

    const shelf = await containerRepo.getShelfById(containerId)
    const box = await containerRepo.getBoxById(containerId)
    if (!shelf && !box) {
      goToWarehouse()
    }
  }

  const openExportTool = () => {
    if (!warehouseId) return
    navigate(`/warehouses/${warehouseId}?export=1`)
  }

  if (!warehouseId || !containerId) return null

  const showCellQr = isShelf && !isPallet && cells.length > 0

  return (
    <MobileLayout>
      <PageTransition>
        <main className="flex flex-1 flex-col gap-6 px-page pt-8 pb-28" data-node-id="6:4808">
          <WarehouseDetailHeader
            onBack={goToWarehouse}
            onScan={openQrScan}
            onMenu={() => setMenuOpen(true)}
          />

          <h1
            className="px-1 text-page-heading font-medium text-accent-dark animate-fade-in"
            data-node-id="6:4809"
          >
            {zoneName && <>{zoneName} / </>}
            {containerTitleParts.type}
            {containerTitleParts.name && (
              <>
                {' '}
                <span className="font-semibold">{containerTitleParts.name}</span>
              </>
            )}
          </h1>

          <section>
            {loading ? (
              <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-[62px] animate-pulse rounded-[25px] bg-surface-muted" />
                ))}
              </div>
            ) : !hasContent ? (
              <EmptyState
                title="Пусто"
                description={
                  isShelf
                    ? 'Добавьте ячейку или товар через кнопку «+»'
                    : 'Добавьте первый товар через кнопку «+»'
                }
              />
            ) : (
              <div className="flex flex-col gap-3">
                {isShelf &&
                  cells.map((cell, index) => (
                    <div
                      key={cell.id}
                      className="animate-fade-in"
                      style={{ animationDelay: `${index * 40}ms` }}
                    >
                      <ContainerCellCard
                        name={cell.name}
                        items={(itemsByCell.get(cell.id) ?? []).map(mapItemRow)}
                        expanded={expandedCellIds.has(cell.id)}
                        onToggle={() => handleToggleCell(cell.id)}
                        onItemClick={handleEditItem}
                      />
                    </div>
                  ))}

                {isShelf && (itemsByCell.get(UNASSIGNED_CELL_ID) ?? []).length > 0 && (
                  <ContainerCellCard
                    name={unassignedCellLabel}
                    items={(itemsByCell.get(UNASSIGNED_CELL_ID) ?? []).map(mapItemRow)}
                    expanded={expandedCellIds.has(UNASSIGNED_CELL_ID)}
                    onToggle={() => handleToggleCell(UNASSIGNED_CELL_ID)}
                    onItemClick={handleEditItem}
                  />
                )}

                {!isShelf && items.length > 0 && (
                  <ContainerCellCard
                    name="Содержимое"
                    items={items.map(mapItemRow)}
                    expanded={expandedCellIds.has('contents')}
                    onToggle={() => handleToggleCell('contents')}
                    onItemClick={handleEditItem}
                  />
                )}
              </div>
            )}
          </section>
        </main>

        <WarehouseDetailActionBar
          editActive={renameEditOpen}
          onEdit={openRenameEditSheet}
          onAdd={openAddEditSheet}
          onExport={openExportTool}
        />

        <WarehouseDetailMenuSheet
          open={menuOpen}
          isBoxes={isBoxes}
          showContainerQr={Boolean(qrContainer)}
          showCellQr={showCellQr}
          onClose={() => setMenuOpen(false)}
          onRename={() => {
            setRenameFromPicker(false)
            setRenameSheetOpen(true)
          }}
          onDownloadContainerQr={() => void handleDownloadContainerQr()}
          onDownloadCellQr={() => void handleDownloadCellQr()}
          onExport={openExportTool}
          onImport={() => setImportModalOpen(true)}
          onDeleteZone={() => openDeletePicker('zone')}
          onDeleteShelf={() => openDeletePicker('shelf')}
          onDeletePallet={() => openDeletePicker('pallet')}
          onDeleteCell={() => openDeletePicker('cell')}
          onDeleteWarehouse={() => void handleDeleteWarehouse()}
        />

        <WarehouseNameRenameSheet
          open={renameSheetOpen}
          warehouseId={warehouseId}
          warehouseName={warehouse?.name ?? ''}
          onClose={handleCloseRenameSheet}
        />

        <WarehouseCreatePlacementEditSheet
          open={renameEditOpen}
          type={isBoxes ? 'boxes' : 'shelves'}
          mode="rename"
          onClose={() => setRenameEditOpen(false)}
          onRenameWarehouse={handleRenameWarehouse}
          onRenameContainer={handleRenameContainer}
          onRenamePallet={isBoxes ? undefined : handleRenamePallet}
          onRenameCell={isBoxes ? undefined : handleRenameCell}
        />

        <WarehouseDetailRenameSheet
          open={detailRenameOpen}
          mode={detailRenameMode}
          isBoxes={isBoxes}
          zones={zones}
          containersByZone={containersByZone}
          onClose={handleCloseDetailRenameSheet}
        />

        <WarehouseDeletePickerSheet
          open={deletePickerOpen}
          mode={deletePickerMode}
          isBoxes={isBoxes}
          zones={zones}
          containersByZone={containersByZone}
          onClose={() => {
            setDeletePickerOpen(false)
            setMenuOpen(true)
          }}
          onDeleted={() => void handleDeletePickerDeleted()}
        />

        <BackupImportModal
          open={importModalOpen}
          onClose={() => setImportModalOpen(false)}
          onImported={(result) => {
            setImportModalOpen(false)
            navigate(`/warehouses/${result.warehouseId}`)
          }}
        />

        <WarehouseCreatePlacementEditSheet
          open={addEditOpen}
          type={isBoxes ? 'boxes' : 'shelves'}
          mode="add"
          onClose={() => setAddEditOpen(false)}
          onAddZone={handleAddZone}
          onAddContainer={handleAddContainer}
          onAddPallet={isBoxes ? undefined : handleAddPallet}
          onAddCell={isBoxes ? undefined : handleAddCell}
          onAddItem={handleAddItem}
        />

        <QrScanOverlay open={qrScanOpen} onClose={closeQrScan} onContinue={handleQrContinue} />
      </PageTransition>
    </MobileLayout>
  )
}
