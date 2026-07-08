import { describe, expect, it } from 'vitest'
import { SESSION_TTL_MS } from '@/shared/security/constants'
import { isSessionValid, normalizeSession } from '@/shared/security/session'
import type { AuthSession } from '@/features/auth/model/types'

describe('session security', () => {
  const baseSession: AuthSession = {
    userId: 'user-1',
    sessionId: 'sess-1',
    method: 'oauth',
    provider: 'vk',
    createdAt: '2026-01-01T00:00:00.000Z',
    expiresAt: Date.now() + SESSION_TTL_MS,
  }

  it('accepts valid session', () => {
    expect(isSessionValid(baseSession)).toBe(true)
  })

  it('rejects expired session', () => {
    expect(isSessionValid({ ...baseSession, expiresAt: Date.now() - 1 })).toBe(false)
  })

  it('normalizes legacy session without expiresAt', () => {
    const legacy = {
      userId: 'user-1',
      sessionId: 'sess-1',
      method: 'oauth' as const,
    }

    const normalized = normalizeSession(legacy as AuthSession)
    expect(normalized?.expiresAt).toBeGreaterThan(Date.now())
  })
})
