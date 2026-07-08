#!/usr/bin/env node
import { Client } from 'ssh2'

const password = process.env.DEPLOY_SSH_PASSWORD ?? 'wbN6oefEYWC+En'

function exec(conn, command) {
  return new Promise((resolve) => {
    conn.exec(command, (err, stream) => {
      if (err) return resolve('')
      let out = ''
      stream.on('data', (d) => { out += d })
      stream.on('close', () => resolve(out))
    })
  })
}

const conn = new Client()
conn.on('ready', async () => {
  console.log('=== Security verification ===')
  console.log(await exec(conn, 'curl -sI https://home.a-warehouse.ru/api/health | head -12'))
  console.log('bad_ua:', (await exec(conn, 'curl -s -o /dev/null -w "%{http_code}" -A "sqlmap/1.0" https://home.a-warehouse.ru/api/health')).trim())
  console.log('nginx limit_req:', (await exec(conn, 'grep -c limit_req /etc/nginx/sites-available/home.a-warehouse.ru')).trim())
  console.log(await exec(conn, 'grep SECURITY /opt/askald-api/.env'))
  conn.end()
})
conn.connect({ host: '109.196.99.228', username: 'root', password, readyTimeout: 30000 })
