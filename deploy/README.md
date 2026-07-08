# Развёртывание Askald Home на home.a-warehouse.ru

Статическое SPA (React + Vite). На сервере нужен только nginx и каталог с файлами из `dist/`.

**Важно:** скрипты только **добавляют** новый сайт. Существующие конфиги и файлы `www.a-warehouse.ru` не трогаются.

## Быстрый старт

### 1. DNS (Timeweb)

NS домена: `ns1.timeweb.ru` — записи добавляются в панели Timeweb:

1. [timeweb.com](https://timeweb.com) → Домены → `a-warehouse.ru` → DNS-записи
2. Добавить запись:

| Тип | Имя (поддомен) | Значение |
|-----|----------------|----------|
| A | `home` | `109.196.99.228` |

Проверка (подождите 5–30 мин): `nslookup home.a-warehouse.ru`

После появления DNS выпустить SSL через Let's Encrypt:

```powershell
$env:DEPLOY_SSH_PASSWORD = 'your-password'
node deploy/finish-ssl.mjs
```

Или самоподписной сертификат (браузер покажет предупреждение):

```powershell
$env:DEPLOY_SSH_PASSWORD = 'your-password'
node deploy/setup-selfsigned-ssl.mjs
```

### 2. Сборка

```bash
npm install
npm run build
```

### 3. Деплой на сервер (Windows PowerShell)

```powershell
$env:DEPLOY_SSH_HOST = "109.196.99.228"
$env:DEPLOY_SSH_USER = "root"
$env:DEPLOY_SSH_PASSWORD = "your-password"
.\deploy\deploy.ps1
```

### 3. Деплой (Linux / macOS)

```bash
export DEPLOY_SSH_HOST=109.196.99.228
export DEPLOY_SSH_USER=root
export DEPLOY_SSH_PASSWORD='your-password'
./deploy/deploy.sh
```

Скрипт:
- создаёт `/var/www/home.a-warehouse.ru` (если нет);
- загружает содержимое `dist/`;
- добавляет nginx-конфиг `home.a-warehouse.ru` (если ещё нет);
- выпускает SSL через certbot;
- перезагружает nginx.

## Ручная настройка nginx

Шаблон: [`nginx-home.conf`](nginx-home.conf)

**Rate limiting (обязательно для API):** скопируйте зоны в `http`-контекст nginx:

```bash
sudo cp deploy/nginx-security.conf /etc/nginx/conf.d/askald-security.conf
sudo cp deploy/nginx-home.conf /etc/nginx/sites-available/home.a-warehouse.ru
sudo ln -sf /etc/nginx/sites-available/home.a-warehouse.ru /etc/nginx/sites-enabled/
sudo nginx -t
sudo certbot --nginx -d home.a-warehouse.ru
sudo systemctl reload nginx
```

Для API-сервера (Yandex Cloud VM):

```bash
sudo cp deploy/nginx-security.conf /etc/nginx/conf.d/askald-security.conf
sudo cp deploy/nginx-api.conf /etc/nginx/sites-available/api.home.a-warehouse.ru
sudo ln -sf /etc/nginx/sites-available/api.home.a-warehouse.ru /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
```

Для первого запуска до certbot используйте HTTP-вариант из [`nginx-home-http.conf`](nginx-home-http.conf).

### Security headers

В HTTPS-конфигах (`nginx-home.conf`, `nginx-home-selfsigned.conf`) включены HSTS, `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`. После обновления шаблона на сервере:

```bash
sudo nginx -t && sudo systemctl reload nginx
```

## Обновление приложения

```powershell
npm run build
.\deploy\deploy.ps1
```

Загружаются только файлы в `/var/www/home.a-warehouse.ru`.

## Проверка

- https://home.a-warehouse.ru — главная
- https://home.a-warehouse.ru/warehouses/new — SPA-маршрут (не 404)
- https://www.a-warehouse.ru — основной сайт без изменений

## API (Timeweb + Yandex Cloud)

На Timeweb (`home.a-warehouse.ru`) API работает в Docker за nginx `/api/`.

### Timeweb — деплой API + защита

```powershell
node deploy/deploy-api-prod.mjs
```

Проверка: `node deploy/verify-security-prod.mjs`

### Yandex Cloud — отдельный API-субдомен (`api.home.a-warehouse.ru`)

1. Настройка инфраструктуры: [docs/yandex-cloud-setup.md](../docs/yandex-cloud-setup.md)
2. Rate limit zones: `deploy/nginx-security.conf` → `/etc/nginx/conf.d/askald-security.conf`
3. nginx для API: `deploy/nginx-api.conf`
4. Деплой:

```powershell
$env:API_DEPLOY_HOST = "api.home.a-warehouse.ru"
$env:API_DEPLOY_USER = "ubuntu"
$env:API_DEPLOY_SSH_KEY = "C:\Users\you\.ssh\id_rsa"
node deploy/api-deploy.mjs
```

### Сборка фронтенда с API

```bash
VITE_DATA_SOURCE=api VITE_API_BASE_URL=https://api.home.a-warehouse.ru npm run build
```

### Проверка защиты API

```bash
curl -I https://api.home.a-warehouse.ru/health          # 200 + security headers
curl -I https://api.home.a-warehouse.ru/.env            # 404
# 30+ быстрых запросов подряд → 429 Too Many Requests
```
