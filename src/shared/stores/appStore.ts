import { create } from 'zustand'
import { persist } from 'zustand/middleware'

interface AppState {
  activeWarehouseId: string | null
  setActiveWarehouseId: (id: string | null) => void
  expandedZoneIdsByWarehouseId: Record<string, string[]>
  toggleExpandedZone: (warehouseId: string, zoneId: string) => void
  expandZone: (warehouseId: string, zoneId: string) => void
  expandedCellIdsByContainerId: Record<string, string[]>
  toggleExpandedCell: (containerId: string, cellId: string) => void
  expandCell: (containerId: string, cellId: string) => void
}

export const EMPTY_ZONE_IDS: string[] = []
export const EMPTY_CELL_IDS: string[] = []

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      activeWarehouseId: null,
      setActiveWarehouseId: (id) => set({ activeWarehouseId: id }),
      expandedZoneIdsByWarehouseId: {},
      toggleExpandedZone: (warehouseId, zoneId) =>
        set((state) => {
          const current = state.expandedZoneIdsByWarehouseId[warehouseId] ?? EMPTY_ZONE_IDS
          const next = current.includes(zoneId)
            ? current.filter((id) => id !== zoneId)
            : [...current, zoneId]
          return {
            expandedZoneIdsByWarehouseId: {
              ...state.expandedZoneIdsByWarehouseId,
              [warehouseId]: next,
            },
          }
        }),
      expandZone: (warehouseId, zoneId) =>
        set((state) => {
          const current = state.expandedZoneIdsByWarehouseId[warehouseId] ?? EMPTY_ZONE_IDS
          if (current.includes(zoneId)) return state
          return {
            expandedZoneIdsByWarehouseId: {
              ...state.expandedZoneIdsByWarehouseId,
              [warehouseId]: [...current, zoneId],
            },
          }
        }),
      expandedCellIdsByContainerId: {},
      toggleExpandedCell: (containerId, cellId) =>
        set((state) => {
          const current = state.expandedCellIdsByContainerId[containerId] ?? EMPTY_CELL_IDS
          const next = current.includes(cellId)
            ? current.filter((id) => id !== cellId)
            : [...current, cellId]
          return {
            expandedCellIdsByContainerId: {
              ...state.expandedCellIdsByContainerId,
              [containerId]: next,
            },
          }
        }),
      expandCell: (containerId, cellId) =>
        set((state) => {
          const current = state.expandedCellIdsByContainerId[containerId] ?? EMPTY_CELL_IDS
          if (current.includes(cellId)) return state
          return {
            expandedCellIdsByContainerId: {
              ...state.expandedCellIdsByContainerId,
              [containerId]: [...current, cellId],
            },
          }
        }),
    }),
    { name: 'askald-app' },
  ),
)
