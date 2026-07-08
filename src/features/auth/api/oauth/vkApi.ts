const VK_AUTH_URL = 'https://id.vk.ru/oauth2/auth'
const VK_USER_INFO_URL = 'https://id.vk.ru/oauth2/user_info'
const VK_AUTHORIZE_URL = 'https://id.vk.ru/authorize'

export interface VkTokenResponse {
  access_token: string
  refresh_token: string
  id_token?: string
  expires_in: number
  user_id: number
  state: string
  scope?: string
}

/** Минимальный scope VK ID: имя, фамилия, фото (без email и phone). */
export const VK_OAUTH_SCOPE = 'vkid.personal_info'

export interface VkUserProfile {
  user_id: string
  first_name: string
  last_name: string
  avatar?: string
}

export interface VkOAuthCallbackParams {
  code: string
  state: string
  deviceId: string
}

interface VkErrorResponse {
  error?: string
  error_description?: string
}

function getVkClientId(): string {
  const clientId = import.meta.env.VITE_VK_CLIENT_ID
  if (!clientId) {
    throw new Error('VK OAuth не настроен. Задайте VITE_VK_CLIENT_ID.')
  }
  return clientId
}

export function getVkRedirectUri(): string {
  return import.meta.env.VITE_VK_REDIRECT_URI ?? `${window.location.origin}/auth/callback/vk`
}

export function isVkOAuthConfigured(): boolean {
  return Boolean(import.meta.env.VITE_VK_CLIENT_ID)
}

export async function buildVkAuthorizeUrl(params: {
  state: string
  codeChallenge: string
  redirectUri?: string
}): Promise<string> {
  const url = new URL(VK_AUTHORIZE_URL)
  url.searchParams.set('response_type', 'code')
  url.searchParams.set('client_id', getVkClientId())
  url.searchParams.set('redirect_uri', params.redirectUri ?? getVkRedirectUri())
  url.searchParams.set('state', params.state)
  url.searchParams.set('code_challenge', params.codeChallenge)
  url.searchParams.set('code_challenge_method', 'S256')
  url.searchParams.set('scope', VK_OAUTH_SCOPE)
  return url.toString()
}

export function parseVkCallbackSearch(search: string): VkOAuthCallbackParams {
  const params = new URLSearchParams(search)

  const payloadRaw = params.get('payload')
  if (payloadRaw) {
    try {
      const payload = JSON.parse(payloadRaw) as {
        code?: string
        state?: string
        device_id?: string
        error?: string
        error_description?: string
      }

      if (payload.error) {
        throw new Error(payload.error_description ?? payload.error)
      }

      if (!payload.code || !payload.state || !payload.device_id) {
        throw new Error('Неполный ответ VK ID.')
      }

      return {
        code: payload.code,
        state: payload.state,
        deviceId: payload.device_id,
      }
    } catch (error) {
      if (error instanceof Error && error.message !== 'Неполный ответ VK ID.') {
        throw error
      }
      throw new Error('Не удалось разобрать ответ VK ID.')
    }
  }

  const error = params.get('error')
  if (error) {
    throw new Error(params.get('error_description') ?? error)
  }

  const code = params.get('code')
  const state = params.get('state')
  const deviceId = params.get('device_id')

  if (!code || !state || !deviceId) {
    throw new Error('Неполный ответ VK ID.')
  }

  return { code, state, deviceId }
}

async function postVkForm<T>(url: string, body: Record<string, string>): Promise<T> {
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
    throw new Error(`Не удалось связаться с VK ID: ${message}`)
  }

  let data: T & VkErrorResponse

  try {
    data = (await response.json()) as T & VkErrorResponse
  } catch {
    throw new Error('VK ID вернул некорректный ответ.')
  }

  if (!response.ok || data.error) {
    throw new Error(data.error_description ?? data.error ?? 'Ошибка VK ID.')
  }

  return data
}

export async function exchangeVkCode(params: {
  code: string
  state: string
  deviceId: string
  codeVerifier: string
  redirectUri?: string
}): Promise<VkTokenResponse> {
  return postVkForm<VkTokenResponse>(VK_AUTH_URL, {
    grant_type: 'authorization_code',
    client_id: getVkClientId(),
    code: params.code,
    code_verifier: params.codeVerifier,
    redirect_uri: params.redirectUri ?? getVkRedirectUri(),
    device_id: params.deviceId,
    state: params.state,
  })
}

export async function fetchVkUserInfo(accessToken: string): Promise<VkUserProfile> {
  const data = await postVkForm<{
    user: VkUserProfile & Record<string, unknown>
  }>(VK_USER_INFO_URL, {
    client_id: getVkClientId(),
    access_token: accessToken,
  })

  const { user_id, first_name, last_name, avatar } = data.user

  return {
    user_id,
    first_name,
    last_name,
    avatar,
  }
}
