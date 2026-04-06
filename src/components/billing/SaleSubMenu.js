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
    <div className="w-full lg:w-52 flex-shrink-0 card overflow-hidden">
      <div className="px-4 py-3 border-b border-[var(--card-border)] hidden lg:block">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--gray-500)]">Sale</h3>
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
                  ? 'bg-[var(--primary-light)] text-[var(--primary)] font-medium'
                  : 'text-[var(--gray-500)] hover:bg-[var(--primary-light)] hover:text-[var(--primary)]'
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
