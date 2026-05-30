import GstNoticeTable from '@/components/gst-notice/GstNoticeTable'

export const metadata = {
  title: 'GST Notices — Bizotic',
}

// /app/gst-notice — standalone tracker for department-issued GST notices.
// Previously only reachable as a category view under /admin/tasks?category=
// GST+Notice; this top-level route lets users (and the sidebar) treat it as
// a first-class workflow alongside DSC, GST Registration etc.
//
// All read/write gating + tenant scoping lives inside the table component.
export default function GstNoticePage() {
  return (
    <div className="space-y-6">
      <GstNoticeTable title="GST Notices" />
    </div>
  )
}
