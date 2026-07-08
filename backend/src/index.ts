import Fastify from 'fastify'
import cookie from '@fastify/cookie'
import cors from '@fastify/cors'
import helmet from '@fastify/helmet'
import multipart from '@fastify/multipart'
import { loadEnv, getCorsOrigins } from './config/env.js'
import { createDb } from './db/index.js'
import { createS3Client } from './lib/s3.js'
import { registerAuthRoutes } from './modules/auth/routes.js'
import { registerPhotoRoutes } from './modules/photos/routes.js'
import { registerWarehouseRoutes } from './modules/warehouses/routes.js'
import { attachContext } from './plugins/context.js'
import { registerRateLimit } from './plugins/rateLimit.js'
import { securityFilter, trackSuspiciousResponses } from './plugins/security.js'

async function main() {
  const env = loadEnv()
  const { db, client } = createDb(env)
  const s3 = createS3Client(env)

  const app = Fastify({
    logger: env.NODE_ENV !== 'test',
    trustProxy: true,
  })

  await app.register(cors, {
    origin: getCorsOrigins(env),
    credentials: true,
  })

  await app.register(helmet, {
    contentSecurityPolicy: false,
  })

  await registerRateLimit(app, env)

  await app.register(cookie)
  await app.register(multipart, {
    limits: {
      fileSize: 10 * 1024 * 1024,
    },
  })

  const ctx = { env, db, s3 }
  app.addHook('onRequest', attachContext(ctx))
  app.addHook('onRequest', securityFilter(env))
  app.addHook('onResponse', trackSuspiciousResponses(env))

  app.get('/health', async () => ({ ok: true }))

  await registerAuthRoutes(app)
  await registerWarehouseRoutes(app)
  await registerPhotoRoutes(app)
  const shutdown = async () => {
    await app.close()
    await client.end()
    process.exit(0)
  }

  process.on('SIGINT', shutdown)
  process.on('SIGTERM', shutdown)

  await app.listen({ port: env.PORT, host: '0.0.0.0' })
  console.log(`API listening on http://0.0.0.0:${env.PORT}`)
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
