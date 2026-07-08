import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import Dexie from 'dexie'
import { createLocalRepositories } from './LocalRepositories'
import { db } from './db'

describe('LocalRepositories', () => {
  const repos = createLocalRepositories()

  beforeEach(async () => {
    await db.delete()
    await db.open()
  })

  afterEach(async () => {
    db.close()
    await Dexie.delete('AskaldHomeDB')
  })

  it('creates warehouse with zones', async () => {
    const warehouse = await repos.warehouse.create({
      name: 'Home',
      type: 'shelves',
      zoneNames: ['Kitchen', 'Garage'],
    })

    const zones = await repos.zone.getByWarehouse(warehouse.id)
    expect(zones).toHaveLength(2)
    expect(zones.map((z) => z.name)).toEqual(['Kitchen', 'Garage'])
  })

  it('cascades delete for warehouse', async () => {
    const warehouse = await repos.warehouse.create({
      name: 'Home',
      type: 'boxes',
      zoneNames: ['Zone 1'],
    })
    const zones = await repos.zone.getByWarehouse(warehouse.id)
    const box = await repos.container.createBox({
      zoneId: zones[0].id,
      name: 'Box A',
    })
    await repos.item.create({
      parentId: box.id,
      parentType: 'box',
      name: 'Hammer',
      quantity: 1,
    })

    await repos.warehouse.delete(warehouse.id)

    expect(await db.warehouses.count()).toBe(0)
    expect(await db.zones.count()).toBe(0)
    expect(await db.boxes.count()).toBe(0)
    expect(await db.items.count()).toBe(0)
  })

  it('returns item counts by parent ids', async () => {
    const warehouse = await repos.warehouse.create({
      name: 'Home',
      type: 'boxes',
      zoneNames: ['Zone 1'],
    })
    const zones = await repos.zone.getByWarehouse(warehouse.id)
    const boxA = await repos.container.createBox({ zoneId: zones[0].id, name: 'A' })
    const boxB = await repos.container.createBox({ zoneId: zones[0].id, name: 'B' })

    await repos.item.create({ parentId: boxA.id, parentType: 'box', name: 'Item 1', quantity: 1 })
    await repos.item.create({ parentId: boxA.id, parentType: 'box', name: 'Item 2', quantity: 1 })
    await repos.item.create({ parentId: boxB.id, parentType: 'box', name: 'Item 3', quantity: 1 })

    const counts = await repos.item.getCountsByParentIds([boxA.id, boxB.id])
    expect(counts[boxA.id]).toBe(2)
    expect(counts[boxB.id]).toBe(1)
  })

  it('exports warehouse data through repository', async () => {
    const warehouse = await repos.warehouse.create({
      name: 'Export Test',
      type: 'boxes',
      zoneNames: ['Z1'],
    })

    const data = await repos.warehouse.exportData(warehouse.id)
    expect(data?.warehouse.name).toBe('Export Test')
    expect(data?.zones).toHaveLength(1)
  })
})
