import { Suspense } from 'react'
import LoginForm from '@/components/LoginForm'
import LoginLottie from '@/components/LoginLottie'

export const metadata = {
  title: 'Sign In — Bizotic Technologies',
}

export default function LoginPage() {
  return (
    <div className="flex min-h-screen" style={{ background: 'linear-gradient(135deg, #0a1628 0%, #132042 40%, #0d1a33 100%)' }}>
      {/* Left Side — Branding */}
      <div className="hidden lg:flex lg:w-3/5 flex-col items-center justify-center relative overflow-hidden px-12">
        {/* Subtle grid pattern overlay */}
        <div className="absolute inset-0 opacity-5" style={{
          backgroundImage: 'linear-gradient(rgba(255,255,255,0.1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.1) 1px, transparent 1px)',
          backgroundSize: '60px 60px',
        }} />

        {/* Glow effect behind logo */}
        <div className="absolute w-96 h-96 rounded-full opacity-20" style={{
          background: 'radial-gradient(circle, rgba(59,130,246,0.4) 0%, transparent 70%)',
        }} />

        <div className="relative z-10 flex flex-col items-center">
          <img
            src="/logo.png"
            alt="Bizotic Technologies"
            className="h-36 w-auto drop-shadow-[0_0_30px_rgba(59,130,246,0.3)]"
          />
          <LoginLottie />
        </div>
      </div>

      {/* Right Side — Login Card */}
      <div className="flex w-full lg:w-2/5 items-center justify-center px-6 py-12">
        <div className="w-full max-w-md">
          {/* Mobile logo */}
          <div className="lg:hidden mb-10 text-center">
            <img
              src="/logo.png"
              alt="Bizotic Technologies"
              className="mx-auto h-20 w-auto mb-4 drop-shadow-[0_0_20px_rgba(59,130,246,0.3)]"
            />
            <h1 className="text-2xl font-bold tracking-wider text-white/90">BIZOTIC</h1>
            <p className="text-xs tracking-[0.3em] text-orange-400 font-medium">TECHNOLOGIES</p>
          </div>

          <div className="rounded-2xl bg-white shadow-2xl shadow-black/20 p-8">
            <div className="mb-6 text-center">
              <h2 className="text-xl font-bold"><span className="text-blue-500">Portal</span> <span className="text-[var(--foreground)]">Login</span></h2>
            </div>

            <Suspense fallback={null}>
              <LoginForm />
            </Suspense>

            <p className="mt-6 text-center text-xs text-[var(--gray-500)]">
              Unable to login? Contact{' '}
              <a href="mailto:support@bizotic.in" className="text-blue-500 hover:text-blue-600 underline">
                IT Support
              </a>
            </p>
          </div>

          <p className="mt-6 text-center text-xs text-blue-200/30">
            &copy; {new Date().getFullYear()} Bizotic Technologies. All rights reserved.
          </p>
        </div>
      </div>
    </div>
  )
}
