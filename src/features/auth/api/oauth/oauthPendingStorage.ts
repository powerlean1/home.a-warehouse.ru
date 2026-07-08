import type { OAuthProviderId } from '@/features/auth/model/types'

const PREFIX = 'askald-oauth'

interface PendingOAuthData {
  state: string
  codeVerifier: string
  returnTo: string
}

function key(provider: OAuthProviderId, field: string) {
  return `${PREFIX}-${provider}-${field}`
}

export function savePendingOAuth(
  provider: OAuthProviderId,
  data: PendingOAuthData,
): void {
  sessionStorage.setItem(key(provider, 'state'), data.state)
  sessionStorage.setItem(key(provider, 'code-verifier'), data.codeVerifier)
  sessionStorage.setItem(key(provider, 'return-to'), data.returnTo)
}

export function readPendingOAuth(provider: OAuthProviderId): PendingOAuthData | null {
  const state = sessionStorage.getItem(key(provider, 'state'))
  const codeVerifier = sessionStorage.getItem(key(provider, 'code-verifier'))
  const returnTo = sessionStorage.getItem(key(provider, 'return-to')) ?? '/'

  if (!state || !codeVerifier) return null

  return { state, codeVerifier, returnTo }
}

export function clearPendingOAuth(provider: OAuthProviderId): void {
  sessionStorage.removeItem(key(provider, 'state'))
  sessionStorage.removeItem(key(provider, 'code-verifier'))
  sessionStorage.removeItem(key(provider, 'return-to'))
}
