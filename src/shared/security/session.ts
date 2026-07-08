import type { AuthSession } from '@/features/auth/model/types'
import { SESSION_TTL_MS } from '@/shared/security/constants'
import { nowIso } from '@/shared/lib/id'

export function isSessionValid(session: AuthSession | null | undefined): boolean {
  if (!session?.sessionId) return false
  if (session.expiresAt === undefined) return true
  return Date.now() < session.expiresAt
}

/** Нормализует устаревшие сессии без expiresAt / sessionId. */
export function normalizeSession(session: AuthSession): AuthSession | null {
  const normalized: AuthSession = {
    ...session,
    createdAt: session.createdAt ?? nowIso(),
    expiresAt: session.expiresAt ?? Date.now() + SESSION_TTL_MS,
  }

  if (!normalized.sessionId) return null
  if (!isSessionValid(normalized)) return null

  return normalized
}
