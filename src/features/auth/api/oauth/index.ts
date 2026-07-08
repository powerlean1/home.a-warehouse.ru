import type { OAuthProviderId } from '@/features/auth/model/types'
import type { OAuthProviderRegistry } from '@/features/auth/api/oauth/types'
import { vkOAuthProvider } from '@/features/auth/api/oauth/vkOAuthProvider'
import { yandexOAuthProvider } from '@/features/auth/api/oauth/yandexOAuthProvider'

export const oauthProviders: OAuthProviderRegistry = {
  vk: vkOAuthProvider,
  yandex: yandexOAuthProvider,
}

export function getOAuthProvider(id: OAuthProviderId) {
  return oauthProviders[id]
}

export { vkOAuthProvider, yandexOAuthProvider }
export type { IOAuthProvider, OAuthCallbackResult, OAuthLoginOptions, OAuthProviderRegistry } from '@/features/auth/api/oauth/types'
