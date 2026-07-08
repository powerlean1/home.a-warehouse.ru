import { z } from 'zod'

const envSchema = z.object({
  PORT: z.coerce.number().default(3000),
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  DATABASE_URL: z.string().min(1),
  CORS_ORIGINS: z.string().default('http://localhost:5173'),
  COOKIE_DOMAIN: z.string().optional(),
  SESSION_TTL_MS: z.coerce.number().default(30 * 24 * 60 * 60 * 1000),
  EXPORT_TOKEN_TTL_MS: z.coerce.number().default(30 * 24 * 60 * 60 * 1000),
  OAUTH_REDIRECT_BASE: z.string().url(),
  FRONTEND_URL: z.string().url(),
  YANDEX_CLIENT_ID: z.string().optional(),
  VK_CLIENT_ID: z.string().optional(),
  S3_ENDPOINT: z.string().url().optional(),
  S3_REGION: z.string().default('ru-central1'),
  S3_BUCKET: z.string().optional(),
  S3_ACCESS_KEY: z.string().optional(),
  S3_SECRET_KEY: z.string().optional(),
  S3_FORCE_PATH_STYLE: z
    .string()
    .optional()
    .transform((v) => v === 'true' || v === '1'),
  RATE_LIMIT_MAX: z.coerce.number().default(120),
  RATE_LIMIT_AUTH_MAX: z.coerce.number().default(10),
  RATE_LIMIT_UPLOAD_MAX: z.coerce.number().default(5),
  RATE_LIMIT_EXPORT_MAX: z.coerce.number().default(30),
  RATE_LIMIT_HEALTH_MAX: z.coerce.number().default(60),
  IP_BAN_THRESHOLD: z.coerce.number().default(20),
  IP_BAN_WINDOW_MS: z.coerce.number().default(5 * 60 * 1000),
  IP_BAN_DURATION_MS: z.coerce.number().default(15 * 60 * 1000),
  SECURITY_ENABLED: z
    .string()
    .optional()
    .transform((v) => v !== 'false' && v !== '0'),
})

export type Env = z.infer<typeof envSchema>

export function loadEnv(): Env {
  const parsed = envSchema.safeParse(process.env)
  if (!parsed.success) {
    console.error('Invalid environment:', parsed.error.flatten().fieldErrors)
    throw new Error('Invalid environment configuration')
  }
  return parsed.data
}

export function getCorsOrigins(env: Env): string[] {
  return env.CORS_ORIGINS.split(',').map((origin) => origin.trim()).filter(Boolean)
}

export function isS3Configured(env: Env): boolean {
  return Boolean(
    env.S3_ENDPOINT && env.S3_BUCKET && env.S3_ACCESS_KEY && env.S3_SECRET_KEY,
  )
}
