/**
 * Issue SSL cert after DNS A-record for home.a-warehouse.ru is live.
 * Run: DEPLOY_SSH_PASSWORD=... node finish-ssl.mjs
 */
import { Client } from 'ssh2'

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
    const dns = await exec(conn, 'getent hosts home.a-warehouse.ru || true')
    if (!dns.includes('109.196.99.228')) {
      console.error('\nDNS not ready. Add in Timeweb panel: A home -> 109.196.99.228')
      process.exit(1)
    }
    await exec(conn, 'certbot --nginx -d home.a-warehouse.ru --non-interactive --agree-tos --register-unsafely-without-email --redirect')
    await exec(conn, 'nginx -t && systemctl reload nginx')
    console.log('\nHTTPS enabled for home.a-warehouse.ru')
  } finally {
    conn.end()
  }
})
conn.connect({ host, port: 22, username, password, readyTimeout: 30000 })
