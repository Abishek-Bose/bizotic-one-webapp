import LoginForm from '@/components/LoginForm'

export const metadata = {
  title: 'Sign In — Bizotic',
}

export default function LoginPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-50 dark:bg-zinc-950 px-4">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <img src="/logo.png" alt="Bizotic" className="mx-auto h-24 w-auto drop-shadow-[0_2px_4px_rgba(0,0,0,0.3)] dark:invert dark:hue-rotate-180 dark:drop-shadow-[0_2px_4px_rgba(255,255,255,0.3)]" />
          <p className="mt-2 text-sm text-zinc-500 dark:text-zinc-400">Sign in to your account</p>
        </div>

        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 shadow-sm">
          <LoginForm />
        </div>
      </div>
    </div>
  )
}
