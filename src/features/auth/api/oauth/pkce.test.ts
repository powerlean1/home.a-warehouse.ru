import { describe, expect, it } from 'vitest'
import { generateCodeChallenge, generateCodeVerifier, generateOAuthState } from './pkce'

describe('pkce', () => {
  it('generates code_verifier of valid length', () => {
    const verifier = generateCodeVerifier()
    expect(verifier.length).toBeGreaterThanOrEqual(43)
    expect(verifier.length).toBeLessThanOrEqual(128)
    expect(verifier).toMatch(/^[A-Za-z0-9_-]+$/)
  })

  it('generates deterministic code_challenge for verifier', async () => {
    const verifier = 'test-verifier-abcdefghijklmnopqrstuvwxyz123456'
    const challenge = await generateCodeChallenge(verifier)
    expect(challenge).toMatch(/^[A-Za-z0-9_-]+$/)
    expect(challenge).toBe(await generateCodeChallenge(verifier))
  })

  it('generates oauth state with minimum length', () => {
    const state = generateOAuthState()
    expect(state.length).toBeGreaterThanOrEqual(32)
  })
})
