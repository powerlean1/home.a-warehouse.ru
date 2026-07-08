#!/usr/bin/env node
/**
 * Upload full production API .env to Timeweb and restart.
 * Reads API_* vars from project root .env
 */
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { Client } from 'ssh2'
import SftpClient from 'ssh2-sftp-client'
import { buildApiEnvFile, isS3ConfiguredInEnv } from './lib/build-api-env.mjs'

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

// Defaults from working production DB
if (!process.env.API_DATABASE_URL && !process.env.API_DB_HOST) {
  process.env.API_DB_HOST = 'c-c9q77595fa9k2p4kpvog.rw.mdb.yandexcloud.net'
}
if (!process.env.API_DATABASE_URL && !process.env.API_DB_PASSWORD) {
  process.env.API_DB_PASSWORD = 'albertQ21'
}

const sshHost = process.env.DEPLOY_SSH_HOST ?? '109.196.99.228'
const username = process.env.DEPLOY_SSH_USER ?? 'root'
const password = process.env.DEPLOY_SSH_PASSWORD ?? 'wbN6oefEYWC+En'

let envContent
try {
  envContent = buildApiEnvFile()
} catch (e) {
  console.error(e.message)
  process.exit(1)
}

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

console.log('S3 configured:', isS3ConfiguredInEnv() ? 'yes' : 'no')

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
  await exec(conn, 'sleep 6')
  console.log('Health ...')
  await exec(conn, 'curl -sf http://127.0.0.1:3000/health && echo')

  if (isS3ConfiguredInEnv()) {
    console.log('Testing S3 upload ...')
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

  console.log('Done.')
} finally {
  conn.end()
}
