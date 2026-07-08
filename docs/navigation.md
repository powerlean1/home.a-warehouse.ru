# Навигация

Справочник по маршрутам, переходам между экранами, query-параметрам, QR-навигации и оверлеям в Askald Home. Используйте этот документ при доработке UI и навигации.

См. также: [База данных](./database.md), [Code Review](./code-review.md).

---

## 1. Обзор и иерархия данных

**Askald Home** — мобильное веб-приложение (max-width ~448px) для учёта товаров на домашнем складе.

### Иерархия данных (контекст для маршрутов)

```
Warehouse (склад)
  └── Zone (зона)
        └── Container — Shelf (стеллаж) или Box (коробка)
              └── Cell (ячейка) — только для стеллажей
                    └── Item (товар)
```

Товар на стеллаже может быть без ячейки (группа «Без ячейки»). На коробках ячеек нет — товары лежат напрямую в контейнере.

### Два типа склада

| Тип | `WarehouseType` | Контейнер | Маршрут в UI |
|-----|-----------------|-----------|--------------|
| Стеллажи | `shelves` | `Shelf` | зона → стеллаж → ячейка → товар |
| Коробки | `boxes` | `Box` (+ опциональная метка) | зона → коробка → товар |

Маршруты URL отражают эту иерархию: `/warehouses/:id` → `/warehouses/:id/containers/:containerId` → `/items/:id/edit`.

---

## 2. Роутер и AuthGuard

Точка входа — **`/login`**. Остальные маршруты защищены [`AuthGuard`](../src/app/AuthGuard.tsx): без сессии — редирект на логин.

**Исключение:** `/export/photos/:token` — публичный маршрут для отдачи фото из Excel-экспорта (проверка UUID-токена и срока действия).

Определение маршрутов: [`src/app/router.tsx`](../src/app/router.tsx).

- Защищённые маршруты сгруппированы под `AuthGuard` (единственный nested layout с `<Outlet />`).
- Каждая страница сама оборачивает контент в `MobileLayout` → `PageTransition`.
- Навигация — только через **`useNavigate()`** (компоненты `<Link>` не используются).

### Auth flow

```mermaid
flowchart LR
  Guest[Неавторизован]
  Login["/login"]
  Protected[Защищённый маршрут]
  Home["/"]

  Guest -->|"прямой URL"| Login
  Protected -->|"AuthGuard"| Login
  Login -->|"успешный вход"| Home
  Login -->|"state.from или /"| Protected
```

1. Неавторизованный пользователь открывает защищённый URL → `AuthGuard` редиректит на `/login` с `state.from = pathname`.
2. Успешный вход (`useAuth.completeLogin`) → `navigate(from, { replace: true })`, по умолчанию `/`.
3. Уже авторизован на `/login` → `<Navigate to="/" />` в `LoginPage`.
4. Logout → `/login` (`replace: true`).

### Catch-all

Неизвестные пути (`*`) редиректят на `/login` (без сессии) или `/` (с сессией) через `CatchAllRedirect`.

---

## 3. Карта маршрутов

| Маршрут | Страница | Файл | UI-вход |
|---------|----------|------|---------|
| `/login` | Вход / авторизация | [`LoginPage`](../src/pages/LoginPage/LoginPage.tsx) | да (точка входа) |
| `/` | Главная | [`HomePage`](../src/pages/HomePage/HomePage.tsx) | да |
| `/warehouses/new` | Создание склада (wizard) | [`WarehouseCreatePage`](../src/pages/WarehouseCreatePage/WarehouseCreatePage.tsx) | да |
| `/warehouses/:id` | Детали склада | [`WarehouseDetailPage`](../src/pages/WarehouseDetailPage/WarehouseDetailPage.tsx) | да |
| `/warehouses/:id/containers/:containerId` | Содержимое контейнера | [`ContainerDetailPage`](../src/pages/ContainerDetailPage/ContainerDetailPage.tsx) | да |
| `/items/:id/edit` | Редактирование товара | [`ItemEditPage`](../src/pages/ItemEditPage/ItemEditPage.tsx) | да |
| `/export/photos/:token` | Фото из Excel-экспорта | [`ExportPhotoPage`](../src/pages/ExportPhotoPage/ExportPhotoPage.tsx) | нет (ссылка из .xlsx) |

---

## 4. Диаграмма переходов

Сплошные стрелки — переходы из UI.

