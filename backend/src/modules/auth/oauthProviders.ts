const YANDEX_AUTHORIZE_URL = 'https://oauth.yandex.com/authorize'
const YANDEX_TOKEN_URL = 'https://oauth.yandex.com/token'
const YANDEX_USER_INFO_URL = 'https://login.yandex.ru/info'
const YANDEX_OAUTH_SCOPE = 'login:info login:avatar'

const VK_AUTHORIZE_URL = 'https://id.vk.ru/authorize'
const VK_AUTH_URL = 'https://id.vk.ru/oauth2/auth'
const VK_USER_INFO_URL = 'https://id.vk.ru/oauth2/user_info'
const VK_OAUTH_SCOPE = 'vkid.personal_info'

interface YandexTokenResponse {
  access_token: string
}

interface YandexUserProfile {
  id: string
  real_name?: string
  display_name?: string
  first_name?: string
  last_name?: string
  default_avatar_id?: string
  is_avatar_empty?: boolean
}

interface VkTokenResponse {
  access_token: string
}

interface VkUserProfile {
  user_id: string
  first_name: string
  last_name: string
  avatar?: string
}

async function postForm<T>(url: string, body: Record<string, string>): Promise<T> {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams(body),
  })

  const data = (await response.json()) as T & { error?: string; error_description?: string }
  if (!response.ok || data.error) {
    throw new Error(data.error_description ?? data.error ?? 'OAuth provider error')
  }

  return data
}

export function buildYandexAuthorizeUrl(params: {
  clientId: string
  redirectUri: string
  state: string
  codeChallenge: string
}): string {
  const url = new URL(YANDEX_AUTHORIZE_URL)
  url.searchParams.set('response_type', 'code')
  url.searchParams.set('client_id', params.clientId)
  url.searchParams.set('redirect_uri', params.redirectUri)
  url.searchParams.set('state', params.state)
  url.searchParams.set('code_challenge', params.codeChallenge)
  url.searchParams.set('code_challenge_method', 'S256')
  url.searchParams.set('scope', YANDEX_OAUTH_SCOPE)
  return url.toString()
}

export async function exchangeYandexCode(params: {
  clientId: string
  code: string
  codeVerifier: string
  redirectUri: string
}): Promise<YandexTokenResponse> {
  return postForm<YandexTokenResponse>(YANDEX_TOKEN_URL, {
    grant_type: 'authorization_code',
    client_id: params.clientId,
    code: params.code,
    code_verifier: params.codeVerifier,
    redirect_uri: params.redirectUri,
  })
}

function buildYandexAvatarUrl(profile: Pick<YandexUserProfile, 'default_avatar_id' | 'is_avatar_empty'>) {
  if (profile.is_avatar_empty || !profile.default_avatar_id) return undefined
  return `https://avatars.yandex.net/get-yapic/${profile.default_avatar_id}/islands-200`
}

export async function fetchYandexUserInfo(accessToken: string): Promise<{
  providerUserId: string
  name: string
  avatarUrl?: string
}> {
  const response = await fetch(`${YANDEX_USER_INFO_URL}?format=json`, {
    headers: { Authorization: `OAuth ${accessToken}` },
  })

  const profile = (await response.json()) as YandexUserProfile & {
    error?: string
    error_description?: string
  }

  if (!response.ok || profile.error) {
    throw new Error(profile.error_description ?? profile.error ?? 'Yandex user info error')
  }

  const name =
    profile.real_name?.trim() ||
    profile.display_name?.trim() ||
    [profile.first_name, profile.last_name].filter(Boolean).join(' ').trim() ||
    'Пользователь Яндекса'

  return {
    providerUserId: profile.id,
    name,
    avatarUrl: buildYandexAvatarUrl(profile),
  }
}

export function buildVkAuthorizeUrl(params: {
  clientId: string
  redirectUri: string
  state: string
  codeChallenge: string
}): string {
  const url = new URL(VK_AUTHORIZE_URL)
  url.searchParams.set('response_type', 'code')
  url.searchParams.set('client_id', params.clientId)
  url.searchParams.set('redirect_uri', params.redirectUri)
  url.searchParams.set('state', params.state)
  url.searchParams.set('code_challenge', params.codeChallenge)
  url.searchParams.set('code_challenge_method', 'S256')
  url.searchParams.set('scope', VK_OAUTH_SCOPE)
  return url.toString()
}

export async function exchangeVkCode(params: {
  clientId: string
  code: string
  codeVerifier: string
  redirectUri: string
  state: string
  deviceId: string
}): Promise<VkTokenResponse> {
  return postForm<VkTokenResponse>(VK_AUTH_URL, {
    grant_type: 'authorization_code',
    client_id: params.clientId,
    code: params.code,
    code_verifier: params.codeVerifier,
    redirect_uri: params.redirectUri,
    device_id: params.deviceId,
    state: params.state,
  })
}

export async function fetchVkUserInfo(
  clientId: string,
  accessToken: string,
): Promise<{ providerUserId: string; name: string; avatarUrl?: string }> {
  const data = await postForm<{ user: VkUserProfile }>(VK_USER_INFO_URL, {
    client_id: clientId,
    access_token: accessToken,
  })

  const { user_id, first_name, last_name, avatar } = data.user
  const name = [first_name, last_name].filter(Boolean).join(' ').trim() || 'Пользователь VK'

  return {
    providerUserId: user_id,
    name,
    avatarUrl: avatar,
  }
}

export function parseVkCallback(searchParams: URLSearchParams): {
  code: string
  state: string
  deviceId: string
} {
  const payloadRaw = searchParams.get('payload')
  if (payloadRaw) {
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
      throw new Error('Incomplete VK callback')
    }

    return { code: payload.code, state: payload.state, deviceId: payload.device_id }
  }

  const error = searchParams.get('error')
  if (error) {
    throw new Error(searchParams.get('error_description') ?? error)
  }

  const code = searchParams.get('code')
  const state = searchParams.get('state')
  const deviceId = searchParams.get('device_id')

  if (!code || !state || !deviceId) {
    throw new Error('Incomplete VK callback')
  }

  return { code, state, deviceId }
}
