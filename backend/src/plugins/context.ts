import type { FastifyReply, FastifyRequest } from 'fastify'
import type { S3Client } from '@aws-sdk/client-s3'
import type { Env } from '../config/env.js'
import type { Database } from '../db/index.js'
import { AppError } from '../lib/errors.js'
import { getUserBySession, SESSION_COOKIE } from '../modules/auth/service.js'

export interface AppContext {
  env: Env
  db: Database
  s3: S3Client | null
}

declare module 'fastify' {
  interface FastifyRequest {
    ctx: AppContext
    userId?: string
    sessionId?: string
  }
}

export function attachContext(ctx: AppContext) {
  return async function contextHook(request: FastifyRequest) {
    request.ctx = ctx
  }
}

export async function requireAuth(request: FastifyRequest, reply: FastifyReply) {
  const sessionId = request.cookies[SESSION_COOKIE]
  if (!sessionId) {
    return reply.status(401).send({ error: 'Unauthorized' })
  }

  const auth = await getUserBySession(request.ctx.db, sessionId)
  if (!auth) {
    reply.clearCookie(SESSION_COOKIE, cookieOptions(request.ctx.env))
    return reply.status(401).send({ error: 'Unauthorized' })
  }

  request.userId = auth.user.id
  request.sessionId = auth.session.id
}

export function cookieOptions(env: Env) {
  return {
    httpOnly: true,
    secure: env.NODE_ENV === 'production',
    sameSite: 'lax' as const,
    path: '/',
    ...(env.COOKIE_DOMAIN ? { domain: env.COOKIE_DOMAIN } : {}),
  }
}

export function handleRouteError(error: unknown, reply: FastifyReply) {
  if (error instanceof AppError) {
    return reply.status(error.statusCode).send({ error: error.message })
  }

  const message = error instanceof Error ? error.message : 'Internal server error'
  if (
    message.includes('not found') ||
    message.includes('Not found') ||
    message === 'Warehouse not found' ||
    message === 'Zone not found' ||
    message === 'Shelf not found' ||
    message === 'Box not found' ||
    message === 'Cell not found' ||
    message === 'Item not found' ||
    message === 'Photo not found'
  ) {
    return reply.status(404).send({ error: message })
  }

  console.error(error)
  return reply.status(500).send({ error: 'Internal server error' })
}
