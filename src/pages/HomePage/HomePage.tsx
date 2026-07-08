import { useEffect, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import warehouseIcon from '@assets/icons/icon-home-warehouse.svg'
import importIcon from '@assets/icons/icon-home-import.svg'
import exportIcon from '@assets/icons/icon-home-export.svg'
import settingsIcon from '@assets/icons/icon-home-settings.svg'
import { setItemParameters } from '@/entities/item'
import { QrScanOverlay, useQrScanNavigation } from '@/features/qr-scan'
import { searchWarehouse } from '@/features/warehouse-search'
import { shareOrDownloadWarehouseExcel } from '@/features/warehouse-export'
import { useHomeData } from '@/features/home/hooks/useHomeData'
import {
  clearImportDuplicateSession,
  findImportDuplicates,
  isImportItemDuplicate,
  type ImportDuplicateConflict,
  type ImportedItemDraft,
} from '@/features/warehouse-import'
import { useRepositories, useItemRepo } from '@/shared/hooks/useRepositories'
import { useAppStore } from '@/shared/stores/appStore'
import { MobileLayout } from '@/shared/ui/MobileLayout'
import { PageTransition } from '@/shared/ui/PageTransition'
import { cn } from '@/shared/lib/cn'
import { useUserStore } from '@/shared/stores/userStore'
import { HomeActionGrid } from '@/widgets/HomeActionGrid'
import { HomeBottomToolbar } from '@/widgets/HomeBottomToolbar'
import { HomeGreeting } from '@/widgets/HomeGreeting'
import { HomeSettingsSheet } from '@/widgets/HomeSettingsSheet'
import { HomeTopBar } from '@/widgets/HomeTopBar'
import { SearchBar } from '@/widgets/SearchBar'
import {
  WarehouseExportDocumentScreen,
  type WarehouseExportDocumentScreenHandle,
} from '@/widgets/WarehouseExportDocumentScreen'
import { WarehouseImportDocumentScreen } from '@/widgets/WarehouseImportDocumentScreen'
import { WarehouseImportDistributionScreen } from '@/widgets/WarehouseImportDistributionScreen'
import { WarehouseImportDuplicatesScreen } from '@/widgets/WarehouseImportDuplicatesScreen'
import { WarehouseImportDuplicateEditScreen } from '@/widgets/WarehouseImportDuplicateEditScreen'

function isPhotoUrl(value: string): boolean {
  return /^https?:\/\//i.test(value)
}

export function HomePage() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const repos = useRepositories()
  const itemRepo = useItemRepo()
  const user = useUserStore((s) => s.user)
  const setActiveWarehouseId = useAppStore((s) => s.setActiveWarehouseId)
  const expandZone = useAppStore((s) => s.expandZone)
  const searchInputRef = useRef<HTMLInputElement>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [searchError, setSearchError] = useState('')
  const [searching, setSearching] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [importToolOpen, setImportToolOpen] = useState(false)
  const [importStep, setImportStep] = useState<
    'upload' | 'duplicates' | 'duplicate-edit' | 'distribution'
  >('upload')
  const [importedItems, setImportedItems] = useState<ImportedItemDraft[]>([])
  const [duplicateConflicts, setDuplicateConflicts] = useState<ImportDuplicateConflict[]>([])
  const [duplicateIndex, setDuplicateIndex] = useState(0)
  const [resolvedImportedIds, setResolvedImportedIds] = useState<string[]>([])
  const [replacingDuplicate, setReplacingDuplicate] = useState(false)
  const [savingDuplicateEdit, setSavingDuplicateEdit] = useState(false)
  const [importError, setImportError] = useState('')
  const [exportToolOpen, setExportToolOpen] = useState(false)
  const [exporting, setExporting] = useState(false)
  const [exportError, setExportError] = useState('')
  const exportScreenRef = useRef<WarehouseExportDocumentScreenHandle>(null)
  const { qrScanOpen, openQrScan, closeQrScan, handleQrContinue } = useQrScanNavigation()
  const {
    warehouses,
    activeWarehouseId,
    itemCountsByWarehouseId,
    loading,
    selectWarehouse,
  } = useHomeData()

  const activeWarehouseResolvedId = activeWarehouseId ?? warehouses[0]?.id
  const activeWarehouseName =
    warehouses.find((warehouse) => warehouse.id === activeWarehouseResolvedId)?.name ?? '…'

  const handleSearch = async () => {
    const query = searchQuery.trim()
    if (!query || searching) return

    setSearching(true)
    setSearchError('')

    try {
      const match = await searchWarehouse(repos, query)
      if (!match) {
        setSearchError('Ничего не найдено')
        return
      }

      setActiveWarehouseId(match.warehouseId)
      expandZone(match.warehouseId, match.zoneId)

      const params = new URLSearchParams({ q: query })
      navigate(`/warehouses/${match.warehouseId}?${params.toString()}`)
    } finally {
      setSearching(false)
    }
  }

  const handleStorage = () => {
    if (warehouses.length === 0) {
      navigate('/warehouses/new')
      return
    }

    if (activeWarehouseResolvedId) {
      navigate(`/warehouses/${activeWarehouseResolvedId}`)
    }
  }

  const closeImportTool = () => {
    setImportToolOpen(false)
    setImportStep('upload')
    setImportedItems([])
    setDuplicateConflicts([])
    setDuplicateIndex(0)
    setResolvedImportedIds([])
    setImportError('')
    clearImportDuplicateSession()
  }

  const finishDuplicateResolution = (nextResolvedIds: string[]) => {
    const resolvedSet = new Set(nextResolvedIds)
    const remainingItems = importedItems.filter((item) => !resolvedSet.has(item.id))

    setImportedItems(remainingItems)
    setDuplicateConflicts([])
    setDuplicateIndex(0)
    setResolvedImportedIds([])
    clearImportDuplicateSession()

    if (remainingItems.length > 0) {
      setImportStep('distribution')
      return
    }

    closeImportTool()
  }

  const advanceAfterDuplicate = (
    importedItemId: string,
    options: { excludeFromDistribution?: boolean } = {},
  ) => {
    const excludeFromDistribution = options.excludeFromDistribution ?? true
    const nextResolvedIds = excludeFromDistribution
      ? [...resolvedImportedIds, importedItemId]
      : resolvedImportedIds
    const nextIndex = duplicateIndex + 1

    if (nextIndex >= duplicateConflicts.length) {
      finishDuplicateResolution(nextResolvedIds)
      return
    }

    setResolvedImportedIds(nextResolvedIds)
    setDuplicateIndex(nextIndex)
    setImportStep('duplicates')
  }

  const handleImportedItemsLoaded = async (items: ImportedItemDraft[]) => {
    if (!activeWarehouseResolvedId) return

    setImportedItems(items)
    setImportError('')

    const existingItems = await itemRepo.getAllByWarehouse(activeWarehouseResolvedId)
    const conflicts = findImportDuplicates(items, existingItems)

    if (conflicts.length > 0) {
      setDuplicateConflicts(conflicts)
      setDuplicateIndex(0)
      setResolvedImportedIds([])
      setImportStep('duplicates')
      return
    }

    setImportStep('distribution')
  }

  const handleReplaceDuplicate = async () => {
    const conflict = duplicateConflicts[duplicateIndex]
    if (!conflict || replacingDuplicate) return

    setReplacingDuplicate(true)
    setImportError('')

    try {
      const { importedItem, existingItem } = conflict
      await itemRepo.update({
        id: existingItem.id,
        name: importedItem.name.trim(),
        article: importedItem.article.trim() || undefined,
        quantity: importedItem.quantity,
        photo: isPhotoUrl(importedItem.photo) ? undefined : importedItem.photo || undefined,
        tags: setItemParameters(importedItem.parameters),
      })
      advanceAfterDuplicate(importedItem.id, { excludeFromDistribution: true })
    } catch (error) {
      console.error('Failed to replace duplicate item:', error)
      setImportError('Не удалось заменить товар')
    } finally {
      setReplacingDuplicate(false)
    }
  }

  const handleEditDuplicate = () => {
    setImportError('')
    setImportStep('duplicate-edit')
  }

  const handleDuplicateEditBack = () => {
    setImportError('')
    setImportStep('duplicates')
  }

  const handleSaveDuplicateEdit = async (name: string, article: string) => {
    const conflict = duplicateConflicts[duplicateIndex]
    if (!conflict || !activeWarehouseResolvedId || savingDuplicateEdit) return

    const trimmedName = name.trim()
    if (!trimmedName) {
      setImportError('Введите название товара')
      return
    }

    const updatedImportedItem: ImportedItemDraft = {
      ...conflict.importedItem,
      name: trimmedName,
      article: article.trim(),
    }

    setSavingDuplicateEdit(true)
    setImportError('')

    try {
      const existingItems = await itemRepo.getAllByWarehouse(activeWarehouseResolvedId)
      if (
        isImportItemDuplicate(
          updatedImportedItem,
          existingItems,
          conflict.existingItem.id,
        )
      ) {
        setImportError('Товар с таким названием или артикулом уже есть')
        return
      }

      const updatedItems = importedItems.map((item) =>
        item.id === updatedImportedItem.id ? updatedImportedItem : item,
      )
      const updatedConflicts = duplicateConflicts.map((currentConflict, index) =>
        index === duplicateIndex
          ? { ...currentConflict, importedItem: updatedImportedItem }
          : currentConflict,
      )

      setImportedItems(updatedItems)
      setDuplicateConflicts(updatedConflicts)
      advanceAfterDuplicate(updatedImportedItem.id, { excludeFromDistribution: false })
    } catch (error) {
      console.error('Failed to save duplicate edit:', error)
      setImportError('Не удалось сохранить товар')
    } finally {
      setSavingDuplicateEdit(false)
    }
  }

  const handleDuplicateBack = () => {
    setImportStep('upload')
    setDuplicateConflicts([])
    setDuplicateIndex(0)
    setResolvedImportedIds([])
    setImportError('')
    clearImportDuplicateSession()
  }

  const closeExportTool = () => {
    setExportToolOpen(false)
    setExportError('')
  }

  const openImportTool = () => {
    if (!activeWarehouseResolvedId) {
      navigate('/warehouses/new')
      return
    }

    setExportToolOpen(false)
    setImportStep('upload')
    setImportedItems([])
    setDuplicateConflicts([])
    setDuplicateIndex(0)
    setResolvedImportedIds([])
    setImportError('')
    clearImportDuplicateSession()
    setImportToolOpen(true)
  }

  const openExportTool = () => {
    if (!activeWarehouseResolvedId) {
      navigate('/warehouses/new')
      return
    }

    setImportToolOpen(false)
    setExportError('')
    setExportToolOpen(true)
  }

  const handleEditTemplate = () => {
    if (!activeWarehouseResolvedId) return

    setImportToolOpen(false)
    navigate(`/warehouses/${activeWarehouseResolvedId}?export=1&from=home-import`)
  }

  useEffect(() => {
    if (searchParams.get('import') !== '1') return

    setExportToolOpen(false)
    setImportToolOpen(true)
    setImportStep('upload')
    setImportedItems([])
    setDuplicateConflicts([])
    setDuplicateIndex(0)
    setResolvedImportedIds([])
    setImportError('')
    clearImportDuplicateSession()

    const nextParams = new URLSearchParams(searchParams)
    nextParams.delete('import')
    setSearchParams(nextParams, { replace: true })
  }, [searchParams, setSearchParams])

  const handleShareExport = async () => {
    if (!activeWarehouseResolvedId || exporting) return
    setExporting(true)
    setExportError('')
    try {
      const columns = exportScreenRef.current?.getColumns()
      await shareOrDownloadWarehouseExcel(activeWarehouseResolvedId, columns)
    } catch (error) {
      console.error('Export failed:', error)
      setExportError('Не удалось экспортировать документ')
    } finally {
      setExporting(false)
    }
  }

  const toolOpen = importToolOpen || exportToolOpen

  return (
    <MobileLayout>
      <PageTransition>
        <main
          className={cn(
            'flex min-w-0 flex-col px-page pt-page-top',
            toolOpen
              ? importStep === 'duplicates'
                ? 'pb-page-duplicates'
                : 'pb-page-actions'
              : 'pb-page-toolbar',
          )}
        >
          {exportToolOpen && activeWarehouseResolvedId ? (
            <WarehouseExportDocumentScreen
              ref={exportScreenRef}
              warehouseId={activeWarehouseResolvedId}
              title={`Экспорт ${activeWarehouseName}`}
              showTemplates={false}
              onClose={closeExportTool}
            />
          ) : importToolOpen && activeWarehouseResolvedId && importStep === 'distribution' ? (
            <WarehouseImportDistributionScreen
              warehouseId={activeWarehouseResolvedId}
              items={importedItems}
              onBack={() => setImportStep('upload')}
              onComplete={closeImportTool}
            />
          ) : importToolOpen &&
            activeWarehouseResolvedId &&
            importStep === 'duplicate-edit' &&
            duplicateConflicts[duplicateIndex] ? (
            <WarehouseImportDuplicateEditScreen
              importedItem={duplicateConflicts[duplicateIndex].importedItem}
              onBack={handleDuplicateEditBack}
              onSave={(name, article) => {
                void handleSaveDuplicateEdit(name, article)
              }}
              saving={savingDuplicateEdit}
              error={importError}
            />
          ) : importToolOpen && activeWarehouseResolvedId && importStep === 'duplicates' ? (
            <>
              <WarehouseImportDuplicatesScreen
                conflicts={duplicateConflicts}
                currentIndex={duplicateIndex}
                onBack={handleDuplicateBack}
                onReplace={() => void handleReplaceDuplicate()}
                onEdit={handleEditDuplicate}
                replacing={replacingDuplicate}
              />
              {importError && (
                <p className="px-1 text-sm text-danger" role="alert">
                  {importError}
                </p>
              )}
            </>
          ) : importToolOpen && activeWarehouseResolvedId ? (
            <WarehouseImportDocumentScreen
              warehouseId={activeWarehouseResolvedId}
              onClose={closeImportTool}
              onItemsLoaded={(items) => {
                void handleImportedItemsLoaded(items)
              }}
            />
          ) : (
            <>
              <HomeTopBar plan={user.plan} onScan={openQrScan} />

              <div className="mt-section-lg">
                <HomeGreeting
                  name={user.name}
                  warehouseCount={warehouses.length}
                  loading={loading}
                />
              </div>

              {!loading && (
                <div className="mt-section-xl">
                  <HomeActionGrid
                    warehouses={warehouses}
                    activeWarehouseId={activeWarehouseResolvedId ?? null}
                    itemCountsByWarehouseId={itemCountsByWarehouseId}
                    onSelectWarehouse={(id) => void selectWarehouse(id)}
                    storageIcon={warehouseIcon}
                    importIcon={importIcon}
                    exportIcon={exportIcon}
                    settingsIcon={settingsIcon}
                    onStorage={handleStorage}
                    onImport={openImportTool}
                    onExport={openExportTool}
                    onSettings={() => setSettingsOpen(true)}
                  />
                </div>
              )}

              <div className={loading ? 'mt-section-xl' : 'mt-8'}>
                <SearchBar
                  variant="home"
                  showScanButton={false}
                  inputRef={searchInputRef}
                  value={searchQuery}
                  onChange={(value) => {
                    setSearchQuery(value)
                    if (searchError) setSearchError('')
                  }}
                  onSubmit={handleSearch}
                />
                {searchError && (
                  <p className="mt-2 px-3 text-sm text-danger" role="alert">
                    {searchError}
                  </p>
                )}
              </div>
            </>
          )}
        </main>

        {importToolOpen && importStep === 'upload' ? (
          <div className="fixed bottom-6 left-0 right-0 z-20 mx-auto w-full max-w-md px-page pb-safe">
            <button
              type="button"
              onClick={handleEditTemplate}
              className="btn-primary rounded-[25px] bg-accent-dark text-white transition-transform active:scale-[0.98]"
              data-node-id="246:385"
            >
              <span data-node-id="246:386">Изменить шаблон</span>
            </button>
          </div>
        ) : exportToolOpen ? (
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
              className="btn-primary rounded-[30px] border border-[#dadada] bg-accent-dark text-white transition-transform active:scale-[0.98] disabled:opacity-60"
              data-node-id="242:136"
            >
              <span data-node-id="242:137">
                {exporting ? 'Экспорт…' : 'Поделиться'}
              </span>
            </button>
          </div>
        ) : !importToolOpen && !exportToolOpen ? (
          <HomeBottomToolbar
            onPin={() => searchInputRef.current?.focus()}
            onAdd={() => navigate('/warehouses/new')}
          />
        ) : null}

        <QrScanOverlay
          open={qrScanOpen}
          onClose={closeQrScan}
          onContinue={handleQrContinue}
        />

        <HomeSettingsSheet
          open={settingsOpen}
          user={user}
          onClose={() => setSettingsOpen(false)}
        />
      </PageTransition>
    </MobileLayout>
  )
}
