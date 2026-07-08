import { describe, expect, it } from 'vitest'

import {
  buildContainerPreviewFromPlacement,
  containerLabel,
  getWizardStepCount,
  isPalletContainerName,
  mergePlacementContainersWithCreated,
  placementMatchesCreated,
  resolveCreateMode,
  validateZoneNames,
  type SetupZone,
} from './types'



describe('resolveCreateMode', () => {

  it('зоны + стеллажи: расстановка', () => {

    expect(resolveCreateMode(2, 'shelves', 3)).toEqual({

      type: 'shelves',

      containerCount: 3,

      needsPlacement: true,

    })

  })



  it('зоны + коробки: расстановка', () => {

    expect(resolveCreateMode(3, 'boxes', 4)).toEqual({

      type: 'boxes',

      containerCount: 4,

      needsPlacement: true,

    })

  })



  it('без расстановки: только коробки без зон', () => {

    expect(resolveCreateMode(0, 'boxes', 2)).toEqual({

      type: 'boxes',

      containerCount: 2,

      needsPlacement: false,

    })

  })



  it('без расстановки: зоны без контейнеров', () => {

    expect(resolveCreateMode(2, 'shelves', 0)).toEqual({

      type: 'shelves',

      containerCount: 0,

      needsPlacement: false,

    })

  })

})



describe('containerLabel', () => {

  it('стеллажи: префикс С-', () => {

    expect(containerLabel('shelves', 1)).toBe('Стеллаж С-1')

  })



  it('коробки: префикс C-', () => {

    expect(containerLabel('boxes', 2)).toBe('Коробка С-2')

  })

})



describe('getWizardStepCount', () => {
  it('полный путь: расстановка + QR', () => {
    expect(getWizardStepCount(true, 4)).toBe(3)
  })

  it('только параметры', () => {
    expect(getWizardStepCount(false, 0)).toBe(1)
  })

  it('параметры и создание без расстановки', () => {
    expect(getWizardStepCount(false, 3)).toBe(2)
  })
})



describe('validateZoneNames', () => {

  const zones: SetupZone[] = [

    { id: '1', name: 'Электроника', containers: [] },

    { id: '2', name: 'Одежда', containers: [] },

  ]



  it('принимает уникальные названия', () => {

    expect(validateZoneNames(zones)).toBeNull()

  })



  it('отклоняет пустые названия', () => {

    expect(validateZoneNames([{ id: '1', name: '  ', containers: [] }])).toBe(

      'Введите название для каждой зоны',

    )

  })



  it('отклоняет дубликаты', () => {

    expect(

      validateZoneNames([

        { id: '1', name: 'Зона', containers: [] },

        { id: '2', name: 'зона', containers: [] },

      ]),

    ).toBe('Названия зон должны быть уникальными')

  })

})

describe('isPalletContainerName', () => {
  it('распознаёт стандартное имя паллеты', () => {
    expect(isPalletContainerName('Паллета П-1')).toBe(true)
  })

  it('распознаёт переименованную паллету', () => {
    expect(isPalletContainerName('Паллета 1')).toBe(true)
  })

  it('не путает стеллаж с паллетой', () => {
    expect(isPalletContainerName('Стеллаж С-1')).toBe(false)
  })
})

describe('mergePlacementContainersWithCreated', () => {
  it('подставляет созданные QR-данные для паллеты из расстановки', () => {
    const preview = [
      {
        id: 'setup-shelf',
        name: 'Стеллаж С-1',
        zoneName: 'Зона 1',
      },
      {
        id: 'setup-pallet',
        name: 'Паллета П-1',
        zoneName: 'Зона 1',
      },
    ]
    const created = [
      {
        id: 'db-shelf',
        setupId: 'setup-shelf',
        name: 'Стеллаж С-1',
        zoneName: 'Зона 1',
        qrCode: '/warehouses/wh/containers/db-shelf',
      },
      {
        id: 'db-pallet',
        setupId: 'setup-pallet',
        name: 'Паллета П-1',
        zoneName: 'Зона 1',
        qrCode: '/warehouses/wh/containers/db-pallet',
      },
    ]

    expect(mergePlacementContainersWithCreated(preview, created)).toEqual(created)
  })

  it('показывает новую паллету из расстановки до синхронизации склада', () => {
    const zones: SetupZone[] = [
      {
        id: 'zone-1',
        name: 'Зона 1',
        containers: [
          { id: 'setup-shelf', name: 'Стеллаж С-1' },
          { id: 'setup-pallet', name: 'Паллета П-1' },
        ],
      },
    ]
    const preview = buildContainerPreviewFromPlacement(zones, 'shelves', 1, true)
    const created = [
      {
        id: 'db-shelf',
        setupId: 'setup-shelf',
        name: 'Стеллаж С-1',
        zoneName: 'Зона 1',
        qrCode: '/warehouses/wh/containers/db-shelf',
      },
    ]

    expect(mergePlacementContainersWithCreated(preview, created)).toEqual([
      created[0],
      {
        id: 'setup-pallet',
        name: 'Паллета П-1',
        zoneName: 'Зона 1',
      },
    ])
    expect(placementMatchesCreated(zones, created)).toBe(false)
  })
})


