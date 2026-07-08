import type { FastifyInstance } from 'fastify'
import {
  buildVkAuthorizeUrl,
  buildYandexAuthorizeUrl,
  exchangeVkCode,
  exchangeYandexCode,
  fetchVkUserInfo,
  fetchYandexUserInfo,
  parseVkCallback,
} from '../auth/oauthProviders.js'
import {
  consumeOAuthPending,
  createSession,
  deleteSession,
  findOrCreateUser,
  getUserBySession,
  revokeExportTokensBySession,
  saveOAuthPending,
  SESSION_COOKIE,
} from '../auth/service.js'
import { generateCodeChallenge, generateCodeVerifier, generateOAuthState } from '../../lib/pkce.js'
import { cookieOptions, handleRouteError, requireAuth } from '../../plugins/context.js'

type Provider = 'yandex' | 'vk'

function getProvider(value: string): Provider | null {
  return value === 'yandex' || value === 'vk' ? value : null
}

function sanitizeReturnTo(env: { FRONTEND_URL: string }, returnTo?: string): string {
  if (!returnTo || !returnTo.startsWith('/')) {
    return env.FRONTEND_URL
  }
  return `${env.FRONTEND_URL}${returnTo}`
}

/** Must match redirect URIs registered in VK ID / Yandex OAuth apps. */
function getOAuthRedirectUri(env: { FRONTEND_URL: string }, provider: Provider): string {
  return `${env.FRONTEND_URL}/auth/callback/${provider}`
}

export async function registerAuthRoutes(app: FastifyInstance) {
  app.get('/auth/me', { preHandler: requireAuth }, async (request, reply) => {
    try {
      const auth = await getUserBySession(request.ctx.db, request.sessionId!)
      if (!auth) {
        return reply.status(401).send({ error: 'Unauthorized' })
      }

      return {
        user: {
          id: auth.user.id,
          name: auth.user.name,
          avatarUrl: auth.user.avatarUrl ?? undefined,
          plan: 'free' as const,
        },
        session: {
          userId: auth.user.id,
          sessionId: auth.session.id,
          method: 'oauth' as const,
          provider: auth.user.provider,
          createdAt: auth.session.createdAt,
          expiresAt: auth.session.expiresAt,
        },
      }
    } catch (error) {
      return handleRouteError(error, reply)
    }
  })

  app.get<{ Params: { provider: string }; Querystring: { returnTo?: string } }>(
    '/auth/:provider/start',
    async (request, reply) => {
      try {
        const provider = getProvider(request.params.provider)
        if (!provider) {
          return reply.status(400).send({ error: 'Unknown provider' })
        }

        const { env, db } = request.ctx
        const state = generateOAuthState()
        const codeVerifier = generateCodeVerifier()
        const codeChallenge = generateCodeChallenge(codeVerifier)
        const returnTo = sanitizeReturnTo(env, request.query.returnTo)

        await saveOAuthPending(db, {
          state,
          provider,
          codeVerifier,
          returnTo,
        })

        const redirectUri = getOAuthRedirectUri(env, provider)

        if (provider === 'yandex') {
          if (!env.YANDEX_CLIENT_ID) {
            return reply.status(503).send({ error: 'Yandex OAuth is not configured' })
          }

          const url = buildYandexAuthorizeUrl({
            clientId: env.YANDEX_CLIENT_ID,
            redirectUri,
            state,
            codeChallenge,
          })
          return reply.redirect(url)
        }

        if (!env.VK_CLIENT_ID) {
          return reply.status(503).send({ error: 'VK OAuth is not configured' })
        }

        const url = buildVkAuthorizeUrl({
          clientId: env.VK_CLIENT_ID,
          redirectUri,
          state,
          codeChallenge,
        })
        return reply.redirect(url)
      } catch (error) {
        return handleRouteError(error, reply)
      }
    },
  )

  app.get<{ Params: { provider: string } }>('/auth/:provider/callback', async (request, reply) => {
    try {
      const provider = getProvider(request.params.provider)
      if (!provider) {
        return reply.status(400).send({ error: 'Unknown provider' })
      }

      const { env, db } = request.ctx
      const searchParams = new URL(request.url, env.OAUTH_REDIRECT_BASE).searchParams
      const state = searchParams.get('state')

      if (!state) {
        return reply.redirect(`${env.FRONTEND_URL}/login?error=oauth`)
      }

      const pending = await consumeOAuthPending(db, state)
      if (!pending || pending.provider !== provider) {
        return reply.redirect(`${env.FRONTEND_URL}/login?error=oauth`)
      }

      let profile: { providerUserId: string; name: string; avatarUrl?: string }

      if (provider === 'yandex') {
        const code = searchParams.get('code')
        const error = searchParams.get('error')
        if (error) {
          return reply.redirect(`${env.FRONTEND_URL}/login?error=oauth`)
        }
        if (!code || !env.YANDEX_CLIENT_ID) {
          return reply.redirect(`${env.FRONTEND_URL}/login?error=oauth`)
        }

        const redirectUri = getOAuthRedirectUri(env, 'yandex')
        const tokens = await exchangeYandexCode({
          clientId: env.YANDEX_CLIENT_ID,
          code,
          codeVerifier: pending.codeVerifier,
          redirectUri,
        })
        profile = await fetchYandexUserInfo(tokens.access_token)
      } else {
        if (!env.VK_CLIENT_ID) {
          return reply.redirect(`${env.FRONTEND_URL}/login?error=oauth`)
        }

        const callback = parseVkCallback(searchParams)
        const redirectUri = getOAuthRedirectUri(env, 'vk')
        const tokens = await exchangeVkCode({
          clientId: env.VK_CLIENT_ID,
          code: callback.code,
          codeVerifier: pending.codeVerifier,
          redirectUri,
          state: callback.state,
          deviceId: callback.deviceId,
        })
        profile = await fetchVkUserInfo(env.VK_CLIENT_ID, tokens.access_token)
      }

      const user = await findOrCreateUser(db, {
        provider,
        providerUserId: profile.providerUserId,
        name: profile.name,
        avatarUrl: profile.avatarUrl,
      })

      const session = await createSession(db, env, user.id)
      reply.setCookie(SESSION_COOKIE, session.id, {
        ...cookieOptions(env),
        expires: new Date(session.expiresAt),
      })

      return reply.redirect(pending.returnTo)
    } catch (error) {
      console.error('OAuth callback error:', error)
      return reply.redirect(`${request.ctx.env.FRONTEND_URL}/login?error=oauth`)
    }
  })

  app.post('/auth/logout', { preHandler: requireAuth }, async (request, reply) => {
    try {
      if (request.sessionId) {
        await revokeExportTokensBySession(request.ctx.db, request.sessionId)
        await deleteSession(request.ctx.db, request.sessionId)
      }

      reply.clearCookie(SESSION_COOKIE, cookieOptions(request.ctx.env))
      return { ok: true }
    } catch (error) {
      return handleRouteError(error, reply)
    }
  })
}