```mermaid
flowchart TD
  Login["/login"]
  Home["/"]
  Create["/warehouses/new"]
  CreateStep3["Wizard step 4 — QR"]
  Detail["/warehouses/:id"]
  Container["/warehouses/:id/containers/:containerId"]
  ItemModal["AddItemModularWindow"]
  ItemEdit["/items/:id/edit"]
  ExportPhoto["/export/photos/:token"]

  Login -->|"успешный вход"| Home
  Home -->|"Создать склад"| Create
  Home -->|"Hero-карточка"| Detail
  Home -->|"QR скан → Продолжить"| Container
  Home -->|"QR → товар"| ItemEdit
  Home -->|"Carousel empty state"| Create
  Create -->|"без контейнеров"| Detail
  Create -->|"с контейнерами"| CreateStep3
  CreateStep3 -->|"Готово"| Detail
  Detail -->|"Вернуться назад"| Home
  Detail -->|"удаление склада"| Home
  Detail -->|"клик по контейнеру"| Container
  Container -->|"+ → Добавить товар"| ItemModal
  Container -->|"клик по товару"| ItemEdit
  ItemModal -->|"Добавить"| Container
  ItemEdit -->|"save / back"| Container
  ExportPhoto -.->|"ссылка из Excel"| ExportPhoto
```

---

## 5. Query-параметры

| Страница | Параметр | Назначение |
|----------|----------|------------|
| `/warehouses/:id` | `?q=...` | Текстовый поиск: фильтрация зон/контейнеров, автораскрытие зон с совпадениями |
| `/warehouses/:id/containers/:containerId` | `?cellId=...` | QR deep-link: раскрыть ячейку в accordion |
| `/warehouses/:id/containers/:containerId` | `?itemId=...` | QR deep-link: редирект на `/items/:itemId/edit?warehouseId=...` |
| `/items/:id/edit` | `?warehouseId=...` | Возврат на контейнер после сохранения |
| `/export/photos/:token` | — | Capability URL для фото из экспорта |

### Примеры URL

```
/warehouses/abc123?q=дрель
/warehouses/abc123/containers/shelf456?cellId=cell789
/warehouses/abc123/containers/shelf456?itemId=item111
/items/item111/edit?warehouseId=abc123
/export/photos/token-uuid
```

---

## 6. Страницы

### LoginPage — `/login`

**Файл:** `src/pages/LoginPage/LoginPage.tsx`

| | |
|---|---|
| **Вход** | Точка входа; прямой URL; редирект из `AuthGuard` |
| **Выход** | Успешный вход → `/` или `state.from` (`replace: true`); уже авторизован → `/` |
| **Layout** | `MobileLayout`, `PageTransition`, без `PageHeader` |
| **Виджеты** | `OAuthLoginPanel`, `AuthLegalFooter` |
| **Данные** | `useAuthStore`, `useUserStore`, `useAuth()` |

**Локальная логика:** вход через OAuth (ВКонтакте и Яндекс). В dev-режиме без env-переменных — stub-сессия для тестирования UI.

**Архитектура auth (на будущее):**
- `src/features/auth/api/stubAuthService.ts` — `IAuthService`
- `src/features/auth/api/oauth/` — провайдеры VK и Яндекс
- Env: `VITE_VK_CLIENT_ID`, `VITE_VK_OAUTH_URL`, `VITE_YANDEX_CLIENT_ID`, `VITE_YANDEX_OAUTH_URL`

---

### HomePage — `/`

**Файл:** `src/pages/HomePage/HomePage.tsx`

| | |
|---|---|
| **Вход** | После логина; прямой URL (требует сессию) |
| **Выход** | «Создать склад» → `/warehouses/new`; hero-карточка → `/warehouses/:id`; зона в `WarehouseStructurePanel` → `/warehouses/:id`; QR «Продолжить» → контейнер или товар |
| **Layout** | `MobileLayout`, `PageTransition` |
| **Виджеты** | `ProfileHeader`, `SearchBar`, `WarehouseHeroCarousel`, `StatsGrid`, `WarehouseStructurePanel` |
| **Оверлеи** | `QrScanOverlay` |
| **Данные** | `useHomeData()`, `useUserStore`, repos (для QR) |

**Особенности:**
- `WarehouseHeroCarousel` — snap-scroll по складам; обновляет `activeWarehouseId` в `useAppStore`
- Пустой список — кнопка «Создайте первый склад» → `/warehouses/new`
- `SearchBar` (Enter) → `/warehouses/:id?q=...` с подсветкой; кнопка QR → `QrScanOverlay`
- Текстовый поиск: `searchWarehouse` → `expandZone` + navigate с `q`

---

### WarehouseCreatePage — `/warehouses/new`

**Файл:** `src/pages/WarehouseCreatePage/WarehouseCreatePage.tsx`

