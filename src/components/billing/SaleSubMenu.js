'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { FileText, FileCheck, FileClock, ArrowDownToLine, Truck, ShoppingCart, RotateCcw } from 'lucide-react'

const menuItems = [
  { href: 'billing', label: 'Sale Invoices', icon: FileText },
  { href: 'billing/estimates', label: 'Estimate/Quotation', icon: FileCheck },
  { href: 'billing/proforma', label: 'Proforma Invoice', icon: FileClock },
  { href: 'billing/payment-in', label: 'Payment-In', icon: ArrowDownToLine },
  { href: 'billing/sale-order', label: 'Sale Order', icon: ShoppingCart },
  { href: 'billing/delivery-challan', label: 'Delivery Challan', icon: Truck },
  { href: 'billing/credit-note', label: 'Sale Return/Credit Note', icon: RotateCcw },
]

export default function SaleSubMenu({ basePrefix = '/admin' }) {
  const pathname = usePathname()

  return (
    <div className="w-full lg:w-52 flex-shrink-0 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 overflow-hidden">
      <div className="px-4 py-3 border-b border-zinc-200 dark:border-zinc-800 hidden lg:block">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">Sale</h3>
      </div>
      {/* Mobile: horizontal scroll | Desktop: vertical list */}
      <nav className="flex lg:flex-col overflow-x-auto lg:overflow-x-visible p-2 gap-1 lg:gap-0.5">
        {menuItems.map((item) => {
          const fullHref = `${basePrefix}/${item.href}`
          const active = pathname === fullHref || (item.href !== 'billing' && pathname.startsWith(fullHref + '/'))
            || (item.href === 'billing' && pathname === fullHref)

          const Icon = item.icon
          return (
            <Link
              key={item.href}
              href={fullHref}
              className={`flex items-center gap-2 lg:gap-2.5 rounded-lg px-3 py-2.5 lg:py-2 text-sm whitespace-nowrap transition-colors min-w-0 ${
                active
                  ? 'bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 font-medium'
                  : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-50 dark:hover:bg-zinc-800/50 hover:text-zinc-900 dark:hover:text-zinc-100'
              }`}
            >
              <Icon size={16} className="flex-shrink-0" />
              <span className="truncate">{item.label}</span>
            </Link>
          )
        })}
      </nav>
    </div>
  )
}
