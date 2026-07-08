#!/usr/bin/env node
/** Clear all warehouse data on production (keeps users + sessions). */
import { readFileSync, existsSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { Client } from 'ssh2'

const __dirname = dirname(fileURLToPath(import.meta.url))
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

const host = process.env.DEPLOY_SSH_HOST ?? '109.196.99.228'
const username = process.env.DEPLOY_SSH_USER ?? 'root'
const password = process.env.DEPLOY_SSH_PASSWORD

if (!password) {
  console.error('Set DEPLOY_SSH_PASSWORD')
  process.exit(1)
}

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

const sql = `
BEGIN;
SELECT 'before' AS stage, 'users' AS tbl, count(*)::text AS cnt FROM users
UNION ALL SELECT 'before', 'warehouses', count(*)::text FROM warehouses
UNION ALL SELECT 'before', 'zones', count(*)::text FROM zones
UNION ALL SELECT 'before', 'items', count(*)::text FROM items
UNION ALL SELECT 'before', 'photos', count(*)::text FROM photos;

DELETE FROM items;
DELETE FROM export_photo_tokens;
DELETE FROM photos;
DELETE FROM warehouses;

SELECT 'after' AS stage, 'users' AS tbl, count(*)::text AS cnt FROM users
UNION ALL SELECT 'after', 'warehouses', count(*)::text FROM warehouses
UNION ALL SELECT 'after', 'zones', count(*)::text FROM zones
UNION ALL SELECT 'after', 'items', count(*)::text FROM items
UNION ALL SELECT 'after', 'photos', count(*)::text FROM photos;
COMMIT;
`.trim()

const conn = new Client()
conn.on('ready', async () => {
  try {
    console.log(`Connected to ${username}@${host}`)
    console.log('Clearing warehouse data in PostgreSQL...')
    const b64 = Buffer.from(sql).toString('base64')
    await exec(
      conn,
      `echo '${b64}' | base64 -d | docker exec -i askald-postgres psql -U askald -d askald -v ON_ERROR_STOP=1`,
    )

    console.log('\nClearing photo files in MinIO bucket...')
    await exec(
      conn,
      `docker exec askald-minio sh -c 'mc alias set local http://127.0.0.1:9000 "$MINIO_ROOT_USER" "$MINIO_ROOT_PASSWORD" 2>/dev/null || true; mc rm --recursive --force local/askald-photos/ 2>/dev/null || true; mc mb -p local/askald-photos 2>/dev/null || true'`,
    )

    console.log('\nDone. Users and sessions preserved; all warehouse data removed.')
  } catch (error) {
    console.error(error.message || error)
    process.exitCode = 1
  } finally {
    conn.end()
  }
})
conn.on('error', (error) => {
  console.error(error.message || error)
  process.exit(1)
})
conn.connect({ host, port: 22, username, password, readyTimeout: 30000 })
