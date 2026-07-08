import { generateId, nowIso } from '@/shared/lib/id'
import { db } from '@/shared/api/local/db'

export const DEFAULT_WAREHOUSE_NAME = 'Хранилище'

export async function ensureDefaultWarehouse(): Promise<void> {
  await db.transaction('rw', db.warehouses, async () => {
    const count = await db.warehouses.count()
    if (count > 0) return

    const now = nowIso()
    await db.warehouses.add({
      id: generateId(),
      name: DEFAULT_WAREHOUSE_NAME,
      type: 'shelves',
      createdAt: now,
      updatedAt: now,
      syncStatus: 'local',
    })
  })
}
