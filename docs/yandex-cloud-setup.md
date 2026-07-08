# Развёртывание Askald Home в Яндекс Облаке

Руководство по настройке бэкенда: Managed PostgreSQL, Object Storage, Compute Cloud VM.

См. также: [backend/README.md](../backend/README.md), [deploy/README.md](../deploy/README.md).

---

## Архитектура

| Компонент | Сервис | Назначение |
|-----------|--------|------------|
| SPA | Timeweb VPS (`home.a-warehouse.ru`) | Статический фронтенд |
| API | Yandex Compute VM (`api.home.a-warehouse.ru`) | Fastify + Docker |
| Данные | Managed PostgreSQL | Склады, товары, сессии |
| Фото | Object Storage | Blob-файлы товаров |

---

## 1. Каталог и сервисный аккаунт

1. [console.cloud.yandex.ru](https://console.cloud.yandex.ru) → создайте каталог
2. Сервисный аккаунт с ролями:
   - `storage.editor` — для Object Storage
   - `lockbox.payloadViewer` — опционально, для секретов

Сохраните статические ключи доступа (Access Key / Secret Key) для S3.

---

## 2. Managed PostgreSQL

1. **Managed Service for PostgreSQL** → создать кластер
2. Класс: `s2.micro` (dev) / `s2.small` (prod)
3. БД: `askald`, пользователь: `askald`
4. Публичный доступ: только с IP VM API (security group)
5. Скопируйте `DATABASE_URL`:

```
postgresql://askald:PASSWORD@c-xxx.rw.mdb.yandexcloud.net:6432/askald?sslmode=require
```

---

## 3. Object Storage

1. Создайте bucket: `askald-photos-prod`
2. Доступ: **приватный**
3. CORS (для presigned URL в браузере):

```json
[
  {
    "AllowedOrigins": ["https://home.a-warehouse.ru", "https://api.home.a-warehouse.ru"],
    "AllowedMethods": ["GET", "HEAD"],
    "AllowedHeaders": ["*"],
    "MaxAgeSeconds": 3600
  }
]
```

4. Параметры S3 для `.env` API:

```
S3_ENDPOINT=https://storage.yandexcloud.net
S3_REGION=ru-central1
S3_BUCKET=askald-photos-prod
S3_ACCESS_KEY=<ключ сервисного аккаунта>
S3_SECRET_KEY=<секрет>
S3_FORCE_PATH_STYLE=false
```

---

## 4. Compute Cloud VM

1. Ubuntu 22.04 LTS, 2 vCPU / 2 GB RAM
2. Публичный IP
3. Security Group:
   - TCP 22 — SSH (ваш IP)
   - TCP 443 — HTTPS
4. Установите Docker:

```bash
curl -fsSL https://get.docker.com | sh
sudo usermod -aG docker $USER
```

---

## 5. DNS

В панели Timeweb (домен `a-warehouse.ru`):

| Тип | Имя | Значение |
|-----|-----|----------|
| A | `api.home` | `<IP VM Yandex>` |

Проверка: `nslookup api.home.a-warehouse.ru`

---

## 6. SSL и nginx на VM

Скопируйте `deploy/nginx-api.conf` на VM в `/etc/nginx/sites-available/api`.

```bash
sudo apt install -y nginx certbot python3-certbot-nginx
sudo certbot --nginx -d api.home.a-warehouse.ru
```

Nginx проксирует HTTPS → `localhost:3000` (Docker API).

---

## 7. Переменные окружения API (prod)

Файл `/opt/askald-api/.env` на VM:

```env
PORT=3000
NODE_ENV=production
DATABASE_URL=postgresql://...
CORS_ORIGINS=https://home.a-warehouse.ru
COOKIE_DOMAIN=.a-warehouse.ru
OAUTH_REDIRECT_BASE=https://api.home.a-warehouse.ru
FRONTEND_URL=https://home.a-warehouse.ru
YANDEX_CLIENT_ID=...
VK_CLIENT_ID=...
S3_ENDPOINT=https://storage.yandexcloud.net
S3_REGION=ru-central1
S3_BUCKET=askald-photos-prod
S3_ACCESS_KEY=...
S3_SECRET_KEY=...
S3_FORCE_PATH_STYLE=false
```

---

## 8. Деплой API

### С локальной машины (PowerShell)

```powershell
$env:API_DEPLOY_HOST = "api.home.a-warehouse.ru"
$env:API_DEPLOY_USER = "ubuntu"
$env:API_DEPLOY_SSH_KEY = "C:\Users\you\.ssh\id_rsa"
node deploy/api-deploy.mjs
```

### Вручную на VM

```bash
cd /opt/askald-api
git pull   # или scp backend/
docker compose -f docker-compose.prod.yml up -d --build
```

---

## 9. Фронтенд (prod)

Сборка с API:

```bash
VITE_DATA_SOURCE=api VITE_API_BASE_URL=https://api.home.a-warehouse.ru npm run build
```

Деплой SPA — как обычно (`deploy/deploy.ps1`).

---

## 10. OAuth провайдеры

Обновите redirect URI:

- Яндекс: `https://api.home.a-warehouse.ru/auth/yandex/callback`
- VK: `https://api.home.a-warehouse.ru/auth/vk/callback`

`client_id` хранятся на бэкенде, не в `VITE_*`.

---

## Оценка стоимости

| Ресурс | ~₽/мес |
|--------|--------|
| PostgreSQL s2.micro | 1500–2500 |
| VM 2/2 | 1500–2000 |
| Object Storage | < 100 |
| **Итого** | **3000–5000** |

---

## Healthcheck

```bash
curl https://api.home.a-warehouse.ru/health
# {"ok":true}
```

## Миграции

```bash
docker exec askald-api npm run db:migrate
```
