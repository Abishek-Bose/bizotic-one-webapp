import { Suspense } from 'react'
import LoginForm from '@/components/LoginForm'

export const metadata = {
  title: 'Sign In — Bizotic Technologies',
}

export default function LoginPage() {
  return (
    <div className="min-h-screen bg-background">
      <div className="grid min-h-screen grid-cols-1 lg:grid-cols-2">
        {/* Left — Form */}
        <div className="flex min-h-screen flex-col overflow-y-auto px-6 py-8 lg:px-16">
          <div className="mx-auto flex w-full max-w-md flex-1 flex-col">
            <div className="flex flex-1 flex-col justify-center">
              <div className="mb-8 text-center">
                <img
                  src="/logo.png"
                  alt="Bizotic Technologies"
                  className="mx-auto h-16 w-auto"
                />
              </div>

              <div>
                <div className="mb-6">
                  <h3 className="mb-2 text-2xl font-semibold text-foreground">Sign In</h3>
                  <p className="text-sm text-(--body-color)">
                    Access the Bizotic CRM dashboard using your email and password.
                  </p>
                </div>

                <Suspense fallback={null}>
                  <LoginForm />
                </Suspense>
              </div>
            </div>

            <div className="pt-8 text-center">
              <p className="text-sm text-(--body-color)">
                Copyright &copy; {new Date().getFullYear()} - Bizotic Technologies
              </p>
            </div>
          </div>
        </div>

        {/* Right — Illustration panel */}
        <div
          className="hidden bg-(--light-300) bg-cover bg-center lg:block"
          style={{ backgroundImage: 'url(/login_cover.png)' }}
          aria-hidden="true"
        />

      </div>
    </div>
  )
}
