# Askald Home

Мобильное веб-приложение для учёта товаров на домашнем складе.

## Стек

- React 19 + TypeScript + Vite
- Tailwind CSS v4
- React Router v7
- Zustand (UI-состояние)
- Dexie.js (IndexedDB, локальное хранение)

## Запуск

```bash
npm install
npm run dev
```

## Скрипты

```bash
npm run lint    # ESLint
npm run test    # Vitest
npm run build   # TypeScript + Vite production build
```

## Два типа склада

1. **Стеллажи** — зоны → стеллажи → товары
2. **Коробки** — зоны → коробки → товары

## Переменные окружения

Скопируйте `.env.example` в `.env`:

```
VITE_DATA_SOURCE=local
```

Значение `api` — облачный бэкенд (PostgreSQL + Object Storage в Яндекс Облаке).

```
VITE_DATA_SOURCE=api
VITE_API_BASE_URL=/api
```

Подробнее: [backend/README.md](backend/README.md), [docs/yandex-cloud-setup.md](docs/yandex-cloud-setup.md).

## Структура

```
src/
├── app/          # Router, providers
├── pages/        # Экраны
├── widgets/      # UI-блоки (ProfileHeader, StatsGrid…)
├── features/     # Бизнес-логика
├── entities/     # Типы домена
└── shared/       # UI-kit, API, stores
```

## Документация

- [Навигация и логика страниц](docs/navigation-and-pages.md) — маршруты, переходы, оверлеи, технический долг
- [Информационная безопасность](docs/security.md) — модель угроз, OAuth, backup, 152-ФЗ
- [Бэкенд и Яндекс Облако](docs/yandex-cloud-setup.md) — PostgreSQL, Object Storage, деплой API
- [Подключение Figma MCP](docs/figma-mcp-setup.md)
- [Развёртывание на home.a-warehouse.ru](deploy/README.md)
