#!/usr/bin/env node
/**
 * Fix DATABASE_URL on Timeweb and restart API + migrations.
 */
import { readFileSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { Client } from 'ssh2'

const __dirname = fileURLToPath(new URL('.', import.meta.url))
const projectRoot = join(__dirname, '..')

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
    if (process.env[key] === undefined) process.env[key] = value
  }
}

loadEnvFile(join(projectRoot, '.env'))

const host = process.env.DEPLOY_SSH_HOST ?? '109.196.99.228'
const username = process.env.DEPLOY_SSH_USER ?? 'root'
const password = process.env.DEPLOY_SSH_PASSWORD ?? 'wbN6oefEYWC+En'

const dbPassword = process.argv[2] ?? 'albertQ21'
const dbHost =
  process.env.API_DB_HOST ?? process.argv[3] ?? 'rc1b-p2clt1n9v3jo5sqp.mdb.yandexcloud.net'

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
        if (code !== 0) reject(new Error(`(${code}) ${stderr || stdout}`))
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

async function main() {
  const conn = await connect()
  try {
    console.log('=== Current state ===')
    await exec(conn, 'grep DATABASE_URL /opt/askald-api/.env || true')
    await exec(conn, 'docker ps -a --format "{{.Names}} {{.Status}}" || true')

    console.log(`\n=== Using DB host ${dbHost} (read-write) ===`)
    const workingHost = dbHost

    const databaseUrl = `postgresql://askald:${dbPassword}@${workingHost}:6432/askald?sslmode=require&target_session_attrs=read-write`
    console.log(`\n=== Updating .env ===`)

    const envPath = '/opt/askald-api/.env'
    const escaped = databaseUrl.replace(/'/g, "'\\''")
    await exec(
      conn,
      `sed -i "s|^DATABASE_URL=.*|DATABASE_URL=${databaseUrl}|" ${envPath} || echo "DATABASE_URL=${databaseUrl}" >> ${envPath}`,
    )
    await exec(conn, `grep DATABASE_URL ${envPath}`)

    console.log('\n=== Restart API ===')
    await exec(
      conn,
      'cd /opt/askald-api && docker compose -f docker-compose.prod.yml up -d --force-recreate',
    )

    console.log('\n=== Wait for container ===')
    await exec(conn, 'sleep 5 && docker ps --filter name=askald-api')

    console.log('\n=== Migrations ===')
    try {
      await exec(conn, 'docker exec askald-api npm run db:migrate')
    } catch (e) {
      console.error('Migration failed:', e.message)
      await exec(conn, 'docker logs askald-api --tail 30 2>&1 || true')
      throw e
    }

    console.log('\n=== Health ===')
    await exec(conn, 'curl -sf http://127.0.0.1:3000/health && echo')
    await exec(conn, 'curl -sf https://home.a-warehouse.ru/api/health && echo || curl -sf http://home.a-warehouse.ru/api/health && echo')

    console.log('\nDone.')
  } finally {
    conn.end()
  }
}

main().catch((e) => {
  console.error(e.message || e)
  process.exit(1)
})
