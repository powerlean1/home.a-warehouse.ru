# Информационная безопасность



Модель угроз и защитные меры Askald Home. Приложение — **локальный SPA без бэкенда**: складские данные хранятся в браузере пользователя. Полноценная ИБ возможна только с серверной авторизацией; ниже — меры для текущей архитектуры и подготовка к API.



См. также: [База данных](./database.md), [Навигация](./navigation.md), [Code Review](./code-review.md), [Юридические документы](./legal/privacy-policy.md).



---



## Модель угроз



| Угроза | Риск | Митигация |

|--------|------|-----------|

| Доступ к чужому устройству | Высокий | Сессия с TTL, выход с отзывом export-токенов |

| Утечка Excel с фото-ссылками | Высокий | Capability URL (UUID), TTL 30 дней, без `sid` в URL |

| Утечка backup в облаке | Высокий | Шифрование AES-GCM + пароль пользователя (backup v2) |

| Подделка localStorage / IndexedDB | Высокий | Документировано: localStorage-сессия = UI-гейтинг до API |

| XSS | Средний | React escaping, CSP, без `dangerouslySetInnerHTML` |

| Загрузка вредоносного «фото» | Средний | Magic-byte проверка, whitelist MIME |

| Переполнение полей | Низкий | Ограничение длины текста в репозиториях |

| OAuth CSRF | Средний | PKCE + проверка `state` в `sessionStorage` |



---



## Аутентификация и сессии



### Текущая модель



- Вход через **OAuth** (ВКонтакте, Яндекс ID) с **PKCE** и проверкой `state`.

- В **dev** без env-переменных — stub-сессия для тестирования UI.

- **Согласие** на обработку ПДн обязательно перед входом (`askald-consent` в localStorage).

- **Сессия** в `localStorage` (`askald-auth`):



```typescript

{

  userId, sessionId, method, provider?,

  createdAt,   // ISO

  expiresAt    // unix ms, +30 дней

}

```



- OAuth `access_token` используется только при callback и **не сохраняется**.



### Реализованные меры



| Мера | Файл |

|------|------|

| TTL сессии 30 дней | `shared/security/constants.ts` |

| Проверка `expiresAt` в `AuthGuard` | `app/AuthGuard.tsx`, `shared/security/session.ts` |

| PKCE + state | `features/auth/api/oauth/pkce.ts`, `oauthPendingStorage.ts` |

| Нормализация legacy-сессий | `shared/stores/authStore.ts` |

| Отзыв export-токенов при logout | `features/auth/hooks/useAuth.ts` |

| Согласие на /login | `features/auth/ui/AuthLegalFooter.tsx`, `OAuthLoginPanel.tsx` (при входе), `shared/legal/consent.ts` |



### Ограничения



До появления бэкенда **нельзя** считать auth криптостойким: пользователь с DevTools может подделать `askald-auth`.



**При добавлении API:** httpOnly cookies, серверная валидация сессии, не доверять `localStorage` для авторизации.



---



## Юридическое и персональные данные (152-ФЗ)



| Элемент | Путь |

|---------|------|

| Реквизиты оператора | `src/shared/legal/operator.ts` |

| Политика конфиденциальности | `/legal/privacy` |

| Пользовательское соглашение | `/legal/terms` |

| Версия политики / согласие | `shared/legal/consent.ts` (`POLICY_VERSION`) |



Перед публикацией заполните реквизиты оператора в `operator.ts`.



---



## Export photo tokens (Excel)



| Параметр | Значение |

|----------|----------|

| URL | `/export/photos/{token}` — только UUID |

| TTL | 30 дней |

| Отзыв | При logout |

| Legacy | Миграция `data:` → таблица `photos` |



**Файлы:** `shared/api/local/exportPhotoTokenService.ts`, `pages/ExportPhotoPage/ExportPhotoPage.tsx`



**Остаточный риск:** владелец ссылки из Excel может открыть фото до истечения TTL (capability-модель).



---



## Хранение данных



### localStorage



| Ключ | Данные | Чувствительность |

|------|--------|------------------|

| `askald-auth` | Сессия | Средняя |

| `askald-consent` | Согласие с политикой | Низкая |

| `askald-user` | Профиль | Низкая |

| `askald-app` | UI-состояние | Низкая |



### IndexedDB (`AskaldHomeDB`)



Склады, товары, фото (Blob), export-токены. Доступны через DevTools на устройстве.



### Backup `.askald-backup`



| Версия | Формат |

|--------|--------|

| v1 | JSON в открытом виде (поддерживается при импорте) |

| v2 | AES-GCM + PBKDF2-SHA256 (310k итераций), пароль пользователя |



**Файлы:** `shared/security/backupCrypto.ts`, `features/warehouse-export/lib/buildWarehouseBackup.ts`, `importWarehouseBackup.ts`



Экспорт включает фото товаров. Пароль не хранится и не восстанавливается.



---



## Валидация ввода



