# Бэкенд Askald Home

Node.js API для облачного режима (`VITE_DATA_SOURCE=api`).

## Стек

- Fastify 5 + TypeScript
- Drizzle ORM + PostgreSQL
- Yandex Object Storage (S3-совместимый) / MinIO локально

## Локальный запуск

### 1. Инфраструктура

```bash
cd backend
cp .env.example .env
docker compose up -d postgres minio minio-init
```

### 2. Миграции и API

```bash
npm install
npm run db:migrate
npm run dev
```

API: `http://localhost:3000`  
Healthcheck: `GET /health`

### 3. Фронтенд в API-режиме

В корне проекта `.env`:

```
VITE_DATA_SOURCE=api
VITE_API_BASE_URL=/api
```

Vite проксирует `/api` → `localhost:3000` (см. `vite.config.ts`).

```bash
npm run dev
```

## Docker (всё вместе)

```bash
cd backend
docker compose up --build
```

## Переменные окружения

| Переменная | Описание |
|------------|----------|
| `DATABASE_URL` | PostgreSQL connection string |
| `CORS_ORIGINS` | URL фронтенда через запятую |
| `COOKIE_DOMAIN` | `.a-warehouse.ru` в продакшене |
| `OAUTH_REDIRECT_BASE` | Публичный URL API |
| `FRONTEND_URL` | URL SPA |
| `YANDEX_CLIENT_ID` | OAuth Яндекс ID |
| `VK_CLIENT_ID` | OAuth VK ID |
| `S3_*` | Object Storage / MinIO |

## OAuth callback URLs

Добавьте в настройках провайдеров:

| Провайдер | Redirect URI |
|-----------|--------------|
| Яндекс | `https://api.home.a-warehouse.ru/auth/yandex/callback` |
| VK | `https://api.home.a-warehouse.ru/auth/vk/callback` |

Локально: `http://localhost:3000/auth/{provider}/callback`

## Деплой в Yandex Cloud

См. [docs/yandex-cloud-setup.md](../docs/yandex-cloud-setup.md) и `deploy/api-deploy.mjs`.
