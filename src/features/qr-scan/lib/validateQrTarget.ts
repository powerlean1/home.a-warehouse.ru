import type { Repositories } from '@/shared/api/repositories/types'
import type { QrNavigationTarget } from './parseQrPayload'

export type QrValidationResult =
  | { valid: true }
  | { valid: false; error: string }

export async function validateQrTarget(
  repos: Pick<Repositories, 'warehouse' | 'zone' | 'container' | 'item' | 'cell'>,
  target: QrNavigationTarget,
): Promise<QrValidationResult> {
  if (target.type === 'item') {
    const item = await repos.item.getById(target.itemId)
    if (!item) {
      return { valid: false, error: 'Товар не найден. Возможно, QR-код устарел.' }
    }

    return { valid: true }
  }

  const warehouse = await repos.warehouse.getById(target.warehouseId)
  if (!warehouse) {
    return { valid: false, error: 'Склад не найден. Возможно, QR-код устарел.' }
  }

  const [shelf, box] = await Promise.all([
    repos.container.getShelfById(target.containerId),
    repos.container.getBoxById(target.containerId),
  ])
  const container = shelf ?? box

  if (!container) {
    return { valid: false, error: 'Стеллаж или коробка не найдены. Возможно, QR-код устарел.' }
  }

  const zone = await repos.zone.getById(container.zoneId)
  if (!zone || zone.warehouseId !== target.warehouseId) {
    return { valid: false, error: 'QR-код не соответствует этому складу.' }
  }

  if (warehouse.type === 'shelves' && !shelf) {
    return { valid: false, error: 'Этот QR-код относится к коробке, а склад со стеллажами.' }
  }

  if (warehouse.type === 'boxes' && !box) {
    return { valid: false, error: 'Этот QR-код относится к стеллажу, а склад с коробками.' }
  }

  if (target.cellId) {
    const cell = await repos.cell.getById(target.cellId)
    if (!cell || cell.shelfId !== target.containerId) {
      return { valid: false, error: 'Ячейка не найдена. Возможно, QR-код устарел.' }
    }
  }

  if (target.itemId) {
    const item = await repos.item.getById(target.itemId)
    if (!item || item.parentId !== target.containerId) {
      return { valid: false, error: 'Товар не найден. Возможно, QR-код устарел.' }
    }
  }

  return { valid: true }
}
