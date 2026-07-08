import { createHash, randomBytes } from 'node:crypto'

const CODE_VERIFIER_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789_-'

function base64UrlEncode(bytes: Buffer): string {
  return bytes.toString('base64url')
}

function randomString(length: number): string {
  const values = randomBytes(length)
  return Array.from(values, (value) => CODE_VERIFIER_CHARS[value % CODE_VERIFIER_CHARS.length]).join('')
}

export function generateCodeVerifier(): string {
  return randomString(64)
}

export function generateCodeChallenge(codeVerifier: string): string {
  return createHash('sha256').update(codeVerifier).digest('base64url')
}

export function generateOAuthState(): string {
  return randomString(48)
}
