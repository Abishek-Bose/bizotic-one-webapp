import Link from 'next/link'

export const metadata = {
  title: 'Access Denied — Bizotic',
}

export default function UnauthorizedPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[var(--background)] dark:bg-[var(--card-bg)] px-4">
      <div className="text-center">
        <p className="text-5xl font-bold text-zinc-300 dark:text-[var(--foreground)]">403</p>
        <h1 className="mt-4 text-xl font-bold"  style={{ color: 'var(--foreground)' }}>Access Denied</h1>
        <p className="mt-2 text-sm text-[var(--gray-500)]">You don't have permission to view this page.</p>
        <Link
          href="/login"
          className="mt-6 inline-block rounded-lg bg-[var(--primary)] px-5 py-2.5 text-sm font-medium text-white dark:text-[var(--foreground)] hover:bg-[var(--card-bg)] dark:hover:bg-[var(--gray-100)]"
        >
          Back to Login
        </Link>
      </div>
    </div>
  )
}
