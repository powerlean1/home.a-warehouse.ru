#!/usr/bin/env node
/**
 * Deploy API + nginx security to Timeweb production (home.a-warehouse.ru).
 * Preserves existing remote .env credentials; adds/updates security vars.
 */
import { execSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { Client } from 'ssh2'
import SftpClient from 'ssh2-sftp-client'
import {
  buildApiEnvFile,
  buildComposeEnvFile,
  isS3ConfiguredInEnv,
} from './lib/build-api-env.mjs'

const __dirname = fileURLToPath(new URL('.', import.meta.url))
const projectRoot = join(__dirname, '..')
const backendDir = join(projectRoot, 'backend')
const remoteApiPath = '/opt/askald-api'
const nginxAvailable = '/etc/nginx/sites-available/home.a-warehouse.ru'
const nginxEnabled = '/etc/nginx/sites-enabled/home.a-warehouse.ru'
const nginxSecurityPath = '/etc/nginx/conf.d/askald-security.conf'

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

function parseEnvContent(content) {
  const vars = {}
  for (const line of content.split('\n')) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith('#')) continue
    const sep = trimmed.indexOf('=')
    if (sep === -1) continue
    vars[trimmed.slice(0, sep).trim()] = trimmed.slice(sep + 1).trim()
  }
  return vars
}

function applyRemoteEnv(remoteVars) {
  process.env.API_STORAGE_MODE = process.env.API_STORAGE_MODE ?? 'selfhosted'
  if (!process.env.API_DB_PASSWORD && !process.env.POSTGRES_PASSWORD) {
    const dbUrl = remoteVars.DATABASE_URL ?? ''
    const match = dbUrl.match(/^postgresql:\/\/askald:([^@]+)@/)
    if (match) {
      process.env.API_DB_PASSWORD = match[1]
      process.env.POSTGRES_PASSWORD = match[1]
    }
  }
  if (!process.env.MINIO_ROOT_USER && remoteVars.S3_ACCESS_KEY) {
    process.env.MINIO_ROOT_USER = remoteVars.S3_ACCESS_KEY
    process.env.API_S3_ACCESS_KEY = remoteVars.S3_ACCESS_KEY
  }
  if (!process.env.MINIO_ROOT_PASSWORD && remoteVars.S3_SECRET_KEY) {
    process.env.MINIO_ROOT_PASSWORD = remoteVars.S3_SECRET_KEY
    process.env.API_S3_SECRET_KEY = remoteVars.S3_SECRET_KEY
  }
  if (!process.env.API_YANDEX_CLIENT_ID && remoteVars.YANDEX_CLIENT_ID) {
    process.env.API_YANDEX_CLIENT_ID = remoteVars.YANDEX_CLIENT_ID
  }
  if (!process.env.API_VK_CLIENT_ID && remoteVars.VK_CLIENT_ID) {
    process.env.API_VK_CLIENT_ID = remoteVars.VK_CLIENT_ID
  }
}

loadEnvFile(join(projectRoot, '.env'))
process.env.API_STORAGE_MODE = process.env.API_STORAGE_MODE ?? 'selfhosted'

const sshHost = process.env.DEPLOY_SSH_HOST ?? '109.196.99.228'
const username = process.env.DEPLOY_SSH_USER ?? 'root'
const password = process.env.DEPLOY_SSH_PASSWORD ?? 'wbN6oefEYWC+En'

