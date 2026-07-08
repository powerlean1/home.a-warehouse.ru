import type { AuthResult, OAuthProviderId } from '@/features/auth/model/types'

export interface OAuthLoginOptions {
  returnTo?: string
}

export interface IAuthService {
  loginWithOAuth(provider: OAuthProviderId, options?: OAuthLoginOptions): Promise<AuthResult>
  logout(): Promise<void>
}