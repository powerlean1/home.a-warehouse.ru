# Настройка авторизации через VK ID

Askald Home использует [VK ID](https://id.vk.com) (OAuth 2.1 + PKCE) для входа через ВКонтакте. Обмен кода на токен выполняется на фронтенде — приложение должно быть **публичным**.

---

## 1. Создайте приложение VK ID

1. Откройте [кабинет VK ID](https://id.vk.com/about/business/go/docs/ru/vkid/latest/vk-id/connection/create-application).
2. Создайте приложение типа **Web**.
3. Выберите тип клиента: **публичное** (для SPA без бэкенда).
4. В настройках укажите **доверенный Redirect URL**:

| Окружение | Redirect URL |
|-----------|--------------|
| Локальная разработка | `http://localhost:5173/auth/callback/vk` |
| Продакшен | `https://home.a-warehouse.ru/auth/callback/vk` |

5. Скопируйте **ID приложения** (`client_id`).

Приложение запрашивает только минимальный scope `vkid.personal_info` — **имя, фамилия и фото**. Email и телефон не запрашиваются.

Документация VK: [авторизация без SDK для Web](https://id.vk.com/about/business/go/docs/ru/vkid/latest/vk-id/connection/start-integration/auth-without-sdk/auth-without-sdk-web).

---

## 2. Переменные окружения

Скопируйте `.env.example` в `.env` и заполните:

```env
VITE_VK_CLIENT_ID=ваш_id_приложения
```

`VITE_VK_REDIRECT_URI` нужен только если callback-адрес отличается от `{origin}/auth/callback/vk` (например, другой порт при `vite preview`).

---

## 3. Проверка локально

```bash
npm run dev
```

1. Откройте http://localhost:5173/login
2. Нажмите «Войти через ВКонтакте»
3. После входа VK перенаправит на `/auth/callback/vk`
4. Приложение обменяет код на токен и откроет главную страницу

В dev-режиме **без** `VITE_VK_CLIENT_ID` кнопка VK работает как stub (мгновенный вход с тестовым пользователем).

---

## 4. Деплой на продакшен

### Режим API (`VITE_DATA_SOURCE=api`)

OAuth выполняется на бэкенде. Redirect URL **тот же**, что и для локального режима:

`https://home.a-warehouse.ru/auth/callback/vk`

Nginx проксирует этот путь на API. Дополнительный redirect в кабинете VK ID не нужен.

### Локальный режим (SPA)

Перед сборкой задайте переменные (или положите `.env` на машине сборки):

```env
VITE_VK_CLIENT_ID=ваш_id_приложения
```

```bash
npm run build
.\deploy\deploy.ps1
```

Убедитесь, что в настройках VK ID добавлен redirect `https://home.a-warehouse.ru/auth/callback/vk`.

---

## Как это работает

```mermaid
sequenceDiagram
  participant User
  participant App as Askald Home
  participant VK as VK ID

  User->>App: Нажать «Войти через ВК»
  App->>App: PKCE: state, code_verifier
  App->>VK: redirect /authorize
  VK->>User: Форма входа
  User->>VK: Разрешить доступ
  VK->>App: /auth/callback/vk?payload=...
  App->>VK: POST /oauth2/auth (code + verifier)
  VK->>App: access_token
  App->>VK: POST /oauth2/user_info
  VK->>App: имя, аватар
  App->>User: Сессия + редирект на главную
```

---

## Яндекс

Подробная инструкция: [oauth-yandex-setup.md](./oauth-yandex-setup.md).
