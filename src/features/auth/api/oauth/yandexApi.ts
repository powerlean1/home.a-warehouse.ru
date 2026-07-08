const YANDEX_AUTHORIZE_URL = 'https://oauth.yandex.com/authorize'
const YANDEX_TOKEN_URL = 'https://oauth.yandex.com/token'
const YANDEX_USER_INFO_URL = 'https://login.yandex.ru/info'

/** Имя, фамилия и аватар — без email и телефона. */
export const YANDEX_OAUTH_SCOPE = 'login:info login:avatar'

export interface YandexTokenResponse {
  token_type: string
  access_token: string
  expires_in: number
  refresh_token?: string
  scope?: string
}

export interface YandexUserProfile {
  id: string
  first_name?: string
  last_name?: string
  default_avatar_id?: string
  is_avatar_empty?: boolean
}

export interface YandexOAuthCallbackParams {
  code: string
  state: string
}

interface YandexErrorResponse {
  error?: string
  error_description?: string
}

function getYandexClientId(): string {
  const clientId = import.meta.env.VITE_YANDEX_CLIENT_ID
  if (!clientId) {
    throw new Error('Яндекс OAuth не настроен. Задайте VITE_YANDEX_CLIENT_ID.')
  }
  return clientId
}

export function getYandexRedirectUri(): string {
  return import.meta.env.VITE_YANDEX_REDIRECT_URI ?? `${window.location.origin}/auth/callback/yandex`
}

export function isYandexOAuthConfigured(): boolean {
  return Boolean(import.meta.env.VITE_YANDEX_CLIENT_ID)
}

export async function buildYandexAuthorizeUrl(params: {
  state: string
  codeChallenge: string
  redirectUri?: string
}): Promise<string> {
  const url = new URL(YANDEX_AUTHORIZE_URL)
  url.searchParams.set('response_type', 'code')
  url.searchParams.set('client_id', getYandexClientId())
  url.searchParams.set('redirect_uri', params.redirectUri ?? getYandexRedirectUri())
  url.searchParams.set('state', params.state)
  url.searchParams.set('code_challenge', params.codeChallenge)
  url.searchParams.set('code_challenge_method', 'S256')
  url.searchParams.set('scope', YANDEX_OAUTH_SCOPE)
  return url.toString()
}

export function parseYandexCallbackSearch(search: string): YandexOAuthCallbackParams {
  const params = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search)

  const error = params.get('error')
  if (error) {
    throw new Error(params.get('error_description') ?? error)
  }

  const code = params.get('code')
  const state = params.get('state')

  if (!code || !state) {
    throw new Error('Неполный ответ Яндекс ID.')
  }

  return { code, state }
}

async function postYandexForm<T>(url: string, body: Record<string, string>): Promise<T> {
  let response: Response

  try {
    response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams(body),
    })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Сетевая ошибка'
    throw new Error(`Не удалось связаться с Яндекс ID: ${message}`)
  }

  let data: T & YandexErrorResponse

  try {
    data = (await response.json()) as T & YandexErrorResponse
  } catch {
    throw new Error('Яндекс ID вернул некорректный ответ.')
  }

  if (!response.ok || data.error) {
    throw new Error(data.error_description ?? data.error ?? 'Ошибка Яндекс ID.')
  }

  return data
}

export async function exchangeYandexCode(params: {
  code: string
  codeVerifier: string
}): Promise<YandexTokenResponse> {
  return postYandexForm<YandexTokenResponse>(YANDEX_TOKEN_URL, {
    grant_type: 'authorization_code',
    client_id: getYandexClientId(),
    code: params.code,
    code_verifier: params.codeVerifier,
  })
}

export function buildYandexAvatarUrl(profile: Pick<YandexUserProfile, 'default_avatar_id' | 'is_avatar_empty'>) {
  if (!profile.default_avatar_id || profile.is_avatar_empty) {
    return undefined
  }

  return `https://avatars.yandex.net/get-yapic/${profile.default_avatar_id}/islands-200`
}

export async function fetchYandexUserInfo(accessToken: string): Promise<YandexUserProfile> {
  let response: Response

  try {
    response = await fetch(`${YANDEX_USER_INFO_URL}?format=json`, {
      headers: {
        Authorization: `OAuth ${accessToken}`,
      },
    })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Сетевая ошибка'
    throw new Error(`Не удалось связаться с Яндекс ID: ${message}`)
  }

  let data: YandexUserProfile & YandexErrorResponse

  try {
    data = (await response.json()) as YandexUserProfile & YandexErrorResponse
  } catch {
    throw new Error('Яндекс ID вернул некорректный ответ.')
  }

  if (!response.ok || data.error) {
    throw new Error(data.error_description ?? data.error ?? 'Ошибка Яндекс ID.')
  }

  return {
    id: data.id,
    first_name: data.first_name,
    last_name: data.last_name,
    default_avatar_id: data.default_avatar_id,
    is_avatar_empty: data.is_avatar_empty,
  }
}
