import Link from 'next/link'

export const metadata = {
  title: 'Page not found — Bizotic One',
  robots: { index: false, follow: true },
}

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-6 text-center">
      <p className="font-bold text-7xl text-(--primary)">404</p>
      <h1 className="mt-4 text-2xl font-semibold text-(--foreground)">Page not found</h1>
      <p className="mt-3 max-w-md text-(--body-color)">
        The page you’re looking for doesn’t exist or may have moved.
      </p>
      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <Link
          href="/"
          className="rounded-full bg-(--primary) px-6 py-3 text-sm font-semibold text-white transition hover:opacity-90"
        >
          Go to homepage
        </Link>
        <Link
          href="/access"
          className="rounded-full border border-(--border-color) px-6 py-3 text-sm font-semibold text-(--foreground) transition hover:bg-(--light-500)"
        >
          Sign in
        </Link>
      </div>
    </main>
  )
}
