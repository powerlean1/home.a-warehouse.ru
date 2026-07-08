import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import Dexie from 'dexie'
import { buildContainerQrPath } from '@/features/warehouse-qr/lib/containerQrUrl'
import { validateQrTarget } from './validateQrTarget'
import { createLocalRepositories } from '@/shared/api/local/LocalRepositories'
import { db } from '@/shared/api/local/db'

describe('validateQrTarget', () => {
  const repos = createLocalRepositories()

  beforeEach(async () => {
    await db.delete()
    await db.open()
  })

  afterEach(async () => {
    db.close()
    await Dexie.delete('AskaldHomeDB')
  })

  it('accepts a valid shelf QR target', async () => {
    const warehouse = await repos.warehouse.create({
      name: 'Home',
      type: 'shelves',
      zoneNames: ['Kitchen'],
    })
    const zones = await repos.zone.getByWarehouse(warehouse.id)
    const shelf = await repos.container.createShelf({ zoneId: zones[0].id, name: 'Стеллаж С-1' })

    const result = await validateQrTarget(repos, {
      type: 'container',
      warehouseId: warehouse.id,
      containerId: shelf.id,
    })

    expect(result).toEqual({ valid: true })
  })

  it('rejects unknown container id', async () => {
    const warehouse = await repos.warehouse.create({
      name: 'Home',
      type: 'boxes',
      zoneNames: ['Zone 1'],
    })

    const result = await validateQrTarget(repos, {
      type: 'container',
      warehouseId: warehouse.id,
      containerId: 'missing-container',
    })

    expect(result.valid).toBe(false)
  })

  it('rejects shelf QR on box warehouse', async () => {
    const warehouse = await repos.warehouse.create({
      name: 'Boxes',
      type: 'boxes',
      zoneNames: ['Zone 1'],
    })
    const shelfWarehouse = await repos.warehouse.create({
      name: 'Shelves',
      type: 'shelves',
      zoneNames: ['Zone 1'],
    })
    const shelfZones = await repos.zone.getByWarehouse(shelfWarehouse.id)
    const shelf = await repos.container.createShelf({
      zoneId: shelfZones[0].id,
      name: 'Стеллаж С-1',
    })

    const result = await validateQrTarget(repos, {
      type: 'container',
      warehouseId: warehouse.id,
      containerId: shelf.id,
    })

    expect(result.valid).toBe(false)
  })
})

describe('container qr attachment', () => {
  const repos = createLocalRepositories()

  beforeEach(async () => {
    await db.delete()
    await db.open()
  })

  afterEach(async () => {
    db.close()
    await Dexie.delete('AskaldHomeDB')
  })

  it('stores qrCode on created shelf and box', async () => {
    const warehouse = await repos.warehouse.create({
      name: 'Home',
      type: 'shelves',
      zoneNames: ['Kitchen'],
    })
    const zones = await repos.zone.getByWarehouse(warehouse.id)
    const shelf = await repos.container.createShelf({ zoneId: zones[0].id, name: 'Стеллаж С-1' })

    expect(shelf.qrCode).toBe(buildContainerQrPath(warehouse.id, shelf.id))

    const boxWarehouse = await repos.warehouse.create({
      name: 'Boxes',
      type: 'boxes',
      zoneNames: ['Storage'],
    })
    const boxZones = await repos.zone.getByWarehouse(boxWarehouse.id)
    const box = await repos.container.createBox({ zoneId: boxZones[0].id, name: 'Коробка С-1' })

    expect(box.qrCode).toBe(buildContainerQrPath(boxWarehouse.id, box.id))
  })
})
