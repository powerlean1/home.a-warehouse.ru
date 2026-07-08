export type {
  AuthMethod,
  AuthResult,
  AuthSession,
  OAuthProviderId,
} from '@/features/auth/model/types'
export { useAuth } from '@/features/auth/hooks/useAuth'
export { OAuthLoginPanel } from '@/features/auth/ui/OAuthLoginPanel'
export { OAuthProviderButton } from '@/features/auth/ui/OAuthProviderButton'
export { AuthLegalFooter } from '@/features/auth/ui/AuthLegalFooter'
export { oauthProviders, getOAuthProvider } from '@/features/auth/api/oauth'
