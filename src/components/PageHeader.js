// Page title + optional record count + actions slot.
//
// Breadcrumbs are now rendered globally by <AutoBreadcrumb /> in
// DashboardShell, so the `breadcrumb` prop here is accepted (for
// backwards compatibility with the dozens of pages already passing it)
// but no longer rendered — having two breadcrumbs would duplicate the
// trail. Pages can simply drop the prop next time they're touched.
//
// Usage:
//   <PageHeader title="Clients" count={total} />
//
//   <PageHeader title="New Deal">
//     <button>Save</button>
//   </PageHeader>

// eslint-disable-next-line no-unused-vars
export default function PageHeader({ breadcrumb, title, count, children }) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-center gap-2">
        <h1 className="text-xl font-bold text-[var(--foreground)]">{title}</h1>
        {count !== undefined && count !== null && (
          <span
            className="inline-flex items-center justify-center rounded-full px-2.5 py-0.5 text-xs font-bold text-white"
            style={{ background: 'var(--primary)', minWidth: 28 }}
          >
            {count}
          </span>
        )}
      </div>
      {children && (
        <div className="flex flex-wrap items-center gap-2">
          {children}
        </div>
      )}
    </div>
  )
}
