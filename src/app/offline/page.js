export const metadata = { title: 'Offline — Bizotic One' }

export default function OfflinePage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-6 text-center">
      <img src="/icon-192.png" alt="Bizotic" className="mb-6 h-16 w-16 rounded-xl" />
      <h1 className="text-2xl font-bold text-slate-900">You&apos;re offline</h1>
      <p className="mt-2 max-w-sm text-slate-500">
        Bizotic needs a connection for live data. Check your network and try again — your work is safe.
      </p>
      <a href="/" className="mt-6 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700">
        Retry
      </a>
    </div>
  )
}
