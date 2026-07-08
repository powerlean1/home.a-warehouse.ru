#!/usr/bin/env node
import { Client } from 'ssh2'

const password = process.env.DEPLOY_SSH_PASSWORD ?? 'wbN6oefEYWC+En'
const hosts = [
  'c-c9c77596b0kp4pkvag.rw.mdb.yandexcloud.net',
  'c-c9q775914e9k7p4kvvng.rw.mdb.yandexcloud.net',
  'rc1b-r6g6unwgcju3omc2.rw.mdb.yandexcloud.net',
]

function exec(conn, command) {
  return new Promise((resolve) => {
    conn.exec(command, (err, stream) => {
      if (err) return resolve({ code: 1, out: '', err: String(err) })
      let out = ''
      let errText = ''
      stream.on('close', (code) => resolve({ code, out, err: errText }))
      stream.on('data', (d) => { out += d })
      stream.stderr.on('data', (d) => { errText += d })
    })
  })
}

const conn = new Client()
conn.on('ready', async () => {
  console.log('=== Timeweb production state ===')
  for (const cmd of [
    'docker ps -a --format "{{.Names}} {{.Status}}"',
    'grep DATABASE_URL /opt/askald-api/.env 2>/dev/null || true',
    'grep -A4 "location /api" /etc/nginx/sites-available/home.a-warehouse.ru 2>/dev/null || echo NO_API_PROXY',
    'grep -o "VITE_DATA_SOURCE[^\"]*" /var/www/home.a-warehouse.ru/assets/*.js 2>/dev/null | head -3 || echo NO_VITE_IN_JS',
    'curl -s -o /dev/null -w "local_api:%{http_code}" http://127.0.0.1:3000/health; echo',
    'curl -s -o /dev/null -w "public_api:%{http_code}" https://home.a-warehouse.ru/api/health; echo',
    'curl -s -o /dev/null -w "site:%{http_code}" https://home.a-warehouse.ru/; echo',
  ]) {
    const r = await exec(conn, cmd)
    console.log(r.out.trim() || r.err.trim())
  }

  console.log('\n=== Yandex PostgreSQL DNS from Timeweb ===')
  for (const h of hosts) {
    const r = await exec(conn, `dig +short ${h} @77.88.8.8 2>/dev/null; dig +short ${h} @8.8.8.8 2>/dev/null`)
    const ip = r.out.trim().split('\n').find((l) => /^\d/.test(l))
    console.log(`${h}: ${ip || 'NOT FOUND'}`)
  }

  conn.end()
})
conn.on('error', (e) => { console.error(e.message); process.exit(1) })
conn.connect({ host: '109.196.99.228', port: 22, username: 'root', password, readyTimeout: 30000 })
