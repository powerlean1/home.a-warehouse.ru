# Настройка авторизации через Яндекс ID

Askald Home использует [Яндекс OAuth](https://yandex.com/dev/id/doc/ru/) (Authorization Code + PKCE) для входа через Яндекс. Обмен кода на токен выполняется на фронтенде — **client_secret** в приложении не нужен.

---

## 1. Создайте OAuth-приложение

1. Откройте [oauth.yandex.ru](https://oauth.yandex.ru/) → **Создать приложение**.
2. Выберите тип: **Для авторизации пользователя**.
3. Платформа: **Веб-сервисы**.
4. Укажите **Redirect URI**:

| Окружение | Redirect URI |
|-----------|--------------|
| Локальная разработка | `http://localhost:5173/auth/callback/yandex` |
| Продакшен | `https://home.a-warehouse.ru/auth/callback/yandex` |

5. В правах доступа включите только:
   - **Имя, фамилия, пол** (`login:info`)
   - **Аватар** (`login:avatar`)

   Email, телефон и дата рождения **не включайте**.

6. Скопируйте **ID приложения** (`client_id`).

Документация: [Получение кода из URL](https://yandex.com/dev/id/doc/ru/codes/code-url).

---

## 2. Переменные окружения

```env
VITE_YANDEX_CLIENT_ID=ваш_id_приложения
```

`VITE_YANDEX_REDIRECT_URI` — только если callback отличается от `{origin}/auth/callback/yandex`.

---

## 3. Проверка

```bash
npm run dev
```

1. Откройте http://localhost:5173/login
2. Нажмите «Войти через Яндекс»
3. После входа — редирект на `/auth/callback/yandex` → главная с именем и аватаром

В dev **без** `VITE_YANDEX_CLIENT_ID` кнопка работает как stub.

---

## 4. Деплой

```bash
npm run build
.\deploy\deploy.ps1
```

Убедитесь, что в настройках Яндекса добавлен redirect `https://home.a-warehouse.ru/auth/callback/yandex`.

---

## Как это работает

```mermaid
sequenceDiagram
  participant User
  participant App as Askald Home
  participant Yandex as Яндекс OAuth

  User->>App: «Войти через Яндекс»
  App->>Yandex: /authorize (PKCE)
  Yandex->>User: Форма входа
  User->>Yandex: Разрешить
  Yandex->>App: /auth/callback/yandex?code=...
  App->>Yandex: POST /token
  Yandex->>App: access_token
  App->>Yandex: GET /info
  Yandex->>App: имя, avatar_id
  App->>User: Сессия + главная
```