| Область | Мера | Файл |

|---------|------|------|

| Имена сущностей | max 200 символов | `shared/security/validateText.ts` |

| Артикул | max 100 | |

| Заметки | max 2000 | |

| Теги | max 20 × 50 символов | |

| Фото | PNG/JPEG/GIF/WebP + magic bytes | `shared/security/validateImageFile.ts` |

| Имена файлов экспорта | `safeFileName` | `features/warehouse-export/lib/safeFileName.ts` |



---



## Content Security Policy



В [`index.html`](../index.html):



- `default-src 'self'`

- `script-src 'self'`

- `img-src 'self' blob: data: https://*.userapi.com https://avatars.yandex.net`

- `connect-src 'self' blob: https://id.vk.ru https://oauth.yandex.com https://login.yandex.ru`

- `media-src 'self' blob:` — камера QR-сканера

- `frame-src 'none'`, `object-src 'none'`

- `referrer: no-referrer`



---



## Инфраструктура (nginx)



На продакшене [`deploy/nginx-home.conf`](../deploy/nginx-home.conf) и [`deploy/nginx-api.conf`](../deploy/nginx-api.conf):



- HTTPS (Let's Encrypt)

- `Strict-Transport-Security`

- `X-Content-Type-Options: nosniff`

- `X-Frame-Options: DENY`

- `Referrer-Policy: no-referrer`

- `Permissions-Policy` (камера только для origin)

- Rate limiting и блокировка scanner User-Agent (см. [`deploy/nginx-security.conf`](../deploy/nginx-security.conf))



Общие зоны rate limit копируются один раз в `/etc/nginx/conf.d/askald-security.conf` (содержимое из `deploy/nginx-security.conf`).



После изменения конфига — redeploy и `nginx -t && systemctl reload nginx`.



---



## Защита API (боты, DDoS, подозрительные запросы)



Два слоя: **nginx** (первая линия) + **Fastify middleware** (резерв и фильтрация).



### Nginx



| Мера | Значение |

|------|----------|

| Общий лимит | 20 req/s на IP (burst 40) |

| OAuth `/auth/` | 5 req/min на IP (burst 3) |

| Upload `POST /photos` | 10 req/min на IP (burst 2) |

| Соединения | max 30 на IP |

| Scanner User-Agent | 403 (sqlmap, nikto, nmap, …) |

| Зонды | 404 для `.env`, `.git`, `wp-admin`, `phpmyadmin` |



### Fastify



| Мера | Файл |

|------|------|

| Security headers | `@fastify/helmet` в `backend/src/index.ts` |

| Rate limit (резервный) | `backend/src/plugins/rateLimit.ts` |

| Фильтр подозрительных запросов | `backend/src/plugins/security.ts` |

| IP ban (in-memory) | 20× 404/401 за 5 мин → бан 15 мин |



**Лимиты приложения (req/min):**



| Зона | По умолчанию | Маршруты |

|------|--------------|----------|

| global | 120 | все |

| auth | 10 | `/auth/*` |

| upload | 5 | `POST /photos` |

| export | 30 | `GET /export/photos/:token` |

| health | 60 | `GET /health` |



**Env-переменные:** `RATE_LIMIT_*`, `IP_BAN_*`, `SECURITY_ENABLED` — см. [`backend/.env.example`](../backend/.env.example).



**Ограничение:** self-hosted защита эффективна против L7 flood и ботов, но не против крупных volumetric DDoS.



---



## XSS и рендеринг



- Пользовательский текст через React (автоэкранирование).

- `dangerouslySetInnerHTML` не используется в `src/`.

- QR-сканер (`html5-qrcode`) — держать обновлённым.



---



## Чеклист при добавлении API



1. Серверная сессия / JWT с коротким TTL + refresh.

2. httpOnly, Secure, SameSite cookies.

3. HTTPS обязателен.

4. Подписанные export-токены (HMAC на сервере).

5. ~~Шифрование backup по желанию пользователя~~ — реализовано (v2).

6. Аудит зависимостей (`npm audit`).

7. ~~OAuth PKCE + state/nonce~~ — реализовано на фронтенде.



---



## Связанные файлы



| Назначение | Путь |

|------------|------|

| Security module | `src/shared/security/` |

| Legal / consent | `src/shared/legal/` |

| Auth store | `src/shared/stores/authStore.ts` |

| OAuth | `src/features/auth/api/oauth/` |

| Export tokens | `src/shared/api/local/exportPhotoTokenService.ts` |

| Backup crypto | `src/shared/security/backupCrypto.ts` |

| CSP | `index.html` |

| nginx | `deploy/nginx-home.conf`, `deploy/nginx-api.conf`, `deploy/nginx-security.conf` |

| API security plugins | `backend/src/plugins/security.ts`, `backend/src/plugins/rateLimit.ts` |

| Тесты ИБ | `src/shared/security/*.test.ts`, `importWarehouseBackup.test.ts` |

