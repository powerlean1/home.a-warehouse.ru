import { relations } from 'drizzle-orm'
import {
  bigint,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core'

export const oauthProviderEnum = pgEnum('oauth_provider', ['yandex', 'vk'])
export const warehouseTypeEnum = pgEnum('warehouse_type', ['shelves', 'boxes'])
export const containerTypeEnum = pgEnum('container_type', ['shelf', 'box'])

export const users = pgTable(
  'users',
  {
    id: text('id').primaryKey(),
    provider: oauthProviderEnum('provider').notNull(),
    providerUserId: text('provider_user_id').notNull(),
    name: text('name').notNull(),
    avatarUrl: text('avatar_url'),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' }).notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'string' }).notNull(),
  },
  (table) => [uniqueIndex('users_provider_uid_idx').on(table.provider, table.providerUserId)],
)

export const sessions = pgTable(
  'sessions',
  {
    id: text('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    expiresAt: bigint('expires_at', { mode: 'number' }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' }).notNull(),
  },
  (table) => [index('sessions_user_id_idx').on(table.userId)],
)

export const oauthPending = pgTable('oauth_pending', {
  state: text('state').primaryKey(),
  provider: oauthProviderEnum('provider').notNull(),
  codeVerifier: text('code_verifier').notNull(),
  returnTo: text('return_to').notNull(),
  deviceId: text('device_id'),
  expiresAt: bigint('expires_at', { mode: 'number' }).notNull(),
  createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' }).notNull(),
})

export const warehouses = pgTable(
  'warehouses',
  {
    id: text('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    type: warehouseTypeEnum('type').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' }).notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'string' }).notNull(),
  },
  (table) => [index('warehouses_user_id_idx').on(table.userId)],
)

export const zones = pgTable(
  'zones',
  {
    id: text('id').primaryKey(),
    warehouseId: text('warehouse_id')
      .notNull()
      .references(() => warehouses.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    order: integer('order').notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'string' }).notNull(),
  },
  (table) => [index('zones_warehouse_id_idx').on(table.warehouseId)],
)

export const shelves = pgTable(
  'shelves',
  {
    id: text('id').primaryKey(),
    zoneId: text('zone_id')
      .notNull()
      .references(() => zones.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    qrCode: text('qr_code'),
    unassignedLabel: text('unassigned_label'),
    order: integer('order').notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'string' }).notNull(),
  },
  (table) => [index('shelves_zone_id_idx').on(table.zoneId)],
)

export const boxes = pgTable(
  'boxes',
  {
    id: text('id').primaryKey(),
    zoneId: text('zone_id')
      .notNull()
      .references(() => zones.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    qrCode: text('qr_code'),
    label: text('label'),
    order: integer('order').notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'string' }).notNull(),
  },
  (table) => [index('boxes_zone_id_idx').on(table.zoneId)],
)

export const cells = pgTable(
  'cells',
  {
    id: text('id').primaryKey(),
    shelfId: text('shelf_id')
      .notNull()
      .references(() => shelves.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    order: integer('order').notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'string' }).notNull(),
  },
  (table) => [index('cells_shelf_id_idx').on(table.shelfId)],
)

export const items = pgTable(
  'items',
  {
    id: text('id').primaryKey(),
    parentId: text('parent_id').notNull(),
    parentType: containerTypeEnum('parent_type').notNull(),
    cellId: text('cell_id').references(() => cells.id, { onDelete: 'set null' }),
    name: text('name').notNull(),
    article: text('article'),
    quantity: integer('quantity').notNull(),
    unit: text('unit'),
    photo: text('photo'),
    notes: text('notes'),
    tags: jsonb('tags').$type<string[]>(),
    lowStockThreshold: integer('low_stock_threshold'),
    updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'string' }).notNull(),
  },
  (table) => [
    index('items_parent_id_idx').on(table.parentId),
    index('items_cell_id_idx').on(table.cellId),
  ],
)

export const photos = pgTable('photos', {
  id: text('id').primaryKey(),
  userId: text('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  s3Key: text('s3_key').notNull(),
  mimeType: text('mime_type').notNull(),
  size: integer('size').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' }).notNull(),
})

export const exportPhotoTokens = pgTable(
  'export_photo_tokens',
  {
    token: text('token').primaryKey(),
    photoId: text('photo_id').references(() => photos.id, { onDelete: 'cascade' }),
    sessionId: text('session_id')
      .notNull()
      .references(() => sessions.id, { onDelete: 'cascade' }),
    expiresAt: bigint('expires_at', { mode: 'number' }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' }).notNull(),
  },
  (table) => [index('export_photo_tokens_session_id_idx').on(table.sessionId)],
)

export const usersRelations = relations(users, ({ many }) => ({
  sessions: many(sessions),
  warehouses: many(warehouses),
  photos: many(photos),
}))

export const warehousesRelations = relations(warehouses, ({ many }) => ({
  zones: many(zones),
}))

export const zonesRelations = relations(zones, ({ one, many }) => ({
  warehouse: one(warehouses, {
    fields: [zones.warehouseId],
    references: [warehouses.id],
  }),
  shelves: many(shelves),
  boxes: many(boxes),
}))

export const shelvesRelations = relations(shelves, ({ one, many }) => ({
  zone: one(zones, { fields: [shelves.zoneId], references: [zones.id] }),
  cells: many(cells),
}))

export const boxesRelations = relations(boxes, ({ one }) => ({
  zone: one(zones, { fields: [boxes.zoneId], references: [zones.id] }),
}))

export const cellsRelations = relations(cells, ({ one }) => ({
  shelf: one(shelves, { fields: [cells.shelfId], references: [shelves.id] }),
}))
