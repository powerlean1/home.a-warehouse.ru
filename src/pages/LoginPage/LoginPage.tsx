import { Navigate, useSearchParams } from 'react-router-dom'
import { MobileLayout } from '@/shared/ui/MobileLayout'
import { PageTransition } from '@/shared/ui/PageTransition'
import { AuthLegalFooter, OAuthLoginPanel } from '@/features/auth'
import { selectIsAuthenticated, useAuthStore } from '@/shared/stores/authStore'
import loginBackground from '@assets/photos/login-background.png'

/** Figma 6:4976 — 440×956, адаптив 320–448px + safe area */
export function LoginPage() {
  const isAuthenticated = useAuthStore(selectIsAuthenticated)
  const [searchParams] = useSearchParams()
  const oauthError = searchParams.get('error') === 'oauth'

  if (isAuthenticated) {
    return <Navigate to="/" replace />
  }

  return (
    <MobileLayout className="h-dvh max-h-dvh overflow-hidden bg-white">
      <PageTransition className="min-h-0 flex-1">
        <main className="login-screen" data-node-id="6:4976">
          <div className="login-screen__bg" data-node-id="143:3" aria-hidden>
            <img src={loginBackground} alt="" className="login-screen__bg-img" />
          </div>

          <div className="login-screen__top">
            <p className="login-screen__brand" data-node-id="143:4">
              АСклад
            </p>
          </div>

          <div className="login-screen__spacer" aria-hidden />

          <section className="login-screen__sheet" data-node-id="157:1006">
            <div className="login-screen__sheet-bg" data-node-id="143:2" aria-hidden />
            <div className="login-screen__sheet-content">
              <h1 className="login-screen__welcome" data-node-id="143:6">
                С возвращением!
              </h1>

              {oauthError && (
                <p className="login-screen__error" role="alert">
                  Не удалось войти. Попробуйте снова.
                </p>
              )}

              <OAuthLoginPanel className="login-screen__oauth" />
              <AuthLegalFooter className="login-screen__legal" />
            </div>
          </section>
        </main>
      </PageTransition>
    </MobileLayout>
  )
}
