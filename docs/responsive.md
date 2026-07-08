# Адаптивность (мобильные устройства)

Askald Home — **мобильное** веб-приложение. Десктопная вёрстка не проектируется: на широких экранах контент центрируется в колонке `max-w-md` (448px).

---

## Целевые устройства

| Параметр | Значение |
|----------|----------|
| Минимальная ширина | 320px (iPhone SE) |
| Максимальная ширина колонки | 448px (`max-w-md`) |
| Ориентация | Портретная (основная) |
| Safe area | Вырезы, notch, home indicator |

---

## Базовые примитивы

### `MobileLayout`

Обёртка всех страниц (`src/shared/ui/MobileLayout/MobileLayout.tsx`):

- `min-h-dvh` — полная высота с учётом мобильной адресной строки
- `max-w-md` — ограничение ширины колонки
- `mx-auto` — центрирование на широких экранах

### `px-page`

Горизонтальные отступы страниц с учётом safe area (`src/index.css`):

```css
padding-left: max(1.375rem, var(--safe-left));
padding-right: max(1.375rem, var(--safe-right));
```

Используется на всех основных страницах и в нижних тулбарах.

### Safe area

В `index.html` задан `viewport-fit=cover`. Утилиты:

| Класс | Назначение |
|-------|------------|
| `pt-safe` | Верхний отступ (notch) |
| `pb-safe` | Нижний отступ (home indicator) |
| `pl-safe` / `pr-safe` | Боковые отступы |

CSS-переменные: `--safe-top`, `--safe-bottom`, `--safe-left`, `--safe-right`.

### `BottomToolbar`

Фиксированная нижняя панель (`src/shared/ui/BottomToolbar/`):

- Кнопка «Редактировать» / «Сохранить» — `flex-1 min-w-0`, подпись с `truncate`
- FAB справа — фиксированный `62×62px`
- Шрифт кнопок — класс `text-toolbar` (`clamp(1rem, 4.5vw, 1.375rem)`)

### Overlay-компоненты (portal)

`ModularWindow`, `Sheet`, `QrScanOverlay` рендерятся через `createPortal` в `document.body`, чтобы `position: fixed` не ломался из-за `transform` у `PageTransition`.

### Fluid typography

| Класс | Применение |
|-------|------------|
| `text-toolbar` | Кнопки нижнего тулбара |
| `text-stat-value` | Крупные цифры в `StatsGrid` |
| `text-modal-title` | Заголовки модальных окон |

---

## Паттерны по экранам

### Главная (`HomePage`)

- Отступы `px-page`
- Карусель складов — горизонтальный snap-scroll, карточка на всю ширину колонки
- Статистика — сетка 2 колонки, высота и шрифт цифр адаптивны

### Вход (`LoginPage`)

Макет Figma `6:4976` (440×956) + адаптив для 320–448px и safe area:

| Элемент | Figma (440px) | Адаптив |
|---------|---------------|---------|
| Горизонтальные отступы | 42px | `px-login` = `max(42px, safe-left/right)` |
| Верх | 113px | `pt-login` = `clamp(32px, 5vh, 72px) + safe-top` |
| Низ | 64px | `pb-login` = `max(64px, safe-bottom)` |
| Hero | 356×389 | `login-hero`: aspect-ratio + `max-h: min(389px, 40svh)` |
| До кнопок OAuth | 182px | гибкий spacer `flex-1` (min 32px, max 112px) |
| Кнопки | 62px, gap 12px | фикс. высота; подпись `clamp(16px, 4.1vw, 18px)` |
| Футер | 280px, 16px | `max-w-[280px]`, перенос на 2 строки |

На очень низких экранах `<main>` прокручивается (`overflow-y-auto`).

### Детали склада / контейнера

- `pb-36` у `<main>` — место под фиксированный тулбар
- Тулбар: `WarehouseDetailToolbar`, `ContainerDetailToolbar`

### Модальные окна

- Вкладки «Добавление / Удаление» — `flex-1 min-w-0`, без фиксированной `min-w`
- `ModularWindow` — portal в `body`, `max-h-[calc(100dvh-3rem)]`, прокрутка внутри карточки (оболочка `overflow-hidden`)
- Кнопки действий — в `ModularWindowStickyFooter` (`sticky bottom-0`), остаются видимы при прокрутке формы

### Выпадающие списки (`ItemFormSelect`)

- Список опций — **внутри той же плашки** (монолит: trigger + `border-t` + options)
- Длинные названия — `whitespace-normal break-words`, без `truncate`
- `max-height` ограничивается доступным пространством viewport (до 248px), прокрутка внутри списка

### FAB-меню (`ModularPanel`)

- По умолчанию открывается вверх (`bottom-full`)
- Если верх обрезается — flip вниз (`top-full`)
- `max-h-[calc(100dvh-8rem)]` + внутренний scroll; подписи пунктов с `truncate`

### QR-сканер

- Оверлей на весь экран, `max-w-md` для внутреннего контента

---

## Чего нет (намеренно)

- Breakpoints для планшетов и десктопа (`md:`, `lg:` и т.д.)
- Отдельная навигация для широких экранов
- `<Link>` — навигация программная (`useNavigate`), см. [Code Review](./code-review.md)

---

## Чеклист при добавлении UI

1. Оборачивать страницу в `MobileLayout`
2. Горизонтальные отступы — `px-page` (или `px-login` на странице входа)
3. Нижние кнопки — `BottomToolbar`, не `w-[302px]`
4. Длинный текст — `min-w-0 truncate` / `flex-1`
5. Модальные кнопки — `ModularWindowStickyFooter`
6. Селекты в модалках — `ItemFormSelect` (overlay, не in-flow)
7. Фиксированные высоты hero-блоков — через `aspect-ratio` и `max-h` с `dvh`
8. Проверить на 320px ширины (DevTools → iPhone SE)

---

## Связанные документы

| Документ | Путь |
|----------|------|
| Навигация | [navigation.md](./navigation.md) |
| Code Review | [code-review.md](./code-review.md) |
