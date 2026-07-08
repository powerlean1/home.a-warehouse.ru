#!/usr/bin/env node
import { readFileSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { Client } from 'ssh2'
import SftpClient from 'ssh2-sftp-client'

const __dirname = fileURLToPath(new URL('.', import.meta.url))
const projectRoot = join(__dirname, '..')

function loadEnvFile(filePath) {
  if (!existsSync(filePath)) return
  for (const line of readFileSync(filePath, 'utf8').split('\n')) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith('#')) continue
    const sep = trimmed.indexOf('=')
    if (sep === -1) continue
    const key = trimmed.slice(0, sep).trim()
    let value = trimmed.slice(sep + 1).trim()
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1)
    }
    if (process.env[key] === undefined) process.env[key] = value
  }
}

loadEnvFile(join(projectRoot, '.env'))

const sshHost = process.env.DEPLOY_SSH_HOST ?? '109.196.99.228'
const username = process.env.DEPLOY_SSH_USER ?? 'root'
const password = process.env.DEPLOY_SSH_PASSWORD ?? 'wbN6oefEYWC+En'
const dbPassword = process.argv[2] ?? 'albertQ21'
const dbHost = process.argv[3] ?? 'rc1b-p2clt1n9v3jo5sqp.mdb.yandexcloud.net'

const lines = [
  'PORT=3000',
  'NODE_ENV=production',
  `DATABASE_URL=postgresql://askald:${dbPassword}@${dbHost}:6432/askald?sslmode=require`,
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

const envContent = `${lines.join('\n')}\n`

function exec(conn, command) {
  return new Promise((resolve, reject) => {
    conn.exec(command, (err, stream) => {
      if (err) return reject(err)
      let stderr = ''
      stream.on('close', (code) => {
        if (code !== 0) reject(new Error(stderr || `exit ${code}`))
        else resolve()
      })
      stream.on('data', (d) => process.stdout.write(d))
      stream.stderr.on('data', (d) => {
        stderr += d
        process.stderr.write(d)
      })
    })
  })
}

const sftp = new SftpClient()
await sftp.connect({ host: sshHost, port: 22, username, password, readyTimeout: 30000 })
console.log('Uploading /opt/askald-api/.env ...')
await sftp.put(Buffer.from(envContent), '/opt/askald-api/.env')
await sftp.end()

const conn = new Client()
await new Promise((resolve, reject) => {
  conn.on('ready', resolve)
  conn.on('error', reject)
  conn.connect({ host: sshHost, port: 22, username, password, readyTimeout: 30000 })
})

try {
  console.log('Restarting API ...')
  await exec(
    conn,
    'cd /opt/askald-api && docker compose -f docker-compose.prod.yml up -d --force-recreate',
  )
  await exec(conn, 'sleep 8')
  console.log('Running migrations ...')
  await exec(conn, 'docker exec askald-api npm run db:migrate')
  console.log('Health checks ...')
  await exec(conn, 'curl -sf http://127.0.0.1:3000/health && echo')
  await exec(conn, 'curl -sf https://home.a-warehouse.ru/api/health && echo')
  console.log('Production API is up.')
} finally {
  conn.end()
}
