import type { AuthSession } from '@/features/auth/model/types'
import type { User } from '@/entities/user'
import type { IOAuthProvider } from '@/features/auth/api/oauth/types'
import { clearPendingOAuth, readPendingOAuth, savePendingOAuth } from '@/features/auth/api/oauth/oauthPendingStorage'
import { generateCodeChallenge, generateCodeVerifier, generateOAuthState } from '@/features/auth/api/oauth/pkce'
import {
  buildVkAuthorizeUrl,
  exchangeVkCode,
  fetchVkUserInfo,
  getVkRedirectUri,
  isVkOAuthConfigured,
  parseVkCallbackSearch,
} from '@/features/auth/api/oauth/vkApi'
import { generateId, nowIso } from '@/shared/lib/id'
import { SESSION_TTL_MS } from '@/shared/security'
import vkIcon from '@assets/icons/icon-vk.png'

const VK_CONFIG = {
  id: 'vk' as const,
  label: 'Войти через ВКонтакте',
  iconSrc: vkIcon,
  clientId: import.meta.env.VITE_VK_CLIENT_ID,
  redirectUri: import.meta.env.VITE_VK_REDIRECT_URI,
}

export interface VkOAuthLoginResult {
  session: AuthSession
  user: User
  returnTo: string
}

function createVkSession(userId: string): AuthSession {
  const now = Date.now()
  return {
    userId,
    sessionId: generateId(),
    method: 'oauth',
    provider: 'vk',
    createdAt: nowIso(),
    expiresAt: now + SESSION_TTL_MS,
  }
}

function mapVkUserToAppUser(vkUser: {
  user_id: string
  first_name: string
  last_name: string
  avatar?: string
}): User {
  const name = [vkUser.first_name, vkUser.last_name].filter(Boolean).join(' ').trim()

  return {
    id: `vk-${vkUser.user_id}`,
    name: name || 'Пользователь VK',
    avatarUrl: vkUser.avatar,
    plan: 'free',
  }
}

export const vkOAuthProvider: IOAuthProvider = {
  config: VK_CONFIG,

  async startLogin(options) {
    if (!isVkOAuthConfigured()) {
      throw new Error('VK OAuth не настроен. Задайте VITE_VK_CLIENT_ID.')
    }

    const state = generateOAuthState()
    const codeVerifier = generateCodeVerifier()
    const codeChallenge = await generateCodeChallenge(codeVerifier)
    const returnTo = options?.returnTo ?? '/'

    savePendingOAuth('vk', { state, codeVerifier, returnTo })

    const authorizeUrl = await buildVkAuthorizeUrl({
      state,
      codeChallenge,
      redirectUri: getVkRedirectUri(),
    })

    window.location.assign(authorizeUrl)
  },

  async handleCallback(search) {
    const pending = readPendingOAuth('vk')
    if (!pending) {
      throw new Error('Сессия авторизации истекла. Попробуйте войти снова.')
    }

    const callbackParams = parseVkCallbackSearch(search)

    if (callbackParams.state !== pending.state) {
      clearPendingOAuth('vk')
      throw new Error('Некорректный ответ VK ID. Попробуйте войти снова.')
    }

    const tokens = await exchangeVkCode({
      code: callbackParams.code,
      state: callbackParams.state,
      deviceId: callbackParams.deviceId,
      codeVerifier: pending.codeVerifier,
      redirectUri: getVkRedirectUri(),
    })

    const vkUser = await fetchVkUserInfo(tokens.access_token)
    const user = mapVkUserToAppUser(vkUser)
    const session = createVkSession(user.id)
    const returnTo = pending.returnTo

    clearPendingOAuth('vk')

    return { session, user, returnTo }
  },
}

export function isVkProviderConfigured(): boolean {
  return isVkOAuthConfigured()
}
