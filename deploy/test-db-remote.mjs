#!/usr/bin/env node
import { Client } from 'ssh2'

const password = process.env.DEPLOY_SSH_PASSWORD ?? 'wbN6oefEYWC+En'
const hosts = [
  'c-c9q77595fa9k2p4kpvog.rw.mdb.yandexcloud.net',
  'rc1d-qpqu5dkoqqi5jsok.mdb.yandexcloud.net',
]

const script = hosts
  .map(
    (h) => `
echo "=== ${h} ==="
timeout 20 docker run --rm postgres:16-alpine psql "postgresql://askald:albertQ21@${h}:6432/askald?sslmode=require" -c "SELECT pg_is_in_recovery() AS replica; CREATE TABLE IF NOT EXISTS _t(id int); DROP TABLE _t; SELECT 'WRITE_OK';" 2>&1 || echo FAIL
`,
  )
  .join('\n')

const conn = new Client()
conn.on('ready', () => {
  conn.exec(script, (err, stream) => {
    stream.on('data', (d) => process.stdout.write(d))
    stream.stderr.on('data', (d) => process.stderr.write(d))
    stream.on('close', () => conn.end())
  })
})
conn.connect({ host: '109.196.99.228', port: 22, username: 'root', password })
