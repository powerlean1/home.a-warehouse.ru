import { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { MobileLayout } from '@/shared/ui/MobileLayout'
import { PageTransition } from '@/shared/ui/PageTransition'
import { WarehouseDetailActionBar } from '@/widgets/WarehouseDetailActionBar'
import { WarehouseCreatePlacementEditSheet } from '@/widgets/WarehouseCreatePlacementEditSheet'
import { WarehouseCreatePlacementRemoveSheet } from '@/widgets/WarehouseCreatePlacementRemoveSheet'
import { WarehouseCreatePlacementRenameSheet } from '@/widgets/WarehouseCreatePlacementRenameSheet'
import { generateId } from '@/shared/lib/id'
import { cn } from '@/shared/lib/cn'
import {
  useContainerRepo,
  useWarehouseRepo,
  useZoneRepo,
} from '@/shared/hooks/useRepositories'
import { useAppStore } from '@/shared/stores/appStore'
import { WarehouseCreateStepOne } from './WarehouseCreateStepOne'
import { WarehouseCreateStepTwo } from './WarehouseCreateStepTwo'
import { WarehouseCreateStepThree } from './WarehouseCreateStepThree'
import {
  buildContainerPreviewFromPlacement,
  containerLabel,
  countAssignedContainers,
  createInitialZones,
  isPalletContainerName,
  mergePlacementContainersWithCreated,
  placementMatchesCreated,
  resolveCreateMode,
  type CreatedContainerInfo,
  type SetupContainer,
  type SetupZone,
} from './types'
import type { Warehouse } from '@/entities/warehouse'

function distributeContainers(total: number, zoneCount: number): number[] {
  if (zoneCount <= 0) return []

  const base = Math.floor(total / zoneCount)
  const extra = total % zoneCount

  return Array.from({ length: zoneCount }, (_, index) => base + (index < extra ? 1 : 0))
}

function createUnassignedShelfList(
  count: number,
  type: 'shelves' | 'boxes',
): SetupContainer[] {
  return Array.from({ length: count }, (_, index) => ({
    id: generateId(),
    name: containerLabel(type, index + 1),
  }))
}

export function WarehouseCreatePage() {
  const navigate = useNavigate()
  const warehouseRepo = useWarehouseRepo()
  const zoneRepo = useZoneRepo()
  const containerRepo = useContainerRepo()
  const setActiveWarehouseId = useAppStore((s) => s.setActiveWarehouseId)

  const [step, setStep] = useState<1 | 2 | 3 | 4>(1)
  const [name, setName] = useState('')
  const [warehouseType, setWarehouseType] = useState<'shelves' | 'boxes'>('shelves')
  const [zoneCount, setZoneCount] = useState(0)
  const [containerCount, setContainerCount] = useState(0)
  const [zones, setZones] = useState<SetupZone[]>([])
  const [createdWarehouse, setCreatedWarehouse] = useState<Warehouse | null>(null)
  const [createdContainers, setCreatedContainers] = useState<CreatedContainerInfo[]>([])
  const [loading, setLoading] = useState(false)
  const [qrStepPreparing, setQrStepPreparing] = useState(false)
  const [error, setError] = useState('')
  const [placementEditOpen, setPlacementEditOpen] = useState(false)
  const [placementEditMode, setPlacementEditMode] = useState<'rename' | 'add'>('rename')
  const [placementRemoveOpen, setPlacementRemoveOpen] = useState(false)
  const [placementRenameOpen, setPlacementRenameOpen] = useState(false)
  const [placementRenameMode, setPlacementRenameMode] = useState<'warehouse' | 'shelf' | 'pallet'>('shelf')
  const [palletCount, setPalletCount] = useState(0)
  const [unassignedShelves, setUnassignedShelves] = useState<SetupContainer[]>([])
  const [unassignedPallets, setUnassignedPallets] = useState<SetupContainer[]>([])
  const placementSubmittingRef = useRef(false)
  const fixedContinueWrapClass =
    'fixed bottom-6 left-0 right-0 z-20 mx-auto w-full max-w-md px-page pb-safe'
  const fixedContinueButtonClass =
    'flex h-[62px] w-full items-center justify-center rounded-[25px] bg-accent-dark text-page-heading font-medium text-white shadow-[0_0_2px_rgba(0,0,0,0.1)] transition-transform active:scale-[0.98]'
  const needsPlacement = zoneCount >= 1 && containerCount >= 1
  const placementPreview = buildContainerPreviewFromPlacement(
    zones,
    warehouseType,
    containerCount,
    needsPlacement,
  )
  const qrContainers = mergePlacementContainersWithCreated(
    placementPreview,
    createdContainers,
  )
  const isPalletName = isPalletContainerName
  const countAssignedShelves = (inputZones: SetupZone[]) =>
    warehouseType === 'shelves'
      ? inputZones.reduce(
          (sum, zone) =>
            sum + zone.containers.filter((container) => !isPalletName(container.name)).length,
          0,
        )
      : countAssignedContainers(inputZones)
  const countAssignedPallets = (inputZones: SetupZone[]) =>
    inputZones.reduce(
      (sum, zone) => sum + zone.containers.filter((container) => isPalletName(container.name)).length,
      0,
    )
  const normalizePlacementNames = (inputZones: SetupZone[]) => {
    let shelfIndex = 1
    let palletIndex = 1
    return inputZones.map((zone) => ({
      ...zone,
      containers: zone.containers.map((container) => ({
        ...container,
        name: isPalletName(container.name)
          ? `Паллета П-${palletIndex++}`
          : containerLabel(warehouseType, shelfIndex++),
      })),
    }))
  }

  const createWarehouse = async (options: {
    type: 'shelves' | 'boxes'
    zoneNames?: string[]
    placement?: SetupZone[]
    totalContainers?: number
  }): Promise<{ warehouse: Warehouse; containers: CreatedContainerInfo[] }> => {
    const warehouse = await warehouseRepo.create({
      name: name.trim(),
      type: options.type,
      zoneNames: options.zoneNames,
    })

    const containers: CreatedContainerInfo[] = []

    if (options.placement?.length) {
      const createdZones = await zoneRepo.getByWarehouse(warehouse.id)
      const zoneByName = new Map(createdZones.map((zone) => [zone.name, zone]))

      for (const setupZone of options.placement) {
        const zone = zoneByName.get(setupZone.name)
        if (!zone) continue

        for (const container of setupZone.containers) {
          const created =
            options.type === 'boxes'
              ? await containerRepo.createBox({ zoneId: zone.id, name: container.name })
              : await containerRepo.createShelf({ zoneId: zone.id, name: container.name })

          containers.push({
            id: created.id,
            setupId: container.id,
            name: created.name,
            zoneName: setupZone.name,
            qrCode: created.qrCode,
          })
        }
      }

      return { warehouse, containers }
    }

    const totalContainers = options.totalContainers ?? 0
    const effectiveZoneCount = options.zoneNames?.length ?? 0

    if (effectiveZoneCount > 0 && totalContainers > 0) {
      const createdZones = await zoneRepo.getByWarehouse(warehouse.id)
      const perZone = distributeContainers(totalContainers, createdZones.length)
      let containerIndex = 1

      for (let zoneIndex = 0; zoneIndex < createdZones.length; zoneIndex++) {
        const count = perZone[zoneIndex] ?? 0

        for (let i = 0; i < count; i++) {
          const containerName = containerLabel(options.type, containerIndex)

          const created =
            options.type === 'boxes'
              ? await containerRepo.createBox({
                  zoneId: createdZones[zoneIndex].id,
                  name: containerName,
                })
              : await containerRepo.createShelf({
                  zoneId: createdZones[zoneIndex].id,
                  name: containerName,
                })

          containers.push({
            id: created.id,
            name: created.name,
            zoneName: createdZones[zoneIndex].name,
            qrCode: created.qrCode,
          })

          containerIndex++
        }
      }
    }

    return { warehouse, containers }
  }

  const completeWizard = (warehouse: Warehouse) => {
    setActiveWarehouseId(warehouse.id)
    setLoading(false)
    setError('')
    navigate(`/warehouses/${warehouse.id}`, { replace: true })
  }

  const resetDraftWarehouse = async () => {
    if (!createdWarehouse) return

    try {
      await warehouseRepo.delete(createdWarehouse.id)
    } catch {
      // Ignore cleanup errors — wizard will try to recreate the warehouse.
    }

    setCreatedWarehouse(null)
    setCreatedContainers([])
  }

  const prepareQrStep = async (): Promise<Warehouse | null> => {
    if (
      createdWarehouse &&
      placementMatchesCreated(zones, createdContainers)
    ) {
      return createdWarehouse
    }

    if (createdWarehouse) {
      await resetDraftWarehouse()
    }

    setQrStepPreparing(true)
    setError('')

    const mode = resolveCreateMode(zoneCount, warehouseType, containerCount)
    const zoneNames =
      zoneCount >= 1
        ? zones.map((zone, index) => zone.name.trim() || `Зона ${index + 1}`)
        : mode.containerCount > 0
          ? ['Зона 1']
          : undefined

    try {
      const result = await createWarehouse({
        type: mode.type,
        zoneNames,
        placement: mode.needsPlacement ? zones : undefined,
        totalContainers: mode.needsPlacement ? undefined : mode.containerCount,
      })
      setCreatedWarehouse(result.warehouse)
      setCreatedContainers(result.containers)
      return result.warehouse
    } catch {
      setError('Не удалось подготовить QR-коды')
      return null
    } finally {
      setQrStepPreparing(false)
    }
  }

  const enterQrStep = () => {
    setStep(4)
    void prepareQrStep()
  }

  const handleStepOneContinue = () => {
    if (!name.trim()) {
      setError('Введите название склада')
      return
    }

    if (zoneCount >= 1) {
      if (zones.length !== zoneCount) {
        setZones(createInitialZones(zoneCount))
      }
      setError('')
      setPalletCount(0)
      setUnassignedShelves(createUnassignedShelfList(containerCount, warehouseType))
      setUnassignedPallets([])
      if (needsPlacement) {
        setStep(3)
      } else {
        enterQrStep()
      }
      return
    }

    setError('')
    enterQrStep()
  }

  const handleStepPlacementContinue = () => {
    const assignedShelves =
      warehouseType === 'shelves'
        ? zones.reduce(
            (sum, zone) =>
              sum +
              zone.containers.filter((container) => !isPalletName(container.name)).length,
            0,
          )
        : countAssignedContainers(zones)
    const assignedPallets =
      warehouseType === 'shelves'
        ? zones.reduce(
            (sum, zone) =>
              sum + zone.containers.filter((container) => isPalletName(container.name)).length,
            0,
          )
        : 0

    if (assignedShelves < containerCount) {
      setError(
        `Разместите все ${containerCount} ${warehouseType === 'shelves' ? 'стеллажей' : 'коробок'}`,
      )
      return
    }
    if (warehouseType === 'shelves' && assignedPallets < palletCount) {
      setError(`Разместите все ${palletCount} ${palletCount === 1 ? 'паллету' : 'паллеты'}`)
      return
    }

    setError('')
    enterQrStep()
  }

  const handleRemoveZone = (zoneId: string) => {
    const targetZone = zones.find((zone) => zone.id === zoneId)
    if (!targetZone) return

    const removedShelves = targetZone.containers.filter((container) => !isPalletName(container.name)).length
    const removedPallets = targetZone.containers.filter((container) => isPalletName(container.name)).length
    const nextZones = zones.filter((zone) => zone.id !== zoneId)

    setZones(normalizePlacementNames(nextZones))
    if (removedShelves > 0) {
      setContainerCount((prev) => Math.max(0, prev - removedShelves))
    }
    if (removedPallets > 0) {
      setPalletCount((prev) => Math.max(0, prev - removedPallets))
    }
    if (error) setError('')
  }

  const handleRemoveContainerById = (zoneId: string, containerId: string) => {
    let removedType: 'shelf' | 'pallet' | null = null
    const nextZones = zones.map((zone) => {
      if (zone.id !== zoneId) return zone

      const nextContainers = zone.containers.filter((container) => {
        if (container.id === containerId) {
          removedType = isPalletName(container.name) ? 'pallet' : 'shelf'
          return false
        }
        return true
      })

      return {
        ...zone,
        containers: nextContainers,
      }
    })

    setZones(normalizePlacementNames(nextZones))
    if (removedType === 'shelf') {
      setContainerCount((prev) => Math.max(0, prev - 1))
    }
    if (removedType === 'pallet') {
      setPalletCount((prev) => Math.max(0, prev - 1))
    }
    if (error) setError('')
  }

  const handleAddContainerFromSheet = () => {
    const nextIndex = countAssignedShelves(zones) + unassignedShelves.length + 1
    setUnassignedShelves((prev) => [
      ...prev,
      { id: generateId(), name: containerLabel(warehouseType, nextIndex) },
    ])
    setContainerCount((prev) => prev + 1)
    setPlacementEditOpen(false)
    if (error) setError('')
  }

  const handleAddPalletFromSheet = () => {
    const nextIndex = countAssignedPallets(zones) + unassignedPallets.length + 1
    setUnassignedPallets((prev) => [
      ...prev,
      { id: generateId(), name: `Паллета П-${nextIndex}` },
    ])
    setPalletCount((prev) => prev + 1)
    setPlacementEditOpen(false)
    if (error) setError('')
  }

  const handleRemoveUnassignedShelf = (containerId: string) => {
    setUnassignedShelves((prev) => prev.filter((container) => container.id !== containerId))
    setContainerCount((prev) => Math.max(0, prev - 1))
    if (error) setError('')
  }

  const handleRemoveUnassignedPallet = (containerId: string) => {
    setUnassignedPallets((prev) => prev.filter((container) => container.id !== containerId))
    setPalletCount((prev) => Math.max(0, prev - 1))
    if (error) setError('')
  }

  const handlePlaceContainerOnZone = (zoneId: string) => {
    const assignedShelves = countAssignedShelves(zones)
    const assignedPallets = countAssignedPallets(zones)
    const canPlaceShelf = assignedShelves < containerCount
    const canPlacePallet = warehouseType === 'shelves' && assignedPallets < palletCount

    if (!canPlaceShelf && !canPlacePallet) return

    const placePallet = warehouseType === 'shelves' && !canPlaceShelf && canPlacePallet

    if (placePallet) {
      const container =
        unassignedPallets[0] ??
        { id: generateId(), name: `Паллета П-${assignedPallets + 1}` }

      if (unassignedPallets[0]) {
        setUnassignedPallets((prev) => prev.slice(1))
      }

      setZones(
        zones.map((zone) =>
          zone.id === zoneId
            ? { ...zone, containers: [...zone.containers, container] }
            : zone,
        ),
      )
      if (error) setError('')
      return
    }

    const container =
      unassignedShelves[0] ??
      { id: generateId(), name: containerLabel(warehouseType, assignedShelves + 1) }

    if (unassignedShelves[0]) {
      setUnassignedShelves((prev) => prev.slice(1))
    }

    setZones(
      zones.map((zone) =>
        zone.id === zoneId ? { ...zone, containers: [...zone.containers, container] } : zone,
      ),
    )
    if (error) setError('')
  }

  const handleAddZoneFromSheet = () => {
    const nextZoneIndex = zones.length + 1
    setZones([
      ...zones,
      {
        id: generateId(),
        name: `Зона ${nextZoneIndex}`,
        containers: [],
      },
    ])
    if (error) setError('')
  }

  const handleRenameWarehouse = () => {
    setPlacementEditOpen(false)
    setPlacementRenameMode('warehouse')
    setPlacementRenameOpen(true)
  }

  const handleRenameContainer = () => {
    setPlacementEditOpen(false)
    setPlacementRenameMode('shelf')
    setPlacementRenameOpen(true)
  }

  const handleRenamePallet = () => {
    setPlacementEditOpen(false)
    setPlacementRenameMode('pallet')
    setPlacementRenameOpen(true)
  }

  const handleRenamePlacementItem = (zoneId: string, containerId: string, nextName: string) => {
    setZones(
      zones.map((zone) =>
        zone.id === zoneId
          ? {
              ...zone,
              containers: zone.containers.map((container) =>
                container.id === containerId ? { ...container, name: nextName } : container,
              ),
            }
          : zone,
      ),
    )
    if (error) setError('')
  }

  const handleRenameUnassignedItem = (containerId: string, nextName: string) => {
    if (placementRenameMode === 'pallet') {
      setUnassignedPallets((prev) =>
        prev.map((container) =>
          container.id === containerId ? { ...container, name: nextName } : container,
        ),
      )
    } else {
      setUnassignedShelves((prev) =>
        prev.map((container) =>
          container.id === containerId ? { ...container, name: nextName } : container,
        ),
      )
    }
    if (error) setError('')
  }

  const handleCloseRenameSheet = () => {
    setPlacementRenameOpen(false)
    setPlacementEditMode('rename')
    setPlacementEditOpen(true)
  }

  const handleQrBack = () => {
    setError('')
    setPlacementEditOpen(false)
    setPlacementRemoveOpen(false)
    setPlacementRenameOpen(false)
    placementSubmittingRef.current = false
    void resetDraftWarehouse()
    setStep(needsPlacement ? 3 : 1)
  }

  const handleFinish = async () => {
    if (placementSubmittingRef.current) return
    placementSubmittingRef.current = true
    setLoading(true)
    setError('')

    try {
      const warehouse = createdWarehouse ?? (await prepareQrStep())
      if (!warehouse) {
        setLoading(false)
        placementSubmittingRef.current = false
        return
      }

      completeWizard(warehouse)
    } catch {
      setError('Не удалось завершить создание склада')
      setLoading(false)
      placementSubmittingRef.current = false
    }
  }


  return (
    <MobileLayout>
      <PageTransition>
        <main
          className={cn(
            'flex min-h-dvh flex-1 flex-col px-page pt-8',
            step === 4 ? 'pb-page-export' : step === 1 || step === 3 ? 'pb-page-form' : 'pb-10',
          )}
        >
          {step === 1 && (
            <WarehouseCreateStepOne
              name={name}
              warehouseType={warehouseType}
              zoneCount={zoneCount}
              containerCount={containerCount}
              error={error}
              onNameChange={(value) => {
                setName(value)
                if (error) setError('')
              }}
              onWarehouseTypeChange={setWarehouseType}
              onZoneCountChange={setZoneCount}
              onContainerCountChange={setContainerCount}
              onBack={() => navigate(-1)}
            />
          )}

          {step === 3 && (
            <WarehouseCreateStepTwo
              name={name.trim()}
              type={warehouseType}
              containerCount={containerCount}
              palletCount={palletCount}
              zones={zones}
              error={error}
              editOpen={placementEditOpen}
              onBack={() => {
                setError('')
                setPlacementEditOpen(false)
                setPlacementRemoveOpen(false)
                setPlacementRenameOpen(false)
                setPalletCount(0)
                setUnassignedShelves([])
                setUnassignedPallets([])
                placementSubmittingRef.current = false
                setStep(1)
              }}
              onPlaceContainer={handlePlaceContainerOnZone}
              onZonesChange={(nextZones) => {
                setZones(nextZones)
                if (error) setError('')
              }}
            />
          )}

          {step === 4 && (
            <WarehouseCreateStepThree
              warehouseId={createdWarehouse?.id}
              warehouseName={name.trim()}
              type={warehouseType}
              containers={qrContainers}
              preparing={qrStepPreparing}
              prepareError={error}
              loading={loading}
              onBack={handleQrBack}
              onFinish={handleFinish}
            />
          )}
        </main>

        {step === 1 && (
          <div className={fixedContinueWrapClass} data-node-id="6:5534">
            <button
              type="button"
              onClick={handleStepOneContinue}
              disabled={loading}
              className={cn(fixedContinueButtonClass, 'disabled:opacity-50')}
              data-node-id="6:5535"
            >
              {loading ? 'Создание…' : 'Продолжить'}
            </button>
          </div>
        )}

        {step === 3 && (
          <>
            <WarehouseDetailActionBar
              variant="placement"
              editActive={placementEditOpen}
              onEdit={() => {
                setPlacementRemoveOpen(false)
                setPlacementRenameOpen(false)
                setPlacementEditMode('rename')
                setPlacementEditOpen(true)
              }}
              onRemove={() => {
                setPlacementEditOpen(false)
                setPlacementRenameOpen(false)
                setPlacementRemoveOpen(true)
              }}
              onAdd={() => {
                setPlacementRemoveOpen(false)
                setPlacementRenameOpen(false)
                setPlacementEditMode('add')
                setPlacementEditOpen(true)
              }}
            />

            <div
              className={fixedContinueWrapClass}
              data-node-id="177:1113"
            >
              <button
                type="button"
                onClick={handleStepPlacementContinue}
                disabled={
                  loading ||
                  (warehouseType === 'shelves'
                    ? zones.reduce(
                        (sum, zone) =>
                          sum +
                          zone.containers.filter((container) => !isPalletName(container.name))
                            .length,
                        0,
                      ) < containerCount ||
                      zones.reduce(
                        (sum, zone) =>
                          sum +
                          zone.containers.filter((container) => isPalletName(container.name))
                            .length,
                        0,
                      ) < palletCount
                    : countAssignedContainers(zones) < containerCount)
                }
                className={cn(
                  fixedContinueButtonClass,
                  'disabled:scale-100 disabled:bg-[#bcbcbc] disabled:opacity-100',
                )}
                data-node-id="177:1114"
              >
                <span data-node-id="177:1115">
                  {loading ? 'Создание…' : 'Продолжить'}
                </span>
              </button>
            </div>

            <WarehouseCreatePlacementEditSheet
              open={placementEditOpen}
              type={warehouseType}
              mode={placementEditMode}
              onClose={() => setPlacementEditOpen(false)}
              onAddZone={handleAddZoneFromSheet}
              onRenameWarehouse={handleRenameWarehouse}
              onRenameContainer={handleRenameContainer}
              onRenamePallet={handleRenamePallet}
              onAddContainer={handleAddContainerFromSheet}
              onAddPallet={handleAddPalletFromSheet}
            />

            <WarehouseCreatePlacementRemoveSheet
              open={placementRemoveOpen}
              type={warehouseType}
              zones={zones}
              unassignedShelves={unassignedShelves}
              unassignedPallets={unassignedPallets}
              onClose={() => setPlacementRemoveOpen(false)}
              onRemoveZone={handleRemoveZone}
              onRemoveContainer={handleRemoveContainerById}
              onRemoveUnassignedShelf={handleRemoveUnassignedShelf}
              onRemoveUnassignedPallet={handleRemoveUnassignedPallet}
            />
            <WarehouseCreatePlacementRenameSheet
              open={placementRenameOpen}
              mode={placementRenameMode}
              warehouseName={name.trim()}
              zones={zones}
              unassignedShelves={unassignedShelves}
              unassignedPallets={unassignedPallets}
              onClose={handleCloseRenameSheet}
              onRenameWarehouse={(nextName) => setName(nextName)}
              onRenameItem={handleRenamePlacementItem}
              onRenameUnassignedItem={handleRenameUnassignedItem}
            />
          </>
        )}
      </PageTransition>
    </MobileLayout>
  )
}