| | |
|---|---|
| **Вход** | HomePage «Создать склад»; carousel empty state; прямой URL |
| **Выход** | «Готово» / create → `/warehouses/:id` (`replace: true`); step 1 back → `navigate(-1)` |
| **Данные** | `useWarehouseRepo`, `useZoneRepo`, `useContainerRepo`, `setActiveWarehouseId` |

**Wizard (4 шага):**

| Шаг | Компонент | Содержание |
|-----|-----------|------------|
| 1 | `WarehouseCreateStepOne` | Название, кол-во зон, стеллажей, коробок |
| 2 | `WarehouseCreateStepZoneNames` | Переименование зон |
| 3 | `WarehouseCreateStepTwo` | Расстановка контейнеров по зонам (если `needsPlacement`) |
| 4 | `WarehouseCreateStepThree` | QR-коды, скачивание PDF |

**Режимы (`resolveCreateMode`):**

| Условие | Тип склада | Расстановка |
|---------|------------|-------------|
| зоны ≥ 1 и стеллажи ≥ 1 | `shelves` | да |
| зоны ≥ 1 и коробки ≥ 1, стеллажи = 0 | `boxes` | да |
| иначе | по наличию | нет |

Шаги wizard — локальный `step` state, не отдельные маршруты.

---

### WarehouseDetailPage — `/warehouses/:id`

**Файл:** `src/pages/WarehouseDetailPage/WarehouseDetailPage.tsx`

| | |
|---|---|
| **Вход** | HomePage hero; после wizard; прямой URL; поиск с `?q=` |
| **Выход** | «Вернуться назад» → `/`; удаление склада → `/`; клик по контейнеру → container detail |
| **Виджеты** | `WarehouseDetailSearchBar`, `WarehouseZoneCard`, `WarehouseDetailToolbar` |
| **Данные** | `useWarehouseDetail()` |

**Persist:** `expandedZoneIdsByWarehouseId[id]` в `useAppStore`.

**Оверлеи:**

| Триггер | Компонент | Действие |
|---------|-----------|----------|
| Toolbar «Редактировать» | `Sheet` | Добавить зону/контейнер; удалить склад |
| Toolbar загрузки | `ModularPanel` | Excel / backup |

**Поиск:** `?q=` синхронизируется с `searchQuery`; при наличии query автораскрываются зоны с совпадениями.

---

### ContainerDetailPage — `/warehouses/:id/containers/:containerId`

**Файл:** `src/pages/ContainerDetailPage/ContainerDetailPage.tsx`

| | |
|---|---|
| **Вход** | WarehouseDetail — клик по контейнеру; ItemForm после save; QR |
| **Выход** | `+` → `AddItemModularWindow`; клик по товару → `/items/:id/edit?warehouseId=...`; back → `navigate(-1)` |
| **Данные** | repos: warehouse, zone, container, cell, item |

**Persist:** `expandedCellIdsByContainerId[containerId]`.

**Deep-link (useEffect):**
- `?cellId=` → `expandCell(containerId, cellId)`
- `?itemId=` → `navigate(/items/:id/edit?warehouseId=..., { replace: true })`

**Структура списка:**
- **Стеллаж:** accordion по ячейкам + «Без ячейки»
- **Коробка:** одна карточка «Содержимое»

---

### ItemEditPage — `/items/:id/edit`

**Файл:** `src/pages/ItemEditPage/ItemEditPage.tsx`

| | |
|---|---|
| **Вход** | ContainerDetail — клик по товару; QR на товар |
| **Выход** | Save → `/warehouses/:warehouseId/containers/:parentId` (если `warehouseId`); иначе `navigate(-1)` |
| **Данные** | `useItemRepo`, `useItemFormFields()` |

Создание товара — через `AddItemModularWindow` на ContainerDetail (не отдельный маршрут).

---

### ExportPhotoPage — `/export/photos/:token`

**Файл:** `src/pages/ExportPhotoPage/ExportPhotoPage.tsx`

| | |
|---|---|
| **Вход** | Только ссылка из Excel-экспорта |
| **Auth** | Публичный маршрут; доступ по UUID-токену (TTL 30 дней) |
| **Данные** | `resolveExportPhoto(token, sessionId)` |

Не использует `MobileLayout`. Показывает фото или ошибку 403.

---

## 7. QR-навигация

### Пайплайн

```mermaid
flowchart LR
  Scan[QrScanOverlay / камера]
  Parse[parseQrPayload]
  Validate[validateQrTarget]
  Build[buildQrNavigationPath]
  Nav[useQrScanNavigation.handleQrContinue]
  Store[setActiveWarehouseId]

  Scan --> Parse --> Validate --> Build --> Nav
  Nav --> Store
```

