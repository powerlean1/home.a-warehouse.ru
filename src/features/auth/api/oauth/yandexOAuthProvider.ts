import type { AuthSession } from '@/features/auth/model/types'
import type { User } from '@/entities/user'
import type { IOAuthProvider } from '@/features/auth/api/oauth/types'
import { clearPendingOAuth, readPendingOAuth, savePendingOAuth } from '@/features/auth/api/oauth/oauthPendingStorage'
import { generateCodeChallenge, generateCodeVerifier, generateOAuthState } from '@/features/auth/api/oauth/pkce'
import {
  buildYandexAuthorizeUrl,
  buildYandexAvatarUrl,
  exchangeYandexCode,
  fetchYandexUserInfo,
  getYandexRedirectUri,
  isYandexOAuthConfigured,
  parseYandexCallbackSearch,
} from '@/features/auth/api/oauth/yandexApi'
import { generateId, nowIso } from '@/shared/lib/id'
import { SESSION_TTL_MS } from '@/shared/security'
import yandexIcon from '@assets/icons/icon-yandex.png'

const YANDEX_CONFIG = {
  id: 'yandex' as const,
  label: 'Войти через Яндекс',
  iconSrc: yandexIcon,
  clientId: import.meta.env.VITE_YANDEX_CLIENT_ID,
  redirectUri: import.meta.env.VITE_YANDEX_REDIRECT_URI,
}

function createYandexSession(userId: string): AuthSession {
  const now = Date.now()
  return {
    userId,
    sessionId: generateId(),
    method: 'oauth',
    provider: 'yandex',
    createdAt: nowIso(),
    expiresAt: now + SESSION_TTL_MS,
  }
}

function mapYandexUserToAppUser(profile: {
  id: string
  first_name?: string
  last_name?: string
  default_avatar_id?: string
  is_avatar_empty?: boolean
}): User {
  const name = [profile.first_name, profile.last_name].filter(Boolean).join(' ').trim()

  return {
    id: `yandex-${profile.id}`,
    name: name || 'Пользователь Яндекса',
    avatarUrl: buildYandexAvatarUrl(profile),
    plan: 'free',
  }
}

export const yandexOAuthProvider: IOAuthProvider = {
  config: YANDEX_CONFIG,

  async startLogin(options) {
    if (!isYandexOAuthConfigured()) {
      throw new Error('Яндекс OAuth не настроен. Задайте VITE_YANDEX_CLIENT_ID.')
    }

    const state = generateOAuthState()
    const codeVerifier = generateCodeVerifier()
    const codeChallenge = await generateCodeChallenge(codeVerifier)
    const returnTo = options?.returnTo ?? '/'

    savePendingOAuth('yandex', { state, codeVerifier, returnTo })

    const authorizeUrl = await buildYandexAuthorizeUrl({
      state,
      codeChallenge,
      redirectUri: getYandexRedirectUri(),
    })

    window.location.assign(authorizeUrl)
  },

  async handleCallback(search) {
    const pending = readPendingOAuth('yandex')
    if (!pending) {
      throw new Error('Сессия авторизации истекла. Попробуйте войти снова.')
    }

    const callbackParams = parseYandexCallbackSearch(search)

    if (callbackParams.state !== pending.state) {
      clearPendingOAuth('yandex')
      throw new Error('Некорректный ответ Яндекс ID. Попробуйте войти снова.')
    }

    const tokens = await exchangeYandexCode({
      code: callbackParams.code,
      codeVerifier: pending.codeVerifier,
    })

    const yandexUser = await fetchYandexUserInfo(tokens.access_token)
    const user = mapYandexUserToAppUser(yandexUser)
    const session = createYandexSession(user.id)
    const returnTo = pending.returnTo

    clearPendingOAuth('yandex')

    return { session, user, returnTo }
  },
}

export function isYandexProviderConfigured(): boolean {
  return isYandexOAuthConfigured()
}
