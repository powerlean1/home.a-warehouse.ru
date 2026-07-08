import { db } from '@/shared/api/local/db'
import { generateId, nowIso } from '@/shared/lib/id'
import {
  decryptBackupPayload,
  isEncryptedBackupEnvelope,
} from '@/shared/security/backupCrypto'
import { sanitizeName } from '@/shared/security/validateText'
import type { ItemPhoto } from '@/entities/photo'
import type { PlainWarehouseBackupV1, WarehouseBackupData } from './backupTypes'
import { isPlainWarehouseBackupV1, validateWarehouseBackupData } from './backupTypes'

export interface ImportWarehouseBackupResult {
  warehouseId: string
  warehouseName: string
}

function base64ToBlob(dataBase64: string, mimeType: string): Blob {
  const binary = atob(dataBase64)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i)
  }
  return new Blob([bytes], { type: mimeType })
}

async function resolveUniqueWarehouseName(name: string): Promise<string> {
  const existing = await db.warehouses.toArray()
  const names = new Set(existing.map((warehouse) => warehouse.name))
  if (!names.has(name)) return name

  const firstCopy = `${name} (копия)`
  if (!names.has(firstCopy)) return firstCopy

  let index = 2
  while (names.has(`${name} (копия ${index})`)) {
    index += 1
  }
  return `${name} (копия ${index})`
}

function remapBackupData(
  data: WarehouseBackupData,
  warehouseName: string,
): WarehouseBackupData & { photoRecords: ItemPhoto[] } {
  const now = nowIso()
  const warehouseId = generateId()
  const zoneIdMap = new Map<string, string>()
  const shelfIdMap = new Map<string, string>()
  const boxIdMap = new Map<string, string>()
  const cellIdMap = new Map<string, string>()
  const itemIdMap = new Map<string, string>()
  const photoIdMap = new Map<string, string>()

  for (const photo of data.photos ?? []) {
    photoIdMap.set(photo.id, generateId())
  }

  const warehouse = {
    ...data.warehouse,
    id: warehouseId,
    name: warehouseName,
    updatedAt: now,
    syncStatus: 'local' as const,
  }

  const zones = data.zones.map((zone) => {
    const id = generateId()
    zoneIdMap.set(zone.id, id)
    return {
      ...zone,
      id,
      warehouseId,
      updatedAt: now,
      syncStatus: 'local' as const,
    }
  })

  const shelves = data.shelves.map((shelf) => {
    const id = generateId()
    shelfIdMap.set(shelf.id, id)
    const zoneId = zoneIdMap.get(shelf.zoneId)
    if (!zoneId) throw new Error('Некорректная структура backup: зона стеллажа не найдена')
    return {
      ...shelf,
      id,
      zoneId,
      qrCode: shelf.qrCode
        ? `/warehouses/${warehouseId}/containers/${id}`
        : shelf.qrCode,
      updatedAt: now,
      syncStatus: 'local' as const,
    }
  })

  const boxes = data.boxes.map((box) => {
    const id = generateId()
    boxIdMap.set(box.id, id)
    const zoneId = zoneIdMap.get(box.zoneId)
    if (!zoneId) throw new Error('Некорректная структура backup: зона коробки не найдена')
    return {
      ...box,
      id,
      zoneId,
      qrCode: box.qrCode ? `/warehouses/${warehouseId}/containers/${id}` : box.qrCode,
      updatedAt: now,
      syncStatus: 'local' as const,
    }
  })

  const cells = data.cells.map((cell) => {
    const id = generateId()
    cellIdMap.set(cell.id, id)
    const shelfId = shelfIdMap.get(cell.shelfId)
    if (!shelfId) throw new Error('Некорректная структура backup: стеллаж ячейки не найден')
    return {
      ...cell,
      id,
      shelfId,
      updatedAt: now,
      syncStatus: 'local' as const,
    }
  })

  const items = data.items.map((item) => {
    const id = generateId()
    itemIdMap.set(item.id, id)
    const parentId = shelfIdMap.get(item.parentId) ?? boxIdMap.get(item.parentId)
    if (!parentId) throw new Error('Некорректная структура backup: контейнер товара не найден')

    const cellId = item.cellId ? cellIdMap.get(item.cellId) : undefined
    const photo = item.photo && photoIdMap.has(item.photo) ? photoIdMap.get(item.photo) : item.photo

    return {
      ...item,
      id,
      parentId,
      cellId,
      photo,
      updatedAt: now,
      syncStatus: 'local' as const,
    }
  })

  const photoRecords: ItemPhoto[] = (data.photos ?? []).map((photo) => {
    const id = photoIdMap.get(photo.id)
    if (!id) throw new Error('Некорректная структура backup: фото без id')
    return {
      id,
      blob: base64ToBlob(photo.dataBase64, photo.mimeType),
      mimeType: photo.mimeType,
      createdAt: photo.createdAt || now,
    }
  })

  return {
    warehouse,
    zones,
    shelves,
    boxes,
    cells,
    items,
    photos: data.photos ?? [],
    photoRecords,
  }
}

async function persistBackupData(data: WarehouseBackupData): Promise<ImportWarehouseBackupResult> {
  validateWarehouseBackupData(data)

  const warehouseName = await resolveUniqueWarehouseName(sanitizeName(data.warehouse.name))
  const remapped = remapBackupData(data, warehouseName)

  await db.transaction(
    'rw',
    [db.warehouses, db.zones, db.shelves, db.boxes, db.cells, db.items, db.photos],
    async () => {
      await db.warehouses.add(remapped.warehouse)
      if (remapped.zones.length) await db.zones.bulkAdd(remapped.zones)
      if (remapped.shelves.length) await db.shelves.bulkAdd(remapped.shelves)
      if (remapped.boxes.length) await db.boxes.bulkAdd(remapped.boxes)
      if (remapped.cells.length) await db.cells.bulkAdd(remapped.cells)
      if (remapped.photoRecords.length) await db.photos.bulkAdd(remapped.photoRecords)
      if (remapped.items.length) await db.items.bulkAdd(remapped.items)
    },
  )

  return {
    warehouseId: remapped.warehouse.id,
    warehouseName: remapped.warehouse.name,
  }
}

function normalizeLegacyBackupData(data: WarehouseBackupData): WarehouseBackupData {
  return {
    ...data,
    photos: data.photos ?? [],
    shelves: data.shelves ?? [],
    boxes: data.boxes ?? [],
    cells: data.cells ?? [],
  }
}

export async function parseBackupFileContent(
  rawText: string,
  password?: string,
): Promise<PlainWarehouseBackupV1> {
  let parsed: unknown
  try {
    parsed = JSON.parse(rawText)
  } catch {
    throw new Error('Файл backup повреждён или имеет неверный формат')
  }

  if (isEncryptedBackupEnvelope(parsed)) {
    if (!password?.trim()) {
      throw new Error('Для этого backup требуется пароль')
    }
    const decrypted = await decryptBackupPayload(parsed, password)
    parsed = JSON.parse(decrypted)
  }

  if (!isPlainWarehouseBackupV1(parsed)) {
    throw new Error('Неподдерживаемый формат backup')
  }

  return {
    ...parsed,
    data: normalizeLegacyBackupData(parsed.data),
  }
}

export async function importWarehouseBackup(
  rawText: string,
  password?: string,
): Promise<ImportWarehouseBackupResult> {
  const backup = await parseBackupFileContent(rawText, password)
  return persistBackupData(backup.data)
}
