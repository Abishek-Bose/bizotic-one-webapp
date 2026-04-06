import { IndianRupee, ArrowDownToLine, Clock, AlertTriangle } from 'lucide-react'

const fmt = (n) => (n || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

export default function InvoiceSummaryCard({ total = 0, received = 0, balance = 0, overdue = 0 }) {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      <div className="card p-4">
        <div className="flex items-center gap-3">
          <div className="rounded-md p-2" style={{ background: 'var(--info-light)' }}>
            <IndianRupee size={18} style={{ color: 'var(--info)' }} />
          </div>
          <div>
            <p className="text-xs" style={{ color: 'var(--gray-500)' }}>Total Sales</p>
            <p className="text-lg font-semibold" style={{ color: 'var(--foreground)' }}>Rs.{fmt(total)}</p>
          </div>
        </div>
      </div>

      <div className="card p-4">
        <div className="flex items-center gap-3">
          <div className="rounded-md p-2" style={{ background: 'var(--success-light)' }}>
            <ArrowDownToLine size={18} style={{ color: 'var(--success)' }} />
          </div>
          <div>
            <p className="text-xs" style={{ color: 'var(--gray-500)' }}>Total Paid</p>
            <p className="text-lg font-semibold" style={{ color: 'var(--success)' }}>Rs.{fmt(received)}</p>
          </div>
        </div>
      </div>

      <div className="card p-4">
        <div className="flex items-center gap-3">
          <div className="rounded-md p-2" style={{ background: 'var(--warning-light)' }}>
            <Clock size={18} style={{ color: 'var(--warning)' }} />
          </div>
          <div>
            <p className="text-xs" style={{ color: 'var(--gray-500)' }}>Total Due</p>
            <p className="text-lg font-semibold" style={{ color: 'var(--warning)' }}>Rs.{fmt(balance)}</p>
          </div>
        </div>
      </div>

      <div className="card p-4">
        <div className="flex items-center gap-3">
          <div className="rounded-md p-2" style={{ background: 'var(--danger-light)' }}>
            <AlertTriangle size={18} style={{ color: 'var(--danger)' }} />
          </div>
          <div>
            <p className="text-xs" style={{ color: 'var(--gray-500)' }}>Overdue</p>
            <p className="text-lg font-semibold" style={{ color: 'var(--danger)' }}>Rs.{fmt(overdue)}</p>
          </div>
        </div>
      </div>
    </div>
  )
}
