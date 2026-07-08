/**
 * Build production API .env for Timeweb.
 * Modes: selfhosted (postgres+minio on same VPS) or external (legacy Yandex URLs).
 */
export function buildApiEnvFile(env = process.env) {
  const mode = env.API_STORAGE_MODE ?? (env.API_DATABASE_URL ? 'external' : 'selfhosted')

  let dbUrl
  if (mode === 'selfhosted') {
    const pgPassword = env.API_DB_PASSWORD ?? env.POSTGRES_PASSWORD ?? 'askald'
    dbUrl = `postgresql://askald:${pgPassword}@postgres:5432/askald`
  } else {
    dbUrl = env.API_DATABASE_URL
    if (!dbUrl && env.API_DB_PASSWORD && env.API_DB_HOST) {
      dbUrl = `postgresql://askald:${env.API_DB_PASSWORD}@${env.API_DB_HOST}:6432/askald?sslmode=require`
    }
  }

  if (!dbUrl) {
    throw new Error('Set API_STORAGE_MODE=selfhosted or API_DATABASE_URL')
  }

  const lines = [
    'PORT=3000',
    'NODE_ENV=production',
    `DATABASE_URL=${dbUrl}`,
    'CORS_ORIGINS=https://home.a-warehouse.ru',
    'COOKIE_DOMAIN=.a-warehouse.ru',
    'OAUTH_REDIRECT_BASE=https://home.a-warehouse.ru/api',
    'FRONTEND_URL=https://home.a-warehouse.ru',
    'RATE_LIMIT_MAX=120',
    'RATE_LIMIT_AUTH_MAX=10',
    'RATE_LIMIT_UPLOAD_MAX=5',
    'RATE_LIMIT_EXPORT_MAX=30',
    'RATE_LIMIT_HEALTH_MAX=60',
    'IP_BAN_THRESHOLD=20',
    'IP_BAN_WINDOW_MS=300000',
    'IP_BAN_DURATION_MS=900000',
    'SECURITY_ENABLED=true',
  ]

  const yandexId = env.API_YANDEX_CLIENT_ID ?? env.VITE_YANDEX_CLIENT_ID
  const vkId = env.API_VK_CLIENT_ID ?? env.VITE_VK_CLIENT_ID
  if (yandexId) lines.push(`YANDEX_CLIENT_ID=${yandexId}`)
  if (vkId) lines.push(`VK_CLIENT_ID=${vkId}`)

  const selfHostedS3 = mode === 'selfhosted'
  const s3Bucket = env.API_S3_BUCKET ?? (selfHostedS3 ? 'askald-photos' : undefined)
  const s3AccessKey =
    env.API_S3_ACCESS_KEY ?? (selfHostedS3 ? env.MINIO_ROOT_USER : undefined)
  const s3SecretKey =
    env.API_S3_SECRET_KEY ?? (selfHostedS3 ? env.MINIO_ROOT_PASSWORD : undefined)

  if (s3Bucket && s3AccessKey && s3SecretKey) {
    const s3Endpoint =
      env.API_S3_ENDPOINT ?? (selfHostedS3 ? 'http://minio:9000' : 'https://storage.yandexcloud.net')
    lines.push(`S3_ENDPOINT=${s3Endpoint}`)
    lines.push(`S3_REGION=${env.API_S3_REGION ?? 'ru-central1'}`)
    lines.push(`S3_BUCKET=${s3Bucket}`)
    lines.push(`S3_ACCESS_KEY=${s3AccessKey}`)
    lines.push(`S3_SECRET_KEY=${s3SecretKey}`)
    lines.push(
      `S3_FORCE_PATH_STYLE=${env.API_S3_FORCE_PATH_STYLE ?? (selfHostedS3 ? 'true' : 'false')}`,
    )
  }

  return `${lines.join('\n')}\n`
}

export function buildComposeEnvFile(env = process.env) {
  const pgPassword = env.API_DB_PASSWORD ?? env.POSTGRES_PASSWORD ?? 'askald'
  const minioUser = env.MINIO_ROOT_USER ?? env.API_S3_ACCESS_KEY ?? 'askald-minio'
  const minioPassword = env.MINIO_ROOT_PASSWORD ?? env.API_S3_SECRET_KEY ?? pgPassword

  return `POSTGRES_PASSWORD=${pgPassword}
MINIO_ROOT_USER=${minioUser}
MINIO_ROOT_PASSWORD=${minioPassword}
`
}

export function isS3ConfiguredInEnv(env = process.env) {
  const mode = env.API_STORAGE_MODE ?? (env.API_DATABASE_URL ? 'external' : 'selfhosted')
  if (mode === 'selfhosted') return true
  return Boolean(
    (env.API_S3_BUCKET ?? env.S3_BUCKET) &&
      (env.API_S3_ACCESS_KEY ?? env.S3_ACCESS_KEY) &&
      (env.API_S3_SECRET_KEY ?? env.S3_SECRET_KEY),
  )
}
