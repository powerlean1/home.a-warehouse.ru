import { UNASSIGNED_CELL_ID } from '@/entities/cell'
import type { Repositories } from '@/shared/api/repositories/types'
import type { QrNavigationTarget } from './parseQrPayload'

export async function resolveQrLabel(
  repos: Pick<Repositories, 'warehouse' | 'container' | 'cell' | 'item'>,
  target: QrNavigationTarget,
): Promise<string> {
  if (target.type === 'item') {
    const item = await repos.item.getById(target.itemId)
    return item?.name ?? 'Товар'
  }

  const [warehouse, shelf, box] = await Promise.all([
    repos.warehouse.getById(target.warehouseId),
    repos.container.getShelfById(target.containerId),
    repos.container.getBoxById(target.containerId),
  ])

  const container = shelf ?? box
  if (!container) return 'Неизвестный контейнер'

  const parts = [warehouse?.name, container.name].filter(Boolean)

  if (target.cellId) {
    if (target.cellId === UNASSIGNED_CELL_ID) {
      parts.push(shelf?.unassignedLabel?.trim() || 'Без ячейки')
    } else {
      const cell = await repos.cell.getById(target.cellId)
      if (cell) parts.push(cell.name)
    }
  }

  if (target.itemId) {
    const item = await repos.item.getById(target.itemId)
    if (item) parts.push(item.name)
  }

  return parts.join(' / ')
}
