import { IndianRupee, ArrowDownToLine, Clock, AlertTriangle } from 'lucide-react'

const fmt = (n) => (n || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

export default function InvoiceSummaryCard({ total = 0, received = 0, balance = 0, overdue = 0 }) {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      {/* Total Sales */}
      <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4">
        <div className="flex items-center gap-3">
          <div className="rounded-lg bg-blue-50 dark:bg-blue-950 p-2">
            <IndianRupee size={18} className="text-blue-600 dark:text-blue-400" />
          </div>
          <div>
            <p className="text-xs text-zinc-400 dark:text-zinc-500">Total Sales</p>
            <p className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">Rs.{fmt(total)}</p>
          </div>
        </div>
      </div>

      {/* Total Paid */}
      <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4">
        <div className="flex items-center gap-3">
          <div className="rounded-lg bg-green-50 dark:bg-green-950 p-2">
            <ArrowDownToLine size={18} className="text-green-600 dark:text-green-400" />
          </div>
          <div>
            <p className="text-xs text-zinc-400 dark:text-zinc-500">Total Paid</p>
            <p className="text-lg font-semibold text-green-600 dark:text-green-400">Rs.{fmt(received)}</p>
          </div>
        </div>
      </div>

      {/* Total Due */}
      <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4">
        <div className="flex items-center gap-3">
          <div className="rounded-lg bg-amber-50 dark:bg-amber-950 p-2">
            <Clock size={18} className="text-amber-600 dark:text-amber-400" />
          </div>
          <div>
            <p className="text-xs text-zinc-400 dark:text-zinc-500">Total Due</p>
            <p className="text-lg font-semibold text-amber-600 dark:text-amber-400">Rs.{fmt(balance)}</p>
          </div>
        </div>
      </div>

      {/* Overdue */}
      <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4">
        <div className="flex items-center gap-3">
          <div className="rounded-lg bg-red-50 dark:bg-red-950 p-2">
            <AlertTriangle size={18} className="text-red-600 dark:text-red-400" />
          </div>
          <div>
            <p className="text-xs text-zinc-400 dark:text-zinc-500">Overdue</p>
            <p className="text-lg font-semibold text-red-600 dark:text-red-400">Rs.{fmt(overdue)}</p>
          </div>
        </div>
      </div>
    </div>
  )
}
