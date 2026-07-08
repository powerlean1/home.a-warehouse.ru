import { Link } from 'react-router-dom'
import { MobileLayout } from '@/shared/ui/MobileLayout'
import { PageTransition } from '@/shared/ui/PageTransition'
import type { LegalDocument } from '@/shared/legal/documents'

interface LegalPageProps {
  document: LegalDocument
}

export function LegalPage({ document }: LegalPageProps) {
  return (
    <MobileLayout>
      <PageTransition>
        <main className="flex flex-1 flex-col gap-6 px-login pb-login pt-login">
          <header>
            <Link
              to="/login"
              className="text-base font-medium text-text-legal underline decoration-text-legal underline-offset-2"
            >
              ← Назад
            </Link>
            <h1 className="mt-4 text-2xl font-semibold text-text">{document.title}</h1>
            <p className="mt-2 text-sm text-text-subtle">Обновлено: {document.updatedAt}</p>
          </header>

          <div className="flex flex-col gap-6">
            {document.sections.map((section) => (
              <section key={section.title}>
                <h2 className="text-lg font-semibold text-text">{section.title}</h2>
                <div className="mt-3 flex flex-col gap-3">
                  {section.paragraphs.map((paragraph) => (
                    <p key={paragraph.slice(0, 40)} className="text-base leading-relaxed text-text-secondary">
                      {paragraph}
                    </p>
                  ))}
                </div>
              </section>
            ))}
          </div>
        </main>
      </PageTransition>
    </MobileLayout>
  )
}
