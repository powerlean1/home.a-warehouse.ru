#!/usr/bin/env node
/**
 * Deploy Askald Home API to a remote VM via SSH.
 *
 * Env:
 *   API_DEPLOY_HOST   — hostname or IP (required)
 *   API_DEPLOY_USER   — SSH user (default: ubuntu)
 *   API_DEPLOY_PORT   — SSH port (default: 22)
 *   API_DEPLOY_SSH_KEY — path to private key (optional if agent)
 *   API_DEPLOY_PATH   — remote dir (default: /opt/askald-api)
 */
import { execSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { Client } from 'ssh2'
import SftpClient from 'ssh2-sftp-client'

const __dirname = dirname(fileURLToPath(import.meta.url))
const root = join(__dirname, '..')
const backendDir = join(root, 'backend')

const host = process.env.API_DEPLOY_HOST
const user = process.env.API_DEPLOY_USER ?? 'ubuntu'
const port = Number(process.env.API_DEPLOY_PORT ?? 22)
const remotePath = process.env.API_DEPLOY_PATH ?? '/opt/askald-api'
const keyPath = process.env.API_DEPLOY_SSH_KEY

if (!host) {
  console.error('Set API_DEPLOY_HOST')
  process.exit(1)
}

function sshConnect() {
  return new Promise((resolve, reject) => {
    const conn = new Client()
    const config = {
      host,
      port,
      username: user,
      ...(keyPath ? { privateKey: readFileSync(keyPath) } : {}),
    }

    conn
      .on('ready', () => resolve(conn))
      .on('error', reject)
      .connect(config)
  })
}

function execRemote(conn, command) {
  return new Promise((resolve, reject) => {
    conn.exec(command, (err, stream) => {
      if (err) return reject(err)
      let stdout = ''
      let stderr = ''
      stream
        .on('close', (code) => {
          if (code !== 0) {
            reject(new Error(`Remote command failed (${code}): ${stderr || stdout}`))
          } else {
            resolve(stdout)
          }
        })
        .on('data', (data) => {
          stdout += data.toString()
          process.stdout.write(data)
        })
        .stderr.on('data', (data) => {
          stderr += data.toString()
          process.stderr.write(data)
        })
    })
  })
}

async function uploadDirectory(sftp, localDir, remoteDir) {
  const entries = await import('node:fs/promises').then((fs) => fs.readdir(localDir, { withFileTypes: true }))

  await sftp.mkdir(remoteDir, true).catch(() => undefined)

  for (const entry of entries) {
    const localPath = join(localDir, entry.name)
    const remotePath = `${remoteDir}/${entry.name}`

    if (entry.name === 'node_modules' || entry.name === '.env') continue

    if (entry.isDirectory()) {
      await uploadDirectory(sftp, localPath, remotePath)
    } else {
      await sftp.fastPut(localPath, remotePath)
    }
  }
}

async function main() {
  console.log('Building backend...')
  execSync('npm run build', { cwd: backendDir, stdio: 'inherit' })

  const conn = await sshConnect()
  const sftp = new SftpClient()

  try {
    await sftp.connect({
      host,
      port,
      username: user,
      ...(keyPath ? { privateKey: readFileSync(keyPath) } : {}),
    })

    console.log(`Uploading backend to ${user}@${host}:${remotePath}...`)
    await uploadDirectory(sftp, backendDir, remotePath)

    const composeProd = join(__dirname, 'docker-compose.prod.yml')
    if (existsSync(composeProd)) {
      await sftp.fastPut(composeProd, `${remotePath}/docker-compose.prod.yml`)
    }

    await sftp.end()

    console.log('Building and starting Docker container...')
    await execRemote(
      conn,
      `cd ${remotePath} && docker build -t askald-api:latest . && docker compose -f docker-compose.prod.yml up -d --force-recreate`,
    )

    console.log('Running migrations...')
    await execRemote(conn, `docker exec askald-api npm run db:migrate`)

    console.log('Deploy complete.')
  } finally {
    conn.end()
  }
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
