export const CONSENT_STORAGE_KEY = 'askald-consent'

/** Увеличивайте при существенных изменениях политики конфиденциальности. */
export const POLICY_VERSION = '2026-07-07'

export interface StoredConsent {
  policyVersion: string
  acceptedAt: string
}

export function readStoredConsent(): StoredConsent | null {
  if (typeof localStorage === 'undefined') return null

  try {
    const raw = localStorage.getItem(CONSENT_STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as StoredConsent
    if (!parsed.policyVersion || !parsed.acceptedAt) return null
    return parsed
  } catch {
    return null
  }
}

export function isConsentCurrent(): boolean {
  const stored = readStoredConsent()
  return stored?.policyVersion === POLICY_VERSION
}

export function saveConsent(): void {
  const record: StoredConsent = {
    policyVersion: POLICY_VERSION,
    acceptedAt: new Date().toISOString(),
  }
  localStorage.setItem(CONSENT_STORAGE_KEY, JSON.stringify(record))
}

export function clearConsent(): void {
  localStorage.removeItem(CONSENT_STORAGE_KEY)
}
