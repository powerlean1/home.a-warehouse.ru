export type AuthMethod = 'oauth'

export type OAuthProviderId = 'vk' | 'yandex'

export interface AuthSession {
  userId: string
  sessionId: string
  method: AuthMethod
  provider?: OAuthProviderId
  createdAt: string
  expiresAt: number
}

export interface AuthResult {
  ok: boolean
  session?: AuthSession
  error?: string
  /** OAuth redirect started — session is not created yet. */
  redirecting?: boolean
}

export interface OAuthProviderConfig {
  id: OAuthProviderId
  label: string
  iconSrc: string
  clientId?: string
  redirectUri?: string
  /** @deprecated Используйте clientId + redirectUri; URL собирается автоматически. */
  authorizeUrl?: string
}
