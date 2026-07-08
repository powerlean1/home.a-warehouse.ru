#!/usr/bin/env node
/** Upload production frontend (api mode) to Timeweb. */
import { execSync } from 'node:child_process'
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { join, posix } from 'node:path'
import { fileURLToPath } from 'node:url'
import SftpClient from 'ssh2-sftp-client'

const __dirname = fileURLToPath(new URL('.', import.meta.url))
const projectRoot = join(__dirname, '..')
const distDir = join(projectRoot, 'dist')
const remoteRoot = '/var/www/home.a-warehouse.ru'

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
const password = process.env.DEPLOY_SSH_PASSWORD ?? 'wbN6oefEYWC+En'

function collectFiles(dir, base = dir) {
  const entries = []
  for (const name of readdirSync(dir)) {
    const full = join(dir, name)
    const rel = full.slice(base.length + 1).replace(/\\/g, '/')
    if (statSync(full).isDirectory()) entries.push(...collectFiles(full, base))
    else entries.push({ local: full, remote: `${remoteRoot}/${rel}` })
  }
  return entries
}

console.log('Building frontend (VITE_DATA_SOURCE=api)...')
execSync('npm run build', {
  cwd: projectRoot,
  stdio: 'inherit',
  env: { ...process.env, VITE_DATA_SOURCE: 'api', VITE_API_BASE_URL: '/api' },
})

const sftp = new SftpClient()
await sftp.connect({ host, port: 22, username, password, readyTimeout: 30000 })
const files = collectFiles(distDir)
console.log(`Uploading ${files.length} files to ${remoteRoot}...`)
for (const { local, remote } of files) {
  await sftp.mkdir(posix.dirname(remote), true)
  await sftp.put(local, remote)
}
await sftp.end()
console.log('Frontend deployed: https://home.a-warehouse.ru')
