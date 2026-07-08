import type { WarehouseStats } from '@/shared/api/repositories/types'

export interface HomeStats extends WarehouseStats {
  warehouseName: string
  warehouseType: string
}

export function buildHomeStats(
  stats: WarehouseStats,
  warehouseName: string,
  warehouseType: string,
): HomeStats {
  return {
    ...stats,
    warehouseName,
    warehouseType,
  }
}
