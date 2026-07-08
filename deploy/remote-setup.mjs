/**
 * Remote deploy: upload dist/, add nginx vhost, certbot SSL.
 * Only ADDS files — does not delete or modify existing sites.
 */
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { join, posix } from 'node:path'
import { fileURLToPath } from 'node:url'
import { Client } from 'ssh2'
import SftpClient from 'ssh2-sftp-client'

const __dirname = fileURLToPath(new URL('.', import.meta.url))
const projectRoot = join(__dirname, '..')
const distDir = join(projectRoot, 'dist')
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

if (!password) {
  console.error('Set DEPLOY_SSH_PASSWORD in environment or in .env at project root')
  process.exit(1)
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
      stream.on('data', (d) => { stdout += d })
      stream.stderr.on('data', (d) => { stderr += d })
    })
  })
}

function connect() {
  return new Promise((resolve, reject) => {
    const conn = new Client()
    conn.on('ready', () => resolve(conn))
    conn.on('error', reject)
    conn.connect({ host, port: 22, username, password, readyTimeout: 30000 })
  })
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

async function uploadDist(sftp) {
  const files = collectFiles(distDir)
  console.log(`Uploading ${files.length} files to ${remoteRoot}...`)
  for (const { local, remote } of files) {
    const remoteDir = posix.dirname(remote)
    await sftp.mkdir(remoteDir, true)
    await sftp.put(local, remote)
  }
}

async function main() {
  console.log(`Connecting to ${username}@${host}...`)
  const conn = await connect()
  const sftp = new SftpClient()

  try {
    const probe = await exec(conn, `
      echo "=== Web server ==="
      nginx -v 2>&1 || true
      echo "=== Existing a-warehouse configs ==="
      grep -rl "a-warehouse" /etc/nginx/ 2>/dev/null || true
      echo "=== DNS check ==="
      getent hosts home.a-warehouse.ru || true
      echo "=== Remote dir ==="
      test -d ${remoteRoot} && echo "exists" || echo "missing"
      echo "=== Nginx site ==="
      test -f ${nginxAvailable} && echo "config exists" || echo "config missing"
    `)
    console.log(probe)

    await exec(conn, `mkdir -p ${remoteRoot}`)

    await sftp.connect({ host, port: 22, username, password, readyTimeout: 30000 })
    await uploadDist(sftp)
    await sftp.end()

    const certCheck = await exec(conn, `test -f /etc/letsencrypt/live/home.a-warehouse.ru/fullchain.pem && echo yes || echo no`)
    const hasSsl = certCheck.includes('yes')
    const nginxTemplate = hasSsl
      ? readFileSync(join(__dirname, 'nginx-home.conf'), 'utf8')
      : readFileSync(join(__dirname, 'nginx-home-http.conf'), 'utf8')

    console.log(hasSsl ? 'Updating nginx SSL config...' : 'Updating nginx HTTP config...')
    const b64 = Buffer.from(nginxTemplate).toString('base64')
    await exec(conn, `echo '${b64}' | base64 -d > ${nginxAvailable}`)
    await exec(conn, `ln -sf ${nginxAvailable} ${nginxEnabled}`)
    await exec(conn, 'nginx -t')

    if (!hasSsl) {
      console.log('Requesting SSL certificate via certbot...')
      try {
        await exec(conn, 'certbot --nginx -d home.a-warehouse.ru --non-interactive --agree-tos --register-unsafely-without-email --redirect 2>&1')
        console.log('SSL certificate issued.')
      } catch (certErr) {
        console.warn('Certbot skipped (usually DNS not ready yet). Site is available on HTTP.')
        console.warn('Add DNS A-record home -> 109.196.99.228 in Timeweb, then run: node finish-ssl.mjs')
      }
    } else {
      console.log('SSL certificate already exists — skipping certbot')
    }

    await exec(conn, 'systemctl reload nginx')
    console.log('Deploy complete.')
  } finally {
    conn.end()
  }
}

main().catch((err) => {
  console.error(err.message || err)
  process.exit(1)
})
