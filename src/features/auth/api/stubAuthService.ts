import type { IAuthService } from '@/features/auth/api/types'
import { getAuthService } from '@/features/auth/api/apiAuthService'
import { getOAuthProvider } from '@/features/auth/api/oauth'
import { isVkProviderConfigured } from '@/features/auth/api/oauth/vkOAuthProvider'
import { isYandexProviderConfigured } from '@/features/auth/api/oauth/yandexOAuthProvider'
import { isApiDataSource } from '@/shared/api/remote/client'
import { generateId, nowIso } from '@/shared/lib/id'
import { SESSION_TTL_MS } from '@/shared/security'
import type { OAuthProviderId } from '@/features/auth/model/types'

function createSession(provider: OAuthProviderId) {
  const now = Date.now()
  return {
    userId: 'user-1',
    sessionId: generateId(),
    method: 'oauth' as const,
    provider,
    createdAt: nowIso(),
    expiresAt: now + SESSION_TTL_MS,
  }
}

function isOAuthConfigured(provider: OAuthProviderId): boolean {
  if (isApiDataSource()) {
    return true
  }

  if (provider === 'vk') {
    return isVkProviderConfigured()
  }

  if (provider === 'yandex') {
    return isYandexProviderConfigured()
  }

  const config = getOAuthProvider(provider).config
  return Boolean(config.clientId)
}

export const stubAuthService: IAuthService = {
  async loginWithOAuth(provider, options) {
    if (isApiDataSource()) {
      return getAuthService().loginWithOAuth(provider, options)
    }

    if (isOAuthConfigured(provider)) {
      const oauthProvider = getOAuthProvider(provider)
      try {
        await oauthProvider.startLogin({ returnTo: options?.returnTo })
        return { ok: true, redirecting: true }
      } catch (error) {
        const message = error instanceof Error ? error.message : 'OAuth недоступен'
        return { ok: false, error: message }
      }
    }
    if (import.meta.env.DEV) {
      await new Promise((resolve) => setTimeout(resolve, 400))
      return {
        ok: true,
        session: createSession(provider),
      }
    }

    return {
      ok: false,
      error: 'OAuth не настроен. Задайте переменные окружения для выбранного провайдера.',
    }
  },

  async logout() {
    await new Promise((resolve) => setTimeout(resolve, 100))
  },
}
