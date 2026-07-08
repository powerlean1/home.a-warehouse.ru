import { useEffect, useMemo, useRef, useState } from 'react'

import { useNavigate, useParams, useSearchParams } from 'react-router-dom'

import { useFilteredZones, useWarehouseDetail } from '@/features/warehouse-detail'
import { resolveZoneHighlight } from '@/features/warehouse-search'

// import { downloadWarehouseExcel, downloadWarehouseBackup, BackupExportModal } from '@/features/warehouse-export'
import { BackupImportModal, shareOrDownloadWarehouseExcel } from '@/features/warehouse-export'

import { isPalletContainerName } from '@/entities/container'

import { buildCreatedContainerInfo, buildCellQrPath } from '@/features/warehouse-qr/lib/containerQrUrl'

import {
  downloadCellQrPdf,
  downloadContainerQrPdf,
} from '@/features/warehouse-qr/lib/downloadContainerQrPdf'

import { QrScanOverlay, useQrScanNavigation } from '@/features/qr-scan'

import { MobileLayout } from '@/shared/ui/MobileLayout'

import { PageTransition } from '@/shared/ui/PageTransition'

import { cn } from '@/shared/lib/cn'

import { EmptyState } from '@/shared/ui/EmptyState'

import { WarehouseDetailSearchBar } from '@/widgets/WarehouseDetailSearchBar'

import { WarehouseZoneCard } from '@/widgets/WarehouseZoneCard'

import { WarehouseDetailHeader } from '@/widgets/WarehouseDetailHeader'

import { WarehouseDetailActionBar } from '@/widgets/WarehouseDetailActionBar'

import { WarehouseDetailMenuSheet } from '@/widgets/WarehouseDetailMenuSheet'

import { WarehouseNameRenameSheet } from '@/widgets/WarehouseNameRenameSheet'

import {
  WarehouseDeletePickerSheet,
  type WarehouseDeletePickerMode,
} from '@/widgets/WarehouseDeletePickerSheet'

import { WarehouseCreatePlacementEditSheet } from '@/widgets/WarehouseCreatePlacementEditSheet'

import {
  WarehouseDetailRenameSheet,
  type WarehouseDetailRenameMode,
} from '@/widgets/WarehouseDetailRenameSheet'

import {
  WarehouseExportDocumentScreen,
  type WarehouseExportDocumentScreenHandle,
} from '@/widgets/WarehouseExportDocumentScreen'

// import { WarehouseEditModularWindow } from '@/widgets/WarehouseEditModularWindow'

// import { useWarehouseRepo } from '@/shared/hooks/useRepositories'
import { useCellRepo, useWarehouseRepo } from '@/shared/hooks/useRepositories'
import { EMPTY_ZONE_IDS, useAppStore } from '@/shared/stores/appStore'

