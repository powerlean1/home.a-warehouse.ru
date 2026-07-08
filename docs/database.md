# База данных

Справочник по хранению данных в Askald Home: схема IndexedDB, модели, репозитории, миграции, фото и экспорт.

См. также: [Навигация](./navigation.md), [Code Review](./code-review.md).

---

## 1. Обзор

**Технология:** [Dexie](https://dexie.org/) 4.x — TypeScript-обёртка над браузерным **IndexedDB**.

| Параметр | Значение |
|----------|----------|
| Имя БД | `AskaldHomeDB` |
| Текущая версия схемы | **5** |
| Режим | Offline-first, данные только в браузере |
| Файл подключения | [`src/shared/api/local/db.ts`](../src/shared/api/local/db.ts) |

Приложение не использует SQLite, Realm, Firebase или серверную БД для складских данных. Удалённый API (`VITE_DATA_SOURCE=api`) — заглушка, не реализован.

**Тестирование:** полифилл `fake-indexeddb` в `src/test/setup.ts`; изоляция — `Dexie.delete('AskaldHomeDB')` перед тестами.

---

## 2. Архитектура слоёв

```mermaid
flowchart TD
  UI[React Pages / Widgets / Hooks]
  Ctx[RepositoriesContext]
  Repos[LocalRepositories]
  PhotoSvc[photoService]
  TokenSvc[exportPhotoTokenService]
  Export[collectWarehouseExportData]
  Dexie[db AskaldHomeDB]
  IDB[(IndexedDB)]

  UI --> Ctx
  Ctx --> Repos
  UI --> PhotoSvc
  UI --> TokenSvc
  Repos --> Dexie
  PhotoSvc --> Dexie
  TokenSvc --> Dexie
  Export --> Dexie
  Dexie --> IDB
```

| Слой | Путь | Роль |
|------|------|------|
| Dexie instance | `shared/api/local/db.ts` | Схема, миграции, типизированные таблицы |
| Repositories | `shared/api/local/LocalRepositories.ts` | CRUD, каскады, статистика |
| Интерфейсы | `shared/api/repositories/types.ts` | Контракты `IWarehouseRepository`, … |
| Фабрика | `shared/api/index.ts` | `local` vs `api` по `VITE_DATA_SOURCE` |
| React context | `shared/hooks/useRepositories.ts` | `useWarehouseRepo()`, … |
| Boot | `app/providers/DataProvider.tsx` | `ensureDefaultWarehouse` + loader |
| Фото | `shared/api/local/photoService.ts` | Blob в `photos`, urlCache |
| Export tokens | `shared/api/local/exportPhotoTokenService.ts` | TTL-токены для Excel |
| Backup/export | `features/warehouse-export/` | Прямые чтения Dexie + JSON/XLSX |

**Правило:** UI не обращается к `db` напрямую, кроме export/photo-сервисов.

---

## 3. Схема и ER-диаграмма

```mermaid
erDiagram
    Warehouse ||--o{ Zone : "warehouseId"
    Zone ||--o{ Shelf : "zoneId"
    Zone ||--o{ Box : "zoneId"
    Shelf ||--o{ Cell : "shelfId"
    Shelf ||--o{ Item : "parentId parentType=shelf"
    Box ||--o{ Item : "parentId parentType=box"
    Cell ||--o{ Item : "cellId optional"
    Item }o--o| ItemPhoto : "photo ref id"
    ExportPhotoToken }o--o| ItemPhoto : "photoId"
```

**Тип склада** (`Warehouse.type`) определяет структуру:
- `shelves` — зоны → стеллажи → ячейки → товары
- `boxes` — зоны → коробки → товары (без ячеек)

Стеллажи и коробки — **отдельные object stores** (`shelves`, `boxes`). Полиморфизм товара — через `Item.parentType` (`'shelf' | 'box'`).

---

## 4. Object stores и индексы

Определение в `db.version(5).stores({ ... })`:

| Store | Primary key | Индексированные поля |
|-------|-------------|----------------------|
| `warehouses` | `id` | `type`, `updatedAt`, `createdAt` |
| `zones` | `id` | `warehouseId`, `order` |
| `shelves` | `id` | `zoneId`, `order` |
| `boxes` | `id` | `zoneId`, `order` |
| `cells` | `id` | `shelfId`, `order` |
| `items` | `id` | `parentId`, `parentType`, `cellId`, `updatedAt` |
| `photos` | `id` | `createdAt` |
| `exportPhotoTokens` | `token` | `sessionId`, `expiresAt`, `createdAt` |

**Внешние ключи не enforced** — связи и каскады реализованы в коде репозиториев.

---

## 5. Модели сущностей

### Warehouse

**Файл:** [`src/entities/warehouse/model/types.ts`](../src/entities/warehouse/model/types.ts)

| Поле | Тип | Описание |
|------|-----|----------|
| `id` | `string` | UUID |
| `name` | `string` | Название склада |
| `type` | `'shelves' \| 'boxes'` | Тип структуры |
| `createdAt`, `updatedAt` | `string` | ISO timestamp |
| `syncStatus` | `'local' \| 'synced' \| 'conflict'` | Заготовка под синхронизацию |

### Zone

**Файл:** [`src/entities/zone/model/types.ts`](../src/entities/zone/model/types.ts)

`id`, `warehouseId`, `name`, `order`, `updatedAt`, `syncStatus`

### Shelf / Box

**Файл:** [`src/entities/container/model/types.ts`](../src/entities/container/model/types.ts)

| Поле | Shelf | Box |
|------|-------|-----|
| `zoneId` | да | да |
| `name` | да | да |
| `qrCode` | опционально | опционально |
| `unassignedLabel` | да | — |
| `label` | — | опционально |
| `order`, `updatedAt`, `syncStatus` | да | да |

### Cell

**Файл:** [`src/entities/cell/model/types.ts`](../src/entities/cell/model/types.ts)

`id`, `shelfId`, `name`, `order`, `updatedAt`, `syncStatus` — только для стеллажей.

### Item

**Файл:** [`src/entities/item/model/types.ts`](../src/entities/item/model/types.ts)

| Поле | Тип | Описание |
|------|-----|----------|
| `parentId` | `string` | ID стеллажа или коробки |
| `parentType` | `'shelf' \| 'box'` | Тип контейнера |
| `cellId` | `string?` | Ячейка (только shelf) |
| `name` | `string` | Название |
| `article`, `unit`, `notes`, `tags` | опционально | Метаданные |
| `quantity` | `number` | Количество |
| `photo` | `string?` | ID в `photos` или legacy `data:` URL |
| `lowStockThreshold` | `number?` | Порог «мало на складе» |
| `updatedAt`, `syncStatus` | | |

### ItemPhoto

**Файл:** [`src/entities/photo/model/types.ts`](../src/entities/photo/model/types.ts)

`id`, `blob`, `mimeType`, `createdAt`

### ExportPhotoToken

**Файл:** [`src/entities/export-photo-token/model/types.ts`](../src/entities/export-photo-token/model/types.ts)

`token`, `photoId?`, `inlineData?`, `sessionId`, `expiresAt` (unix ms), `createdAt`

---

## 6. Миграции (v1–v5)

Все миграции в [`db.ts`](../src/shared/api/local/db.ts). SQL-файлов нет — Dexie управляет версиями.

| Версия | Изменения |
|--------|-----------|
| **v1** | `warehouses`, `zones`, `shelves`, `boxes`, `items` |
| **v2** | + `cells`; индекс `cellId` на `items` |
| **v3** | + `photos` |
| **v4** | Data migration: backfill `qrCode` на существующих shelves/boxes → `/warehouses/{warehouseId}/containers/{id}` |
| **v5** | + `exportPhotoTokens` |

### Добавление новой миграции

1. Увеличить номер версии: `db.version(6).stores({ ... })`.
2. При изменении только индексов — достаточно `.stores()`.
3. При преобразовании данных — добавить `.upgrade(async (tx) => { ... })`.
4. Обновить интерфейс `AskaldDB` при новых таблицах.
5. Обновить этот документ и тесты.

---

## 7. Repository interfaces и реализации

### Интерфейсы

[`src/shared/api/repositories/types.ts`](../src/shared/api/repositories/types.ts):

| Интерфейс | Методы |
|-----------|--------|
| `IWarehouseRepository` | `getAll`, `getById`, `create`, `update`, `delete`, `getStats`, `exportData` |
| `IZoneRepository` | `getByWarehouse`, `getById`, `create`, `delete` |
| `IContainerRepository` | shelves/boxes CRUD по зонам |
| `ICellRepository` | `getByShelf`, `getById`, `create`, `update`, `delete` |
| `IItemRepository` | `getByParent`, `getById`, `create`, `update`, `delete`, `getAllByWarehouse`, `getCountsByParentIds` |

### Реализации

[`LocalRepositories.ts`](../src/shared/api/local/LocalRepositories.ts) — классы `LocalWarehouseRepository`, `LocalZoneRepository`, `LocalContainerRepository`, `LocalCellRepository`, `LocalItemRepository`.

Фабрика:

```typescript
// shared/api/index.ts
const source = import.meta.env.VITE_DATA_SOURCE ?? 'local'
```

`createApiRepositories()` бросает ошибку — API не настроен.

### React-хуки

```typescript
useWarehouseRepo()
useZoneRepo()
useContainerRepo()
useCellRepo()
useItemRepo()
```

Провайдер: `DataProvider` → `RepositoriesContext`.

---

## 8. Boot sequence

```mermaid
sequenceDiagram
  participant App
  participant DP as DataProvider
  participant EDW as ensureDefaultWarehouse
  participant DB as db

  App->>DP: mount
  DP->>EDW: ensureDefaultWarehouse()
  EDW->>DB: warehouses.count()
  alt count === 0
    EDW->>DB: warehouses.add("Хранилище")
  end
  EDW-->>DP: done
  DP->>App: RepositoriesContext + children
```

1. `DataProvider` показывает spinner, пока не завершится `ensureDefaultWarehouse()`.
2. Если складов нет — создаётся «Хранилище» (`type: 'shelves'`).
3. Repositories доступны через context.

**Файлы:** `DataProvider.tsx`, `ensureDefaultWarehouse.ts`.

---

## 9. CRUD и каскадные удаления

### Создание

| Сущность | Метод | Особенности |
|----------|-------|-------------|
| Warehouse | `create(dto)` | Транзакция: warehouse + optional `zones.bulkAdd` |
| Zone | `create(dto)` | `order = existing.length` |
| Shelf/Box | `createShelf/Box` | Авто `qrCode` через `buildContainerQrPath` |
| Cell | `create(dto)` | `order` по shelf |
| Item | `create(dto)` | `syncStatus: 'local'` |

ID: `crypto.randomUUID()` через `generateId()`. Timestamps: `nowIso()`.

### Чтение (типичные запросы)

```typescript
db.warehouses.orderBy('createdAt').reverse().toArray()
db.zones.where('warehouseId').equals(id).sortBy('order')
db.shelves.where('zoneId').equals(zoneId).sortBy('order')
db.items.where('parentId').anyOf(parentIds).toArray()
db.items.where('parentId').equals(containerId).toArray()
```

### Обновление

- Warehouse, Item, Shelf, Cell — обновляют `syncStatus: 'local'`.

### Удаление (каскады)

| Удаление | Каскад |
|----------|--------|
| **Warehouse** | zones → shelves/boxes → cells → items → photos (транзакция) |
| **Zone** | shelves/boxes → cells → items → photos |
| **Shelf** | cells → items → photos |
| **Box** | items → photos |
| **Cell** | `items.cellId = undefined`, затем delete cell |
| **Item** | delete photo ref, затем delete item |

Все каскады — явные транзакции `db.transaction('rw', [...], async () => {})`.

---

## 10. Фото

### Хранение

- **Новые фото:** `File` → `photos.add({ blob, mimeType })` → `Item.photo = photoId`.
- **Legacy:** `Item.photo` может быть `data:` URL (без записи в `photos`).
- **Лимит размера:** отсутствует — фото любого размера сохраняются в IndexedDB без ограничений.

### photoService

**Файл:** [`src/shared/api/local/photoService.ts`](../src/shared/api/local/photoService.ts)

| Функция | Назначение |
|---------|------------|
| `saveItemPhoto(file)` | Сохранить Blob, вернуть id |
| `getItemPhotoUrl(photoRef)` | Object URL с in-memory кэшем |
| `deleteItemPhoto(photoRef)` | Revoke URL + delete из `photos` |
| `revokeItemPhotoUrl(photoRef)` | Только revoke кэша |
| `resolvePhotoForExport(photoRef)` | data URL для экспорта |

При `itemRepo.update` со сменой фото — старое удаляется через `deleteItemPhoto`.

### urlCache

`Map<string, string>` в памяти с LRU-ограничением (50 записей). Старые object URL revoke при вытеснении. Компоненты с фото используют `useItemPhotoUrl` — revoke при unmount.

---

## 11. Export photo tokens

**Файл:** [`exportPhotoTokenService.ts`](../src/shared/api/local/exportPhotoTokenService.ts)

| Параметр | Значение |
|----------|----------|
| TTL | 30 дней |
| Store | `exportPhotoTokens` |
| URL | `{origin}/export/photos/{token}` |

**Создание** (`createExportPhotoToken`):
- Legacy `data:` мигрируется в таблицу `photos`, в токене только `photoId`
- `sessionId` хранится для отзыва при logout (не передаётся в URL)

**Проверка** (`resolveExportPhoto`):
1. Токен существует
2. `expiresAt > Date.now()`
3. Загрузка blob из `photos`

**Очистка:** `purgeExpiredExportPhotoTokens()` при старте и при создании; `revokeExportPhotoTokensBySessionId()` при logout.

Страница: [`ExportPhotoPage`](../src/pages/ExportPhotoPage/ExportPhotoPage.tsx) — см. [navigation.md](./navigation.md).

---

## 12. Экспорт склада и backup

### collectWarehouseExportData

**Файл:** `features/warehouse-export/lib/collectWarehouseExportData.ts`

Прямое чтение из Dexie: warehouse → zones → shelves/boxes → cells → items.

### Форматы

| Формат | Функция | Описание |
|--------|---------|----------|
| Excel `.xlsx` | `downloadWarehouseExcel` | Строки через `buildExcelRows`; фото — ссылки с токенами |
| JSON `.askald-backup` | `downloadWarehouseBackup` | Сериализация дерева склада |

Экспорт не дампит raw IndexedDB — только логическую структуру.

---

## 13. Zustand vs IndexedDB

| Хранилище | Библиотека | Ключ persist | Данные |
|-----------|------------|--------------|--------|
| IndexedDB | Dexie | `AskaldHomeDB` | Склады, зоны, контейнеры, ячейки, товары, фото, токены |
| localStorage | Zustand | `askald-auth` | Сессия (`sessionId`, …) |
| localStorage | Zustand | `askald-app` | `activeWarehouseId`, expanded zones/cells |
| localStorage | Zustand | `askald-user` | Профиль пользователя |

**User** не хранится в Dexie — только в `useUserStore`.

Auth и UI-preferences переживают перезагрузку страницы. Складские данные — в IndexedDB (отдельно от localStorage).

---

## 14. Паттерны запросов Dexie

### Базовые операции

```typescript
await db.warehouses.get(id)
await db.warehouses.add(record)
await db.warehouses.put(record)
await db.warehouses.delete(id)
```

### Индексированные запросы

```typescript
db.zones.where('warehouseId').equals(id).sortBy('order')
db.items.where('parentId').anyOf(parentIds).toArray()
db.warehouses.orderBy('createdAt').reverse().toArray()
```

### Bulk и partial update

```typescript
await db.zones.bulkAdd(zones)
await db.items.bulkDelete(ids)
await db.items.update(item.id, { cellId: undefined })
```

### Транзакции

```typescript
await db.transaction('rw', [db.warehouses, db.zones, db.shelves, ...], async () => {
  // атомарные операции
})
```

### Реактивные подписки

Хук `useLiveQuery` (`shared/hooks/useLiveQuery.ts`) оборачивает `db.liveQuery` и используется в:
- `useHomeData` — список складов и структура зон
- `useWarehouseDetail` — детали склада
- `useContainerDetail` — содержимое контейнера

### Чего нет в проекте
- SQL-запросы.
- Серверная синхронизация (`syncStatus` подготовлен, логики нет).

---

## 15. Тестирование

| Модуль | Файл |
|--------|------|
| LocalRepositories | `shared/api/local/LocalRepositories.test.ts` |
| photoService | `shared/api/local/photoService.test.ts` |
| exportPhotoTokenService | `shared/api/local/exportPhotoTokenService.test.ts` |
| buildExportRows | `features/warehouse-export/lib/buildExportRows.test.ts` |

**Setup:** `fake-indexeddb` в `src/test/setup.ts`.

**Изоляция:**

```typescript
await Dexie.delete('AskaldHomeDB')
await db.open()
```

---

## 16. Чеклист: новая сущность

1. Типы в `src/entities/<name>/model/types.ts`.
2. Добавить таблицу в `AskaldDB` и новую `db.version(N)`.
3. Методы в `Local*Repository` + интерфейс в `types.ts`.
4. Хук в `useRepositories.ts` (если новый repo).
5. Unit-тесты с `fake-indexeddb`.
6. Обновить [navigation.md](./navigation.md) при новых маршрутах.
7. Обновить этот документ.

---

## 17. Технический долг (БД)

| Проблема | Приоритет | Статус |
|----------|-----------|--------|
| `ApiRepositories` не реализован | Низкий | Заглушка; при `VITE_DATA_SOURCE=api` — fallback на local |
| `collectWarehouseExportData` без тестов | Низкий | Открыто |
| E2E / интеграционные тесты страниц | Низкий | Открыто |

Исправлено: `syncStatus` в update, LRU `urlCache`, purge export tokens, `ensureDefaultWarehouse` в транзакции, `useLiveQuery` для автообновления UI. Лимитов на фото нет — по дизайну.

---

## 18. Связанные файлы

| Назначение | Путь |
|------------|------|
| Dexie schema | `src/shared/api/local/db.ts` |
| Repositories | `src/shared/api/local/LocalRepositories.ts` |
| Repository types | `src/shared/api/repositories/types.ts` |
| Factory | `src/shared/api/index.ts` |
| DataProvider | `src/app/providers/DataProvider.tsx` |
| ensureDefaultWarehouse | `src/shared/api/local/ensureDefaultWarehouse.ts` |
| photoService | `src/shared/api/local/photoService.ts` |
| exportPhotoTokenService | `src/shared/api/local/exportPhotoTokenService.ts` |
| Warehouse export | `src/features/warehouse-export/` |
| Entity types | `src/entities/*/model/types.ts` |
| Навигация | [docs/navigation.md](./navigation.md) |
| Code Review | [docs/code-review.md](./code-review.md) |
| Информационная безопасность | [docs/security.md](./security.md) |
