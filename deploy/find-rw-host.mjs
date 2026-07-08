#!/usr/bin/env node
import { Client } from 'ssh2'

const password = process.env.DEPLOY_SSH_PASSWORD ?? 'wbN6oefEYWC+En'
const ids = [
  'c9c77596b0kp4pkvag',
  'c9c77595b6k2p4kpvag',
  'c9q775914e9k7p4kvvng',
  'c9o7759b64p2p4kpvg',
  'c5c77593ta9z2p4kpvaq',
]

const script = ids
  .map((id) => `echo -n "c-${id}.rw: "; dig +short c-${id}.rw.mdb.yandexcloud.net @77.88.8.8 | head -1 || echo FAIL`)
  .join('\n')

const conn = new Client()
conn.on('ready', () => {
  conn.exec(script, (err, stream) => {
    stream.on('data', (d) => process.stdout.write(d))
    stream.on('close', () => conn.end())
  })
})
conn.connect({ host: '109.196.99.228', port: 22, username: 'root', password })
