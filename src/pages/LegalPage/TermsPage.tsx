import { LegalPage } from './LegalPage'
import { termsDocument } from '@/shared/legal/documents'

export function TermsPage() {
  return <LegalPage document={termsDocument} />
}
