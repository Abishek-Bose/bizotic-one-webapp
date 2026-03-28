import { IndianRupee, ArrowDownToLine, Scale } from 'lucide-react'

export default function InvoiceSummaryCard({ total = 0, received = 0, balance = 0, label = 'Total Sales Amount' }) {
  return (
    <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5">
      <h3 className="text-sm font-medium text-zinc-500 dark:text-zinc-400 mb-4">{label}</h3>
      <div className="grid grid-cols-3 gap-4">
        <div className="flex items-start gap-3">
          <div className="rounded-lg bg-zinc-100 dark:bg-zinc-800 p-2">
            <IndianRupee size={18} className="text-zinc-600 dark:text-zinc-400" />
          </div>
          <div>
            <p className="text-xs text-zinc-400 dark:text-zinc-500">Total</p>
            <p className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">
              Rs.{total.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </p>
          </div>
        </div>
        <div className="flex items-start gap-3">
          <div className="rounded-lg bg-green-50 dark:bg-green-950 p-2">
            <ArrowDownToLine size={18} className="text-green-600 dark:text-green-400" />
          </div>
          <div>
            <p className="text-xs text-zinc-400 dark:text-zinc-500">Received</p>
            <p className="text-lg font-semibold text-green-600 dark:text-green-400">
              Rs.{received.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </p>
          </div>
        </div>
        <div className="flex items-start gap-3">
          <div className="rounded-lg bg-amber-50 dark:bg-amber-950 p-2">
            <Scale size={18} className="text-amber-600 dark:text-amber-400" />
          </div>
          <div>
            <p className="text-xs text-zinc-400 dark:text-zinc-500">Balance</p>
            <p className="text-lg font-semibold text-amber-600 dark:text-amber-400">
              Rs.{balance.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
