#!/usr/bin/env node
/**
 * Full Timeweb deploy: API (Docker) + nginx /api proxy + frontend (api mode).
 *
 * Required in project root .env:
 *   DEPLOY_SSH_PASSWORD
 *   API_DATABASE_URL
 *
 * Optional in .env:
 *   DEPLOY_SSH_HOST, DEPLOY_SSH_USER
 *   API_S3_ENDPOINT, API_S3_BUCKET, API_S3_ACCESS_KEY, API_S3_SECRET_KEY
 *   API_YANDEX_CLIENT_ID, API_VK_CLIENT_ID
 */
import { execSync } from 'node:child_process'
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { join, posix } from 'node:path'
import { fileURLToPath } from 'node:url'
import { Client } from 'ssh2'
import SftpClient from 'ssh2-sftp-client'

const __dirname = fileURLToPath(new URL('.', import.meta.url))
const projectRoot = join(__dirname, '..')
const backendDir = join(projectRoot, 'backend')
const distDir = join(projectRoot, 'dist')
const remoteApiPath = '/opt/askald-api'
const remoteRoot = '/var/www/home.a-warehouse.ru'
const nginxAvailable = '/etc/nginx/sites-available/home.a-warehouse.ru'
const nginxEnabled = '/etc/nginx/sites-enabled/home.a-warehouse.ru'

function loadEnvFile(filePath) {
  if (!existsSync(filePath)) return

  for (const line of readFileSync(filePath, 'utf8').split('\n')) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith('#')) continue

    const separator = trimmed.indexOf('=')
    if (separator === -1) continue

    const key = trimmed.slice(0, separator).trim()
    let value = trimmed.slice(separator + 1).trim()
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1)
    }

    if (process.env[key] === undefined) {
      process.env[key] = value
    }
  }
}

loadEnvFile(join(projectRoot, '.env'))

const host = process.env.DEPLOY_SSH_HOST ?? '109.196.99.228'
const username = process.env.DEPLOY_SSH_USER ?? 'root'
const password = process.env.DEPLOY_SSH_PASSWORD
const databaseUrl = process.env.API_DATABASE_URL

if (!password) {
  console.error('Add DEPLOY_SSH_PASSWORD to .env at project root')
  process.exit(1)
}

if (!databaseUrl) {
  console.error('Add API_DATABASE_URL to .env (PostgreSQL connection string from Yandex)')
  process.exit(1)
}

function buildApiEnvFile() {
  const lines = [
    'PORT=3000',
    'NODE_ENV=production',
    `DATABASE_URL=${databaseUrl}`,
    'CORS_ORIGINS=https://home.a-warehouse.ru',
    'COOKIE_DOMAIN=.a-warehouse.ru',
    'OAUTH_REDIRECT_BASE=https://home.a-warehouse.ru/api',
    'FRONTEND_URL=https://home.a-warehouse.ru',
  ]

  if (process.env.API_YANDEX_CLIENT_ID || process.env.VITE_YANDEX_CLIENT_ID) {
    lines.push(`YANDEX_CLIENT_ID=${process.env.API_YANDEX_CLIENT_ID ?? process.env.VITE_YANDEX_CLIENT_ID}`)
  }
  if (process.env.API_VK_CLIENT_ID || process.env.VITE_VK_CLIENT_ID) {
    lines.push(`VK_CLIENT_ID=${process.env.API_VK_CLIENT_ID ?? process.env.VITE_VK_CLIENT_ID}`)
  }
  if (process.env.API_S3_ENDPOINT) {
    lines.push(`S3_ENDPOINT=${process.env.API_S3_ENDPOINT}`)
    lines.push(`S3_REGION=${process.env.API_S3_REGION ?? 'ru-central1'}`)
    lines.push(`S3_BUCKET=${process.env.API_S3_BUCKET ?? ''}`)
    lines.push(`S3_ACCESS_KEY=${process.env.API_S3_ACCESS_KEY ?? ''}`)
    lines.push(`S3_SECRET_KEY=${process.env.API_S3_SECRET_KEY ?? ''}`)
    lines.push(`S3_FORCE_PATH_STYLE=${process.env.API_S3_FORCE_PATH_STYLE ?? 'false'}`)
  }

  return `${lines.join('\n')}\n`
}

function connect() {
  return new Promise((resolve, reject) => {
    const conn = new Client()
    conn.on('ready', () => resolve(conn))
    conn.on('error', reject)
    conn.connect({ host, port: 22, username, password, readyTimeout: 30000 })
  })
}

