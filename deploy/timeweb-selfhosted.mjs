#!/usr/bin/env node
/**
 * Self-hosted deploy: PostgreSQL + MinIO + API on Timeweb VPS (no Yandex).
 */
import { execSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { randomBytes } from 'node:crypto'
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

process.env.API_STORAGE_MODE = 'selfhosted'

if (!process.env.API_DB_PASSWORD && !process.env.POSTGRES_PASSWORD) {
  process.env.API_DB_PASSWORD = 'askald-' + randomBytes(12).toString('base64url')
  console.log('Generated API_DB_PASSWORD (save to .env):', process.env.API_DB_PASSWORD)
}
if (!process.env.MINIO_ROOT_USER) {
  process.env.MINIO_ROOT_USER = 'askald-minio'
}
if (!process.env.MINIO_ROOT_PASSWORD && !process.env.API_S3_SECRET_KEY) {
  process.env.MINIO_ROOT_PASSWORD = randomBytes(20).toString('base64url')
  console.log('Generated MINIO_ROOT_PASSWORD (save to .env):', process.env.MINIO_ROOT_PASSWORD)
}

const sshHost = process.env.DEPLOY_SSH_HOST ?? '109.196.99.228'
const username = process.env.DEPLOY_SSH_USER ?? 'root'
const password = process.env.DEPLOY_SSH_PASSWORD ?? 'wbN6oefEYWC+En'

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

async function uploadDirectory(sftp, localDir, remoteDir, skip = new Set(['node_modules', '.env'])) {
  const { readdirSync, statSync } = await import('node:fs')
  await sftp.mkdir(remoteDir, true).catch(() => undefined)
  for (const entry of readdirSync(localDir, { withFileTypes: true })) {
    const localPath = join(localDir, entry.name)
    const remotePath = `${remoteDir}/${entry.name}`
    if (skip.has(entry.name)) continue
    if (entry.isDirectory()) await uploadDirectory(sftp, localPath, remotePath, skip)
    else await sftp.fastPut(localPath, remotePath)
  }
}

const envContent = `${buildComposeEnvFile()}${buildApiEnvFile()}`
console.log('Mode: selfhosted (PostgreSQL + MinIO on Timeweb)')
console.log('S3 configured:', isS3ConfiguredInEnv() ? 'yes' : 'no')

console.log('Building backend...')
execSync('npm run build', { cwd: backendDir, stdio: 'inherit' })

const sftp = new SftpClient()
await sftp.connect({ host: sshHost, port: 22, username, password, readyTimeout: 30000 })

console.log(`Uploading to ${remoteApiPath}...`)
await uploadDirectory(sftp, backendDir, remoteApiPath)
await sftp.put(Buffer.from(envContent), `${remoteApiPath}/.env`)
await sftp.fastPut(join(__dirname, 'docker-compose.prod.yml'), `${remoteApiPath}/docker-compose.prod.yml`)
await sftp.end()

const conn = new Client()
await new Promise((resolve, reject) => {
  conn.on('ready', resolve)
  conn.on('error', reject)
  conn.connect({ host: sshHost, port: 22, username, password, readyTimeout: 30000 })
})

try {
  const resetVolumes = process.env.SELFHOSTED_RESET === '1'
  if (resetVolumes) {
    console.log('SELFHOSTED_RESET=1 — removing old volumes...')
    await exec(
      conn,
      `cd ${remoteApiPath} && docker compose -f docker-compose.prod.yml down -v 2>/dev/null || true`,
    )
  } else {
    await exec(
      conn,
      `cd ${remoteApiPath} && docker compose -f docker-compose.prod.yml down 2>/dev/null || true`,
    )
  }
  await exec(
    conn,
    `cd ${remoteApiPath} && docker build -t askald-api:latest . && docker compose -f docker-compose.prod.yml up -d --force-recreate`,
  )
  await exec(conn, 'sleep 10')
  await exec(conn, 'docker exec askald-api npm run db:migrate')
  await exec(conn, 'curl -sf http://127.0.0.1:3000/health && echo')
  await exec(conn, 'curl -sf https://home.a-warehouse.ru/api/health && echo')

  if (isS3ConfiguredInEnv()) {
    console.log('Testing S3...')
    await exec(
      conn,
      `docker exec askald-api node --input-type=module -e "
import { S3Client, PutObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3';
const c=new S3Client({
  endpoint: process.env.S3_ENDPOINT,
  region: process.env.S3_REGION,
  credentials: { accessKeyId: process.env.S3_ACCESS_KEY, secretAccessKey: process.env.S3_SECRET_KEY },
  forcePathStyle: process.env.S3_FORCE_PATH_STYLE === 'true',
});
const key='healthcheck/' + Date.now();
await c.send(new PutObjectCommand({ Bucket: process.env.S3_BUCKET, Key: key, Body: 'ok', ContentType: 'text/plain' }));
await c.send(new DeleteObjectCommand({ Bucket: process.env.S3_BUCKET, Key: key }));
console.log('S3_OK');
"`,
    )
  }

  console.log('\nSelf-hosted deploy complete.')
  console.log('PostgreSQL + MinIO data: Docker volumes on Timeweb VPS')
} finally {
  conn.end()
}
