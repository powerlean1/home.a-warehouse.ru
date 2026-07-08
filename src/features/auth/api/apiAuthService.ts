import type { IAuthService, OAuthLoginOptions } from '@/features/auth/api/types'
import type { OAuthProviderId } from '@/features/auth/model/types'
import type { User } from '@/entities/user'
import { apiRequest, getApiBaseUrlForLinks, isApiDataSource } from '@/shared/api/remote/client'
import { stubAuthService } from '@/features/auth/api/stubAuthService'

interface AuthMeResponse {
  user: User
  session: {
    userId: string
    sessionId: string
    method: 'oauth'
    provider?: OAuthProviderId
    createdAt: string
    expiresAt: number
  }
}

function getApiAuthStartUrl(provider: OAuthProviderId, returnTo?: string): string {
  const base = getApiBaseUrlForLinks()
  const params = new URLSearchParams()
  if (returnTo) {
    params.set('returnTo', returnTo)
  }
  const query = params.toString()
  return `${base}/auth/${provider}/start${query ? `?${query}` : ''}`
}

export const apiAuthService: IAuthService = {
  async loginWithOAuth(provider, options?: OAuthLoginOptions) {
    const returnTo = options?.returnTo ?? '/'
    window.location.assign(getApiAuthStartUrl(provider, returnTo))
    return { ok: true, redirecting: true }
  },

  async logout() {
    await apiRequest('/auth/logout', { method: 'POST' })
  },
}

export async function fetchAuthMe(): Promise<AuthMeResponse | null> {
  try {
    return await apiRequest<AuthMeResponse>('/auth/me')
  } catch {
    return null
  }
}

export function getAuthService(): IAuthService {
  if (isApiDataSource()) {
    return apiAuthService
  }
  return stubAuthService
}

export function isBackendAuthConfigured(): boolean {
  if (!isApiDataSource()) {
    return false
  }
  return Boolean(import.meta.env.VITE_API_BASE_URL || import.meta.env.DEV)
}
