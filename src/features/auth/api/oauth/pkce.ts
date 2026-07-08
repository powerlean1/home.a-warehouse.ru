const CODE_VERIFIER_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789_-'

function base64UrlEncode(bytes: Uint8Array): string {
  const binary = Array.from(bytes, (byte) => String.fromCharCode(byte)).join('')
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function randomString(length: number): string {
  const values = crypto.getRandomValues(new Uint8Array(length))
  return Array.from(values, (value) => CODE_VERIFIER_CHARS[value % CODE_VERIFIER_CHARS.length]).join('')
}

/** RFC 7636 code_verifier (43–128 chars). */
export function generateCodeVerifier(): string {
  return randomString(64)
}

/** RFC 7636 code_challenge with S256. */
export async function generateCodeChallenge(codeVerifier: string): Promise<string> {
  const data = new TextEncoder().encode(codeVerifier)
  const digest = await crypto.subtle.digest('SHA-256', data)
  return base64UrlEncode(new Uint8Array(digest))
}

/** OAuth state — at least 32 chars per VK ID requirements. */
export function generateOAuthState(): string {
  return randomString(48)
}
