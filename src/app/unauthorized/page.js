import Link from 'next/link'

export const metadata = {
  title: 'Access Denied — Bizotic',
}

export default function UnauthorizedPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-50 dark:bg-zinc-950 px-4">
      <div className="text-center">
        <p className="text-5xl font-bold text-zinc-300 dark:text-zinc-700">403</p>
        <h1 className="mt-4 text-xl font-bold text-zinc-900 dark:text-zinc-100">Access Denied</h1>
        <p className="mt-2 text-sm text-zinc-500 dark:text-zinc-400">You don't have permission to view this page.</p>
        <Link
          href="/login"
          className="mt-6 inline-block rounded-lg bg-zinc-900 dark:bg-zinc-100 px-5 py-2.5 text-sm font-medium text-white dark:text-zinc-900 hover:bg-zinc-800 dark:hover:bg-zinc-200"
        >
          Back to Login
        </Link>
      </div>
    </div>
  )
}