| Шаг | Файл | Описание |
|-----|------|----------|
| 1 | `features/qr-scan/lib/parseQrPayload.ts` | Строка QR → `QrNavigationTarget` |
| 2 | `features/qr-scan/lib/validateQrTarget.ts` | Проверка существования в repos |
| 3 | `features/qr-scan/lib/buildQrNavigationPath.ts` | Target → URL |
| 4 | `features/qr-scan/hooks/useQrScanNavigation.ts` | `setActiveWarehouseId` + `navigate()` |

### Формат QR (контейнер)

```
/warehouses/{warehouseId}/containers/{containerId}
/warehouses/{warehouseId}/containers/{containerId}?cellId={cellId}
/warehouses/{warehouseId}/containers/{containerId}?itemId={itemId}
```

### Формат QR (товар)

```
/items/{itemId}/edit?warehouseId={warehouseId}
```

QR на контейнеры генерируются при создании склада (`features/warehouse-qr/`) и хранятся в поле `qrCode` сущности Shelf/Box.

### Где доступен сканер

- `HomePage` — `SearchBar` + `QrScanOverlay`
- `WarehouseDetailPage` — через toolbar (при наличии)

---

## 8. Оверлеи и UI-примитивы

| Примитив | Файл | Где | Поведение |
|----------|------|-----|-----------|
| `Sheet` | `shared/ui/Sheet/` | WarehouseDetail, ContainerDetail | Bottom sheet; Escape; блок scroll |
| `ModularPanel` | `shared/ui/ModularPanel/` | Toolbars | Меню над toolbar; click-outside |
| `ModularWindow` | `shared/ui/ModularWindow/` | AddItemModularWindow | Форма-карточка 420px; backdrop |
| `AddItemModularWindow` | `widgets/AddItemModularWindow/` | ContainerDetail | Создание товара in-page |
| `QrScanOverlay` | `features/qr-scan/ui/` | Home, Detail | Камера + «Продолжить» |

**Когда что выбирать:**
- **Sheet** — короткие формы снизу (зона, контейнер, ячейка, удаление)
- **ModularPanel** — списки быстрых действий
- **ModularWindow** — развёрнутые in-page формы
- **Отдельная страница** — редактирование товара (`ItemEditPage`)

Оверлеи не меняют URL — остаётесь на текущем маршруте.

---

## 9. Глобальное UI-состояние (appStore)

Навигационно-релевантное состояние в [`useAppStore`](../src/shared/stores/appStore.ts) (persist → `askald-app`):

| Поле | Назначение |
|------|------------|
| `activeWarehouseId` | Активный склад в carousel и при QR-навигации |
| `expandedZoneIdsByWarehouseId` | Раскрытые зоны на WarehouseDetail |
| `expandedCellIdsByContainerId` | Раскрытые ячейки на ContainerDetail |

Auth-состояние — `useAuthStore` (`askald-auth`). Профиль — `useUserStore` (`askald-user`). Подробнее о хранении: [database.md § Zustand vs IndexedDB](./database.md#13-zustand-vs-indexeddb).

---

## 10. Заглушки и технический долг (навигация)

| Элемент | Статус | Комментарий |
|---------|--------|-------------|
| Авторизация | Stub | OAuth (ВК, Яндекс); в dev без env — локальный stub |
| `<Link>` | Не используется | Только `useNavigate()` — по дизайну |
| Mock user | Hardcoded | Профиль «Александр» при входе |

---

## 11. Чеклист: добавление нового экрана

1. Добавить route в [`src/app/router.tsx`](../src/app/router.tsx) (внутри или вне `AuthGuard`).
2. Создать page в `src/pages/<Name>/` с экспортом из `index.ts`.
3. Обёртка: `MobileLayout` → `PageTransition` → (опционально) `PageHeader` → content.
4. Навигация через `useNavigate()` — `<Link>` в проекте не используется.
5. Для overlay выбрать Sheet / ModularPanel / ModularWindow.
6. Подключить repos через `useRepositories` (см. [database.md](./database.md)).
7. **Обновить этот документ.**

---

## 12. Связанные файлы

| Назначение | Путь |
|------------|------|
| Роутер | `src/app/router.tsx` |
| AuthGuard | `src/app/AuthGuard.tsx` |
| App + providers | `src/app/App.tsx` |
| useAuth | `src/features/auth/hooks/useAuth.ts` |
| QR-сканер | `src/features/qr-scan/` |
| QR при создании склада | `src/features/warehouse-qr/` |
| appStore | `src/shared/stores/appStore.ts` |
| Design tokens | `src/design-system/tokens.ts` |
| База данных | [docs/database.md](./database.md) |
| Code Review | [docs/code-review.md](./code-review.md) |
