/**
 * Generate self-signed SSL for home.a-warehouse.ru and enable HTTPS in nginx.
 * Only touches home.a-warehouse.ru — does not modify other sites.
 */
import { readFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { Client } from 'ssh2'

const __dirname = dirname(fileURLToPath(import.meta.url))
const nginxAvailable = '/etc/nginx/sites-available/home.a-warehouse.ru'
const certPath = '/etc/ssl/certs/home.a-warehouse.ru.crt'
const keyPath = '/etc/ssl/private/home.a-warehouse.ru.key'

const host = process.env.DEPLOY_SSH_HOST ?? '109.196.99.228'
const username = process.env.DEPLOY_SSH_USER ?? 'root'
const password = process.env.DEPLOY_SSH_PASSWORD

if (!password) {
  console.error('Set DEPLOY_SSH_PASSWORD environment variable')
  process.exit(1)
}

function exec(conn, command) {
  return new Promise((resolve, reject) => {
    conn.exec(command, (err, stream) => {
      if (err) return reject(err)
      let stdout = ''
      let stderr = ''
      stream.on('close', (code) => {
        if (code !== 0) reject(new Error(`${stderr || stdout}`))
        else resolve(stdout)
      })
      stream.on('data', (d) => { stdout += d; process.stdout.write(d) })
      stream.stderr.on('data', (d) => { stderr += d; process.stderr.write(d) })
    })
  })
}

const conn = new Client()
conn.on('ready', async () => {
  try {
    console.log('Checking DNS...')
    const dns = await exec(conn, 'getent hosts home.a-warehouse.ru || true')
    console.log(dns.trim() || '(not resolved on server yet — continuing anyway)')

    console.log('\nGenerating self-signed certificate...')
    await exec(conn, `
      test -f ${certPath} || openssl req -x509 -nodes -days 825 -newkey rsa:2048 \
        -keyout ${keyPath} \
        -out ${certPath} \
        -subj "/CN=home.a-warehouse.ru" \
        -addext "subjectAltName=DNS:home.a-warehouse.ru"
      chmod 644 ${certPath}
      chmod 600 ${keyPath}
    `)

    console.log('\nUpdating nginx config for home.a-warehouse.ru...')
    const nginxConfig = readFileSync(join(__dirname, 'nginx-home-selfsigned.conf'), 'utf8')
    const b64 = Buffer.from(nginxConfig).toString('base64')
    await exec(conn, `echo '${b64}' | base64 -d > ${nginxAvailable}`)
    await exec(conn, 'nginx -t')
    await exec(conn, 'systemctl reload nginx')

    console.log('\nDone. https://home.a-warehouse.ru (self-signed — browser will warn)')
  } catch (err) {
    console.error(err.message || err)
    process.exit(1)
  } finally {
    conn.end()
  }
})
conn.connect({ host, port: 22, username, password, readyTimeout: 30000 })
