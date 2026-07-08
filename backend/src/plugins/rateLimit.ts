import type { FastifyInstance, FastifyRequest } from 'fastify'
import rateLimit from '@fastify/rate-limit'
import type { Env } from '../config/env.js'

function getRateLimitMax(request: FastifyRequest, env: Env): number {
  const path = request.url.split('?')[0] ?? request.url

  if (path === '/health') {
    return env.RATE_LIMIT_HEALTH_MAX
  }

  if (path.startsWith('/auth')) {
    return env.RATE_LIMIT_AUTH_MAX
  }

  if (request.method === 'POST' && path === '/photos') {
    return env.RATE_LIMIT_UPLOAD_MAX
  }

  if (path.startsWith('/export/photos/')) {
    return env.RATE_LIMIT_EXPORT_MAX
  }

  return env.RATE_LIMIT_MAX
}

export async function registerRateLimit(app: FastifyInstance, env: Env) {
  await app.register(rateLimit, {
    global: true,
    timeWindow: '1 minute',
    max: (request) => getRateLimitMax(request, env),
    keyGenerator: (request) => request.ip,
    errorResponseBuilder: (_request, context) => ({
      error: 'Too Many Requests',
      retryAfter: context.after,
    }),
  })
}
