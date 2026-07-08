import { LegalPage } from './LegalPage'
import { privacyPolicyDocument } from '@/shared/legal/documents'

export function PrivacyPolicyPage() {
  return <LegalPage document={privacyPolicyDocument} />
}
