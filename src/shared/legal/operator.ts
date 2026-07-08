/** Реквизиты оператора персональных данных (152-ФЗ). */
export const OPERATOR = {
  name: 'ООО "АКБ"',
  inn: '2315241885',
  ogrn: '1252300053686',
  email: 'inbox@a-warehouse.ru',
  address: 'край Краснодарский, г. Новороссийск, ул. Мира, д. 37, кв. 82',
  siteUrl: 'https://home.a-warehouse.ru',
  serviceName: 'Askald Home',
} as const

export type OperatorInfo = typeof OPERATOR
