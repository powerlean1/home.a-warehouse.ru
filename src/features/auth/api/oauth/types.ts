import type { AuthSession } from '@/features/auth/model/types'
import type { User } from '@/entities/user'
import type { OAuthProviderConfig, OAuthProviderId } from '@/features/auth/model/types'

export interface OAuthLoginOptions {
  returnTo?: string
}

export interface OAuthCallbackResult {
  session: AuthSession
  user: User
  returnTo: string
}

export interface IOAuthProvider {
  readonly config: OAuthProviderConfig
  startLogin(options?: OAuthLoginOptions): Promise<void>
  handleCallback?(search: string): Promise<OAuthCallbackResult>
}
export type OAuthProviderRegistry = Record<OAuthProviderId, IOAuthProvider>