function exec(conn, command) {
  return new Promise((resolve, reject) => {
    conn.exec(command, (err, stream) => {
      if (err) return reject(err)
      let stdout = ''
      let stderr = ''
      stream.on('close', (code) => {
        if (code !== 0) {
          reject(new Error(`Command failed (${code}): ${command}\n${stderr || stdout}`))
        } else {
          resolve(stdout)
        }
      })
      stream.on('data', (d) => {
        stdout += d
        process.stdout.write(d)
      })
      stream.stderr.on('data', (d) => {
        stderr += d
        process.stderr.write(d)
      })
    })
  })
}

async function uploadDirectory(sftp, localDir, remoteDir, skip = new Set(['node_modules', '.env'])) {
  await sftp.mkdir(remoteDir, true).catch(() => undefined)

  for (const entry of readdirSync(localDir, { withFileTypes: true })) {
    const localPath = join(localDir, entry.name)
    const remotePath = `${remoteDir}/${entry.name}`

    if (skip.has(entry.name)) continue

    if (entry.isDirectory()) {
      await uploadDirectory(sftp, localPath, remotePath, skip)
    } else {
      await sftp.fastPut(localPath, remotePath)
    }
  }
}

function collectFiles(dir, base = dir) {
  const entries = []
  for (const name of readdirSync(dir)) {
    const full = join(dir, name)
    const rel = full.slice(base.length + 1).replace(/\\/g, '/')
    if (statSync(full).isDirectory()) {
      entries.push(...collectFiles(full, base))
    } else {
      entries.push({ local: full, remote: `${remoteRoot}/${rel}` })
    }
  }
  return entries
}

async function main() {
  console.log('Building backend...')
  execSync('npm run build', { cwd: backendDir, stdio: 'inherit' })

  console.log('Building frontend (api mode)...')
  execSync('npm run build', {
    cwd: projectRoot,
    stdio: 'inherit',
    env: {
      ...process.env,
      VITE_DATA_SOURCE: 'api',
      VITE_API_BASE_URL: '/api',
    },
  })

  console.log(`Connecting to ${username}@${host}...`)
  const conn = await connect()
  const sftp = new SftpClient()

  try {
    await exec(conn, 'command -v docker >/dev/null 2>&1 || curl -fsSL https://get.docker.com | sh')

    await sftp.connect({ host, port: 22, username, password, readyTimeout: 30000 })

    console.log(`Uploading API to ${remoteApiPath}...`)
    await uploadDirectory(sftp, backendDir, remoteApiPath)

    const envContent = buildApiEnvFile()
    await sftp.put(Buffer.from(envContent), `${remoteApiPath}/.env`)

    const composeProd = join(__dirname, 'docker-compose.prod.yml')
    await sftp.fastPut(composeProd, `${remoteApiPath}/docker-compose.prod.yml`)

    console.log('Uploading frontend...')
    await exec(conn, `mkdir -p ${remoteRoot}`)
    const files = collectFiles(distDir)
    for (const { local, remote } of files) {
      await sftp.mkdir(posix.dirname(remote), true)
      await sftp.put(local, remote)
    }

    await sftp.end()

    console.log('Building and starting API container...')
    await exec(
      conn,
      `cd ${remoteApiPath} && docker build -t askald-api:latest . && docker rm -f askald-api 2>/dev/null || true && docker compose -f docker-compose.prod.yml up -d`,
    )

    console.log('Running database migrations...')
    await exec(conn, `docker exec askald-api npm run db:migrate`)

    const certCheck = await exec(
      conn,
      `test -f /etc/letsencrypt/live/home.a-warehouse.ru/fullchain.pem && echo yes || echo no`,
    )
    const hasSsl = certCheck.includes('yes')
    const nginxTemplate = hasSsl
      ? readFileSync(join(__dirname, 'nginx-home.conf'), 'utf8')
      : readFileSync(join(__dirname, 'nginx-home-http.conf'), 'utf8')

    console.log('Updating nginx config...')
    const b64 = Buffer.from(nginxTemplate).toString('base64')
    await exec(conn, `echo '${b64}' | base64 -d > ${nginxAvailable}`)
    await exec(conn, `ln -sf ${nginxAvailable} ${nginxEnabled}`)
    await exec(conn, 'nginx -t && systemctl reload nginx')

    const health = await exec(conn, 'curl -sf http://127.0.0.1:3000/health || echo FAIL')
    if (health.includes('FAIL')) {
      console.warn('API healthcheck failed — check: docker logs askald-api')
    } else {
      console.log('API healthcheck OK')
    }

    console.log('\nDeploy complete: https://home.a-warehouse.ru')
    console.log('API: https://home.a-warehouse.ru/api/health')
    console.log('\nOAuth redirect URI (Yandex):')
    console.log('  https://home.a-warehouse.ru/api/auth/yandex/callback')
  } finally {
    conn.end()
  }
}

main().catch((error) => {
  console.error(error.message || error)
  process.exit(1)
})
