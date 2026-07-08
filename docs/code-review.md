# Code Review — Askald Home

Результаты ревью кодовой базы (июль 2026). Замечания среднего и низкого приоритета исправлены в коде, кроме осознанных решений (см. ниже).

---

## Обзор архитектуры

**Askald Home** — мобильное веб-приложение (React 19 + Vite + TypeScript) для учёта товаров на домашнем складе. Архитектура Feature-Sliced Design (`app`, `pages`, `widgets`, `features`, `entities`, `shared`).

| Слой | Технология |
|------|------------|
| UI | React 19, Tailwind CSS v4 |
| Роутинг | React Router DOM v7 (`createBrowserRouter`) |
| Состояние UI | Zustand + `persist` (localStorage) |
| Данные | Dexie 4 / IndexedDB (`AskaldHomeDB` v5) |
| Тесты | Vitest + `fake-indexeddb` |

```mermaid
flowchart TD
  UI[React Pages / Widgets]
  Hooks[useRepositories hooks]
  Repos[LocalRepositories]
  Services[photoService / exportPhotoTokenService]
  Dexie[db AskaldHomeDB v5]
  IDB[(IndexedDB)]
  Zustand[Zustand persist localStorage]

  UI --> Hooks
  Hooks --> Repos
  UI --> Services
  Repos --> Dexie
  Services --> Dexie
  Dexie --> IDB
  UI --> Zustand
```

Подробнее: [Навигация](./navigation.md), [База данных](./database.md).

---

## Сильные стороны

| Область | Описание |
|---------|----------|
| **Архитектура FSD** | Чёткое разделение слоёв; страницы тонкие, логика в `features/` и `shared/`. |
| **Repository pattern** | Интерфейсы в `src/shared/api/repositories/types.ts`, реализация в `LocalRepositories` — готовность к `VITE_DATA_SOURCE=api`. |
| **Каскадные удаления** | Удаление warehouse/zone/container обёрнуто в Dexie-транзакции с очисткой связанных фото. |
| **Версионирование схемы** | Миграции v1→v5 в `db.ts`, включая data-migration для QR-кодов (v4). |
| **QR-пайплайн** | Изолирован в `features/qr-scan/`: `parseQrPayload` → `validateQrTarget` → `buildQrNavigationPath` → `useQrScanNavigation`. |
| **Типизация** | TypeScript по всему проекту; entity types в `src/entities/*/model/types.ts`. |
| **Тесты** | Покрыты репозитории, photoService, exportPhotoTokenService, QR-парсинг и валидация, экспорт. |
| **Документация** | Разделённые справочники по навигации и БД в `docs/`. |

---

## Исправленные замечания

### Средний приоритет

| # | Проблема | Исправление |
|---|----------|-------------|
| 1 | AuthGuard терял query-параметры | `state.from = pathname + search` в `AuthGuard.tsx` |
| 2 | Нет автообновления UI при изменении IndexedDB | `useLiveQuery` + `db.liveQuery` в `useHomeData`, `useWarehouseDetail`, `useContainerDetail` |
| 3 | `updateShelf` / `update` (Cell) не обновляли `syncStatus` | Добавлен `syncStatus: 'local'` в `LocalRepositories.ts` |
| 4 | Лимит размера фото | **Лимитов нет** — намеренное решение; упоминания удалены из документации |
| 5 | Утечка памяти в `urlCache` | LRU-кэш (max 50) + `revokeItemPhotoUrl` в `useItemPhotoUrl` при unmount |
| 6 | Истёкшие `exportPhotoTokens` не удалялись | `purgeExpiredExportPhotoTokens()` при старте и при создании токена |

### Низкий приоритет

| # | Проблема | Исправление |
|---|----------|-------------|
| 7 | Catch-all `*` → `/` | `CatchAllRedirect` → `/login` или `/` по сессии |
| 9 | `navigate(-1)` vs явные пути | Явные пути в `ContainerDetailPage` и `ItemFormPage` |
| 10 | `ApiRepositories` — заглушка | `VITE_DATA_SOURCE=api` → warning + fallback на local |
| 11 | Нет Error Boundaries | `RouteErrorPage` как `errorElement` в роутере |
| 12 | Race condition `ensureDefaultWarehouse` | Обёрнуто в Dexie-транзакцию с повторной проверкой count |

### Осознанно не менялось

| # | Проблема | Причина |
|---|----------|---------|
| 8 | Только `useNavigate()`, нет `<Link>` | Мобильный UX; навигация программная по дизайну |

---

## Покрытие тестами

### Покрыто

| Модуль | Файл теста |
|--------|------------|
| LocalRepositories (CRUD, каскады) | `src/shared/api/local/LocalRepositories.test.ts` |
| photoService | `src/shared/api/local/photoService.test.ts` |
| exportPhotoTokenService (+ purge) | `src/shared/api/local/exportPhotoTokenService.test.ts` |
| QR parse | `src/features/qr-scan/lib/parseQrPayload.test.ts` |
| QR validate | `src/features/qr-scan/lib/validateQrTarget.test.ts` |
| Warehouse search | `src/features/warehouse-search/lib/matchQuery.test.ts` |
| Zone highlight | `src/features/warehouse-search/lib/resolveZoneHighlight.test.ts` |
| Export rows | `src/features/warehouse-export/lib/buildExportRows.test.ts` |
| Excel rows | `src/features/warehouse-export/lib/buildExcelRows.test.ts` |
| Warehouse create types | `src/pages/WarehouseCreatePage/types.test.ts` |
| QR label layout | `src/features/warehouse-qr/lib/qrLabelLayout.test.ts` |

### Пробелы

| Область | Комментарий |
|---------|-------------|
| Страницы (pages) | Нет интеграционных / component-тестов |
| Auth flow | `AuthGuard`, `useAuth` не покрыты |
| `ensureDefaultWarehouse` | Нет теста на идемпотентность |
| E2E | Нет Playwright / Cypress |
| `collectWarehouseExportData` | Прямые запросы к Dexie без unit-теста |
| `useLiveQuery` | Нет отдельного unit-теста |

---

## Связанные документы

| Документ | Путь |
|----------|------|
| Навигация | [docs/navigation.md](./navigation.md) |
| База данных | [docs/database.md](./database.md) |
| Адаптивность | [docs/responsive.md](./responsive.md) |
| Figma MCP | [docs/figma-mcp-setup.md](./figma-mcp-setup.md) |
