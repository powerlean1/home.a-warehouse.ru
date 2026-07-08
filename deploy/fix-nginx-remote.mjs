import { readFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { Client } from 'ssh2'

const __dirname = dirname(fileURLToPath(import.meta.url))
const password = process.env.DEPLOY_SSH_PASSWORD
if (!password) {
  console.error('Set DEPLOY_SSH_PASSWORD')
  process.exit(1)
}

const nginx = readFileSync(join(__dirname, 'nginx-home.conf'), 'utf8')
const nginxSecurity = readFileSync(join(__dirname, 'nginx-security.conf'), 'utf8')
const b64 = Buffer.from(nginx).toString('base64')
const b64Security = Buffer.from(nginxSecurity).toString('base64')

const conn = new Client()
conn.on('ready', () => {
  const cmd = `docker stop askald-api 2>/dev/null || true
echo '${b64Security}' | base64 -d > /etc/nginx/conf.d/askald-security.conf
echo '${b64}' | base64 -d > /etc/nginx/sites-available/home.a-warehouse.ru
ln -sf /etc/nginx/sites-available/home.a-warehouse.ru /etc/nginx/sites-enabled/home.a-warehouse.ru
nginx -t && systemctl reload nginx
echo NGINX_OK`
  conn.exec(cmd, (err, stream) => {
    if (err) throw err
    stream.on('data', (d) => process.stdout.write(d))
    stream.stderr.on('data', (d) => process.stderr.write(d))
    stream.on('close', () => conn.end())
  })
})
conn.connect({ host: '109.196.99.228', port: 22, username: 'root', password })
