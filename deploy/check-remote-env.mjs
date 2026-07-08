#!/usr/bin/env node
import { Client } from 'ssh2'

const password = process.env.DEPLOY_SSH_PASSWORD ?? 'wbN6oefEYWC+En'
const conn = new Client()
conn.on('ready', () => {
  conn.exec('grep -E "^(S3_|DATABASE_URL)" /opt/askald-api/.env', (err, stream) => {
    stream.on('data', (d) => {
      const line = String(d)
      if (line.includes('SECRET') || line.includes('PASSWORD') || line.includes('albert')) {
        const key = line.split('=')[0]
        process.stdout.write(`${key}=***\n`)
      } else {
        process.stdout.write(line)
      }
    })
    stream.on('close', () => conn.end())
  })
})
conn.connect({ host: '109.196.99.228', port: 22, username: 'root', password })