function exec(conn, command) {
  return new Promise((resolve, reject) => {
    conn.exec(command, (err, stream) => {
      if (err) return reject(err)
      let stdout = ''
      let stderr = ''
      stream.on('close', (code) => {
        if (code !== 0) reject(new Error(stderr || stdout || `exit ${code}`))
        else resolve(stdout)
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
  const { readdirSync } = await import('node:fs')
  await sftp.mkdir(remoteDir, true).catch(() => undefined)
  for (const entry of readdirSync(localDir, { withFileTypes: true })) {
    const localPath = join(localDir, entry.name)
    const remotePath = `${remoteDir}/${entry.name}`
    if (skip.has(entry.name)) continue
    if (entry.isDirectory()) await uploadDirectory(sftp, localPath, remotePath, skip)
    else await sftp.fastPut(localPath, remotePath)
  }
}

function writeRemoteFile(conn, remotePath, content) {
  const b64 = Buffer.from(content).toString('base64')
  return exec(conn, `echo '${b64}' | base64 -d > ${remotePath}`)
}

console.log('Reading remote production .env...')
const probeConn = new Client()
const remoteEnvContent = await new Promise((resolve, reject) => {
  probeConn.on('ready', () => {
    probeConn.exec(`cat ${remoteApiPath}/.env 2>/dev/null || true`, (err, stream) => {
      if (err) return reject(err)
      let out = ''
      stream.on('data', (d) => { out += d })
      stream.on('close', () => {
        probeConn.end()
        resolve(out)
      })
    })
  })
  probeConn.on('error', reject)
  probeConn.connect({ host: sshHost, port: 22, username, password, readyTimeout: 60000 })
})

applyRemoteEnv(parseEnvContent(remoteEnvContent))

let envContent
try {
  envContent = `${buildComposeEnvFile()}${buildApiEnvFile()}`
} catch (error) {
  console.error(error.message)
  process.exit(1)
}

console.log('Building backend...')
execSync('npm run build', { cwd: backendDir, stdio: 'inherit' })
console.log('S3 configured:', isS3ConfiguredInEnv() ? 'yes' : 'no')

const sftp = new SftpClient()
await sftp.connect({ host: sshHost, port: 22, username, password, readyTimeout: 60000 })

console.log(`Uploading API to ${remoteApiPath}...`)
await uploadDirectory(sftp, backendDir, remoteApiPath)
await sftp.put(Buffer.from(envContent), `${remoteApiPath}/.env`)
await sftp.fastPut(join(__dirname, 'docker-compose.prod.yml'), `${remoteApiPath}/docker-compose.prod.yml`)
await sftp.end()

const conn = new Client()
await new Promise((resolve, reject) => {
  conn.on('ready', resolve)
  conn.on('error', reject)
  conn.connect({ host: sshHost, port: 22, username, password, readyTimeout: 60000 })
})

try {
  console.log('Building and restarting API container...')
  await exec(
    conn,
    `cd ${remoteApiPath} && docker build -t askald-api:latest . && docker compose -f docker-compose.prod.yml up -d --force-recreate`,
  )
  await exec(conn, 'sleep 10')
  await exec(conn, 'docker exec askald-api npm run db:migrate')

  const certCheck = await exec(
    conn,
    'test -f /etc/letsencrypt/live/home.a-warehouse.ru/fullchain.pem && echo yes || echo no',
  )

  const nginxTemplate = certCheck.includes('yes')
    ? readFileSync(join(__dirname, 'nginx-home.conf'), 'utf8')
    : readFileSync(join(__dirname, 'nginx-home-http.conf'), 'utf8')
  const nginxSecurity = readFileSync(join(__dirname, 'nginx-security.conf'), 'utf8')

  console.log('Updating nginx security zones and site config...')
  await writeRemoteFile(conn, nginxSecurityPath, nginxSecurity)
  await writeRemoteFile(conn, nginxAvailable, nginxTemplate)
  await exec(conn, `ln -sf ${nginxAvailable} ${nginxEnabled}`)
  await exec(conn, 'nginx -t && systemctl reload nginx')

  console.log('Health checks...')
  await exec(conn, 'curl -sf http://127.0.0.1:3000/health && echo')
  await exec(conn, 'curl -sf https://home.a-warehouse.ru/api/health && echo')
  await exec(conn, 'curl -s -o /dev/null -w "probe_env:%{http_code}\\n" https://home.a-warehouse.ru/api/.env')

  console.log('\nProduction deploy complete.')
  console.log('https://home.a-warehouse.ru/api/health')
} finally {
  conn.end()
}