export function WarehouseDetailPage() {
  const { id } = useParams<{ id: string }>()

  const navigate = useNavigate()

  const warehouseRepo = useWarehouseRepo()

  const cellRepo = useCellRepo()

  const {
    warehouse,

    zones,

    containersByZone,

    itemCountByContainerId,

    itemsByParentId,

    loading,

    isBoxes,
  } = useWarehouseDetail(id)

  const expandedZoneIdList = useAppStore(
    (s) => s.expandedZoneIdsByWarehouseId[id ?? ''] ?? EMPTY_ZONE_IDS,
  )

  const toggleExpandedZone = useAppStore((s) => s.toggleExpandedZone)

  const expandZone = useAppStore((s) => s.expandZone)

  const activeWarehouseId = useAppStore((s) => s.activeWarehouseId)

  const setActiveWarehouseId = useAppStore((s) => s.setActiveWarehouseId)

  const expandedZoneIds = new Set(expandedZoneIdList)

  const [searchParams, setSearchParams] = useSearchParams()

  const [searchQuery, setSearchQuery] = useState(() => searchParams.get('q') ?? '')

  const [menuOpen, setMenuOpen] = useState(false)

  const [renameSheetOpen, setRenameSheetOpen] = useState(false)

  const [renameEditOpen, setRenameEditOpen] = useState(false)

  const [detailRenameOpen, setDetailRenameOpen] = useState(false)

  const [detailRenameMode, setDetailRenameMode] = useState<WarehouseDetailRenameMode>('shelf')

  const [renameFromPicker, setRenameFromPicker] = useState(false)

  const [importModalOpen, setImportModalOpen] = useState(false)

  const [deletePickerOpen, setDeletePickerOpen] = useState(false)

  const [deletePickerMode, setDeletePickerMode] = useState<WarehouseDeletePickerMode>('zone')

  const [addEditOpen, setAddEditOpen] = useState(false)

  const [exportFromHomeImport, setExportFromHomeImport] = useState(false)

  const [exportToolOpen, setExportToolOpen] = useState(false)

  const [exportEditMode, setExportEditMode] = useState(false)

  const [exportRemoveMode, setExportRemoveMode] = useState(false)

  const [exporting, setExporting] = useState(false)
  const [exportError, setExportError] = useState('')

  // const [editOpen, setEditOpen] = useState(false)
  // const [backupModalOpen, setBackupModalOpen] = useState(false)

  const { qrScanOpen, openQrScan, closeQrScan, handleQrContinue } = useQrScanNavigation()

  const searchInputRef = useRef<HTMLInputElement>(null)

  const exportScreenRef = useRef<WarehouseExportDocumentScreenHandle>(null)

  const focusSearch = () => {
    if (addEditOpen || renameEditOpen || detailRenameOpen || exportToolOpen) return
    const input = searchInputRef.current
    if (!input) return
    input.focus()
    input.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }

  const filteredZones = useFilteredZones(zones, containersByZone, searchQuery, itemsByParentId)

  const qrContainers = useMemo(
    () =>
      zones.flatMap((zone) =>
        (containersByZone[zone.id] ?? []).map((container) =>
          buildCreatedContainerInfo(id ?? '', container, zone.name),
        ),
      ),
    [zones, containersByZone, id],
  )

  const hasSearchQuery = searchQuery.trim().length > 0

  useEffect(() => {
    const queryFromUrl = searchParams.get('q') ?? ''
    setSearchQuery(queryFromUrl)
  }, [searchParams])

  useEffect(() => {
    if (!id || loading) return
    if (searchParams.get('export') !== '1') return

    setExportFromHomeImport(searchParams.get('from') === 'home-import')
    setAddEditOpen(false)
    setRenameEditOpen(false)
    setDetailRenameOpen(false)
    setExportEditMode(false)
    setExportRemoveMode(false)
    setExportError('')
    setExportToolOpen(true)

    const nextParams = new URLSearchParams(searchParams)
    nextParams.delete('export')
    nextParams.delete('from')
    setSearchParams(nextParams, { replace: true })
  }, [id, loading, searchParams, setSearchParams])

  useEffect(() => {
    if (!id || !hasSearchQuery || loading) return

    for (const zone of filteredZones) {
      expandZone(id, zone.id)
    }
  }, [id, hasSearchQuery, loading, filteredZones, expandZone])

  const handleSearchChange = (value: string) => {
    setSearchQuery(value)

    if (!value.trim() && searchParams.has('q')) {
      const nextParams = new URLSearchParams(searchParams)
      nextParams.delete('q')
      setSearchParams(nextParams, { replace: true })
    }
  }

  // const handleEdit = () => {
  //   setEditOpen(true)
  // }

  // const handleExportExcel = async () => {
  //   if (!id || exporting) return
  //   setExporting(true)
  //   setExportError('')
  //   try {
  //     await downloadWarehouseExcel(id)
  //   } catch (error) {
  //     console.error('Excel export failed:', error)
  //     setExportError('Не удалось скачать Excel')
  //   } finally {
  //     setExporting(false)
  //   }
  // }

  // const handleExportBackup = () => {
  //   if (!id || exporting) return
  //   setExportError('')
  //   setBackupModalOpen(true)
  // }

  // const handleConfirmBackupExport = async (password: string) => {
  //   if (!id) return
  //   setExporting(true)
  //   setExportError('')
  //   try {
  //     await downloadWarehouseBackup(id, password)
  //     setBackupModalOpen(false)
  //   } catch (error) {
  //     console.error('Backup export failed:', error)
  //     setExportError('Не удалось скачать backup')
  //   } finally {
  //     setExporting(false)
  //   }
  // }

  const handleToggleZone = (zoneId: string) => {
    if (!id) return

    toggleExpandedZone(id, zoneId)
  }

  // const handleDeleteWarehouse = async () => {
  //   if (!id) return
  //
  //   await warehouseRepo.delete(id)
  //
  //   if (activeWarehouseId === id) {
  //     const remaining = await warehouseRepo.getAll()
  //
  //     setActiveWarehouseId(remaining[0]?.id ?? null)
  //   }
  //
  //   navigate('/')
  // }

  const handleDeleteWarehouse = async () => {
    if (!id) return

    const confirmed = window.confirm(
      warehouse?.name
        ? `Удалить «${warehouse.name}»? Все зоны, ${isBoxes ? 'коробки' : 'стеллажи'} и товары будут удалены без возможности восстановления.`
        : 'Удалить склад? Все данные будут удалены без возможности восстановления.',
    )
    if (!confirmed) return

    await warehouseRepo.delete(id)

    if (activeWarehouseId === id) {
      const remaining = await warehouseRepo.getAll()
      setActiveWarehouseId(remaining[0]?.id ?? null)
    }

    navigate('/')
  }

  const openDeletePicker = (mode: WarehouseDeletePickerMode) => {
    setDeletePickerMode(mode)
    setDeletePickerOpen(true)
  }

  const handleDownloadContainerQr = async () => {
    if (!id || qrContainers.length === 0) return

    try {
      await downloadContainerQrPdf({
        warehouseId: id,
        warehouseName: warehouse?.name ?? 'Склад',
        type: isBoxes ? 'boxes' : 'shelves',
        containers: qrContainers,
      })
    } catch (error) {
      console.error('Container QR download failed:', error)
    }
  }

  const handleDownloadCellQr = async () => {
    if (!id || isBoxes) return

    const shelfContainers = qrContainers.filter(
      (container) => !isPalletContainerName(container.name),
    )

    try {
      const cells = (
        await Promise.all(
          shelfContainers.map(async (shelf) => {
            const list = await cellRepo.getByShelf(shelf.id)
            return list.map((cell) => ({
              id: cell.id,
              name: cell.name,
              shelfId: shelf.id,
              shelfName: shelf.name,
              qrCode: buildCellQrPath(id, shelf.id, cell.id),
            }))
          }),
        )
      ).flat()

      if (cells.length === 0) return

      await downloadCellQrPdf({
        warehouseId: id,
        warehouseName: warehouse?.name ?? 'Склад',
        cells,
      })
    } catch (error) {
      console.error('Cell QR download failed:', error)
    }
  }

  if (!id) return null

  const closeTools = () => {
    if (exportFromHomeImport) {
      setExportFromHomeImport(false)
      setExportToolOpen(false)
      setExportEditMode(false)
      setExportRemoveMode(false)
      navigate('/?import=1')
      return
    }

    setExportToolOpen(false)
    setExportEditMode(false)
    setExportRemoveMode(false)
  }

  const openAddEditSheet = () => {
    setRenameEditOpen(false)
    setDetailRenameOpen(false)
    setExportToolOpen(false)
    setAddEditOpen(true)
  }

  const openRenameEditSheet = () => {
    setAddEditOpen(false)
    setExportToolOpen(false)
    setDetailRenameOpen(false)
    setRenameEditOpen(true)
  }

  const openExportTool = () => {
    setAddEditOpen(false)
    setRenameEditOpen(false)
    setDetailRenameOpen(false)
    setExportEditMode(false)
    setExportRemoveMode(false)
    setExportError('')
    setExportToolOpen(true)
  }

  const navigateToAdd = (kind: 'zone' | 'shelf' | 'pallet' | 'cell') => {
    setAddEditOpen(false)
    navigate(`/warehouses/${id}/add/${kind}`)
  }

  const handleAddZone = () => navigateToAdd('zone')
  const handleAddContainer = () => navigateToAdd('shelf')
  const handleAddPallet = () => navigateToAdd('pallet')
  const handleAddCell = () => navigateToAdd('cell')
  const handleAddItem = () => {
    setAddEditOpen(false)
    navigate(`/warehouses/${id}/add-item`)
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

  const handleToolbarEdit = () => {
    if (exportToolOpen) {
      setExportEditMode((value) => !value)
      setExportRemoveMode(false)
      return
    }
    openRenameEditSheet()
  }

  const handleToolbarAdd = () => {
    if (exportToolOpen) {
      exportScreenRef.current?.addColumn()
      return
    }
    openAddEditSheet()
  }

  const handleToolbarRemove = () => {
    if (!exportToolOpen) return
    setExportRemoveMode((value) => !value)
    setExportEditMode(false)
  }

  const handleToolbarSaveTemplate = () => {
    exportScreenRef.current?.saveTemplate()
  }

  const handleToolbarDeleteTemplate = () => {
    exportScreenRef.current?.deleteTemplate()
  }

  const handleShareExport = async () => {
    if (!id || exporting) return
    setExporting(true)
    setExportError('')
    try {
      const columns = exportScreenRef.current?.getColumns()
      await shareOrDownloadWarehouseExcel(id, columns)
    } catch (error) {
      console.error('Excel export failed:', error)
      setExportError('Не удалось экспортировать документ')
    } finally {
      setExporting(false)
    }
  }

  const toolNodeId = exportToolOpen ? '242:97' : '4:4646'

  // const defaultZoneId =
  //   zones.find((z) => expandedZoneIds.has(z.id))?.id ?? zones[0]?.id

  return (
    <MobileLayout>
      <PageTransition>
        <main
          className={cn(
            'flex flex-1 flex-col gap-6 px-page pt-8',
            exportToolOpen ? 'pb-page-export' : 'pb-28',
          )}
          data-node-id={toolNodeId}
        >
          {exportToolOpen ? (
            <WarehouseExportDocumentScreen
              ref={exportScreenRef}
              warehouseId={id}
              onClose={closeTools}
              editMode={exportEditMode}
              removeMode={exportRemoveMode}
            />
          ) : (
            <>
              <WarehouseDetailHeader
                onBack={() => navigate('/')}
                onScan={openQrScan}
                onMenu={() => setMenuOpen(true)}
              />

              <h1
                className="px-1 text-page-heading font-medium text-accent-dark animate-fade-in"
                data-node-id="4:4678"
              >
                Склад <span className="font-semibold">{warehouse?.name ?? '…'}</span>
              </h1>

              <WarehouseDetailSearchBar
                ref={searchInputRef}
                value={searchQuery}
                onChange={handleSearchChange}
              />

              <section>
                <h2
                  className="mb-4 px-1 text-page-heading font-medium text-accent-dark"
                  data-node-id="4:4681"
                >
                  Содержимое
                </h2>

                {loading ? (
                  <div className="space-y-3">
                    {[1, 2, 3].map((i) => (
                      <div key={i} className="h-[62px] animate-pulse rounded-[25px] bg-surface-muted" />
                    ))}
                  </div>
                ) : filteredZones.length === 0 ? (
                  zones.length === 0 ? (
                    <p className="px-1 text-center text-base font-medium text-text-muted">Нет зон</p>
                  ) : (
                    <EmptyState
                      title="Ничего не найдено"
                      description="Попробуйте другой запрос"
                    />
                  )
                ) : (
                  <div className="flex flex-col gap-3">
                    {filteredZones.map((zone, index) => {
                      const zoneContainers = containersByZone[zone.id] ?? []
                      const { zoneHighlighted, highlightedContainerId } = hasSearchQuery
                        ? resolveZoneHighlight(zone, zoneContainers, itemsByParentId, searchQuery)
                        : { zoneHighlighted: false, highlightedContainerId: null }
                      const isExpanded = hasSearchQuery || expandedZoneIds.has(zone.id)

                      return (
                        <div
                          key={zone.id}
                          className="animate-fade-in"
                          style={{ animationDelay: `${index * 40}ms` }}
                        >
                          <WarehouseZoneCard
                            name={zone.name}
                            containers={zoneContainers.map((c) => ({
                              id: c.id,
                              name: c.name,
                              itemCount: itemCountByContainerId[c.id] ?? 0,
                            }))}
                            emptyLabel={isBoxes ? 'Нет коробок' : 'Нет стеллажей'}
                            variant={isBoxes ? 'boxes' : 'shelves'}
                            expanded={isExpanded}
                            highlighted={zoneHighlighted}
                            highlightedContainerId={highlightedContainerId}
                            onToggle={() => handleToggleZone(zone.id)}
                            onContainerClick={(containerId) =>
                              navigate(`/warehouses/${id}/containers/${containerId}`)
                            }
                          />
                        </div>
                      )
                    })}
                  </div>
                )}
              </section>
            </>
          )}
        </main>

        <WarehouseDetailActionBar
          variant={exportToolOpen ? 'export' : 'default'}
          editActive={(exportToolOpen && exportEditMode) || renameEditOpen}
          removeActive={exportToolOpen && exportRemoveMode}
          onEdit={handleToolbarEdit}
          onSearch={exportToolOpen ? undefined : focusSearch}
          onAdd={handleToolbarAdd}
          onRemove={exportToolOpen ? handleToolbarRemove : undefined}
          onSave={exportToolOpen ? handleToolbarSaveTemplate : undefined}
          onDelete={exportToolOpen ? handleToolbarDeleteTemplate : undefined}
          onExport={exportToolOpen ? undefined : openExportTool}
        />

        {exportToolOpen && (
          <div className="fixed bottom-6 left-0 right-0 z-20 mx-auto w-full max-w-md px-page pb-safe">
            {exportError && (
              <p className="mb-3 px-1 text-center text-sm text-danger" role="alert">
                {exportError}
              </p>
            )}
            <button
              type="button"
              onClick={() => void handleShareExport()}
              disabled={exporting}
              className="flex h-[62px] w-full items-center justify-center rounded-[30px] border border-[#dadada] bg-accent-dark text-[20px] font-medium leading-normal text-white shadow-[0_0_2px_rgba(0,0,0,0.05)] active:scale-[0.98] transition-transform disabled:opacity-60"
              data-node-id="242:136"
            >
              <span data-node-id="242:137">
                {exporting ? 'Экспорт…' : 'Поделиться'}
              </span>
            </button>
          </div>
        )}

        {/* Временно отключено — старый тулбар с меню экспорта и кнопкой «Редактировать» */}
        {/* <WarehouseDetailToolbar
          onEdit={handleEdit}
          onExportExcel={handleExportExcel}
          onExportBackup={handleExportBackup}
        /> */}

        {/* <BackupExportModal
          open={backupModalOpen}
          warehouseName={warehouse?.name ?? 'склад'}
          loading={exporting}
          onClose={() => setBackupModalOpen(false)}
          onConfirm={handleConfirmBackupExport}
        /> */}

        {/* <WarehouseEditModularWindow
          open={editOpen}
          onClose={() => setEditOpen(false)}
          mode={isBoxes ? 'boxes' : 'shelves'}
          warehouseId={id}
          warehouseName={warehouse?.name}
          zones={zones}
          containersByZone={containersByZone}
          defaultZoneId={defaultZoneId}
          onDeleteWarehouse={handleDeleteWarehouse}
        /> */}

        <WarehouseDetailMenuSheet
          open={menuOpen}
          isBoxes={isBoxes}
          showContainerQr={qrContainers.length > 0}
          showCellQr={!isBoxes}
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
          warehouseId={id}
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
          onRenamePallet={handleRenamePallet}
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

        <QrScanOverlay
          open={qrScanOpen}
          onClose={closeQrScan}
          onContinue={handleQrContinue}
        />
      </PageTransition>
    </MobileLayout>
  )
}
