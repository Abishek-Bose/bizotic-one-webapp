'use client'

import Link from 'next/link'
import { usePathname, useSearchParams } from 'next/navigation'
import {
  LayoutDashboard, Users, UsersRound, Building2, ListTodo, Receipt,
  LogOut, Menu, X, UserCircle, ClipboardCheck, ScrollText, FileText,
  Clock, Package, Wallet, CalendarCheck, MessageCircle, Bell, Settings,
  ChevronDown, ChevronRight, ArrowLeftToLine, ArrowRightToLine, Calendar,
  Briefcase, UserPlus, CalendarOff, MapPin, Home, Plus, Minus,
  Calculator, Landmark, BarChart3, Award, BriefcaseBusiness, MoreHorizontal,
  FileSpreadsheet, LifeBuoy, FileCheck, BookOpen, Sparkles, Search, History, Star,
  FileClock, ArrowDownToLine, ShoppingCart, Truck, RotateCcw,
  CalendarClock, FilePlus2, FileX, FileBarChart2,
  ShieldCheck, Eye, Handshake, TrendingUp, FolderKanban, PauseCircle,
  IndianRupee,
} from 'lucide-react'
import { useState, useEffect, useMemo, Suspense } from 'react'
import { useSidebar } from './SidebarContext'
import { useHasPermission } from './UserContext'

/**
 * Recursively drop links the current user can't access. A link is dropped if
 * it has a `permission` key that the user doesn't hold; a child-bearing link
 * whose own permission passes is kept, but its `children` are filtered the
 * same way and the link is dropped if every child got filtered out.
 *
 * Sections with no remaining links are dropped too — this avoids empty
 * "ACCOUNTING TASKS" headers when a user has no GST permissions, etc.
 */
function filterSectionsByPermission(sections, can) {
  const filterLink = (link) => {
    if (link.permission && !can(link.permission)) return null
    if (Array.isArray(link.children)) {
      const kept = link.children.map(filterLink).filter(Boolean)
      // If the parent itself has no own permission and ALL children were
      // filtered out, drop the parent — there's nothing to navigate to.
      if (kept.length === 0 && !link.permission) return null
      return { ...link, children: kept }
    }
    return link
  }
  return sections
    .map(s => ({ ...s, links: s.links.map(filterLink).filter(Boolean) }))
    .filter(s => s.links.length > 0)
}

/**
 * Drop sidebar entries that admin marked hidden in /admin/privacy-settings.
 * `hiddenKeys` uses the format "GROUP::ITEM[::CHILD]" or just "GROUP" to hide
 * a whole group. Group + item labels are stable across all four role
 * sidebars, so a single hide rule applies to every role naturally.
 */
function filterSectionsByPrivacy(sections, hiddenKeys) {
  if (!hiddenKeys || hiddenKeys.length === 0) return sections
  const hidden = hiddenKeys instanceof Set ? hiddenKeys : new Set(hiddenKeys)
  const filterLink = (link, groupLabel) => {
    const itemKey = `${groupLabel}::${link.label}`
    if (hidden.has(itemKey)) return null
    if (Array.isArray(link.children)) {
      const kept = link.children.map(child => {
        const childKey = `${groupLabel}::${link.label}::${child.label}`
        return hidden.has(childKey) ? null : child
      }).filter(Boolean)
      // If every child was hidden, drop the parent too.
      if (kept.length === 0) return null
      return { ...link, children: kept }
    }
    return link
  }
  return sections
    .filter(s => !hidden.has(s.label))
    .map(s => ({ ...s, links: s.links.map(l => filterLink(l, s.label)).filter(Boolean) }))
    .filter(s => s.links.length > 0)
}

// ── Navigation definitions per role ──

export const adminSections = [
  {
    label: 'MAIN MENU',
    links: [
      { href: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard, children: [
        { href: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard },
        { href: '/admin/dashboard/sales-overview', label: 'Sales Overview', icon: BarChart3 },
        { href: '/admin/dashboard/executive', label: 'Executive Dashboard', icon: Briefcase },
        { href: '/admin/dashboard/deals', label: 'Deals Dashboard', icon: Handshake, permission: 'deals.view' },
        { href: '/admin/dashboard/leads', label: 'Leads Dashboard', icon: UserPlus, permission: 'leads.view' },
        { href: '/admin/dashboard/project', label: 'Project Dashboard', icon: FolderKanban },
        { href: '/admin/dashboard/revenue-summary', label: 'Revenue Summary', icon: IndianRupee },
        { href: '/admin/dashboard/growth', label: 'Growth Dashboard', icon: TrendingUp },
        { href: '/admin/dashboard/practice-ops', label: 'Practice Ops', icon: BarChart3, permission: 'analytics.view_team' },
      ]},
    ],
  },
  {
    label: 'CRM',
    links: [
      { href: '/app/clients', label: 'Clients', icon: Building2, permission: 'clients.view' },
      { href: '/app/deals', label: 'Deals', icon: Briefcase, permission: 'deals.view' },
      { href: '/app/leads', label: 'Leads', icon: UserPlus, permission: 'leads.view' },
      { href: '/admin/tasks', label: 'Tasks', icon: ListTodo, permission: 'tasks.view' },
      { href: '/admin/calendar', label: 'Calendar', icon: Calendar },
      { href: '/admin/users', label: 'User & Team', icon: UsersRound, children: [
        { href: '/admin/users', label: 'Users' },
        { href: '/admin/teams', label: 'Teams' },
        { href: '/admin/user-activity-report', label: 'User Activity Report' },
        { href: '/admin/user-login-report', label: 'User Login Report' },
        { href: '/admin/team-performance-report', label: 'Team Performance Report' },
      ]},
    ],
  },
  {
    label: 'ACCOUNTING TASKS',
    links: [
      { href: '/app/whatsapp', label: 'WhatsApp', icon: MessageCircle },
      { href: '/app/gst', label: 'GST', icon: Calculator, children: [
        { href: '/app/gst', label: 'Overview', icon: Eye },
        { href: '/app/gst-taxpayer', label: 'Search Taxpayer', icon: Search },
        { href: '/app/gst-log', label: 'GST Log', icon: ScrollText },
        { href: '/app/ai', label: 'AI Assist', icon: Sparkles },
        { href: '/admin/tasks?category=GST+Registration', label: 'GST Registration', icon: FilePlus2 },
        { href: '/admin/tasks?category=GSTR1+Filling', label: 'GSTR1 Filling', icon: FileText },
        { href: '/admin/tasks?category=GSTR1(QRMP)', label: 'GSTR1 (QRMP)', icon: FileSpreadsheet },
        { href: '/admin/tasks?category=GSTR3B+Filling', label: 'GSTR3B Filling', icon: FileText },
        { href: '/admin/tasks?category=GSTR3B(QRMP)', label: 'GSTR3B (QRMP)', icon: FileSpreadsheet },
        { href: '/admin/tasks?category=GST+Composition+Filling', label: 'GST Composition Filling', icon: FileSpreadsheet },
        { href: '/admin/tasks?category=GST+Suspend', label: 'GST Suspend', icon: PauseCircle },
        { href: '/admin/tasks?category=GST+Cancel', label: 'GST Cancel', icon: FileX },
        { href: '/admin/tasks?category=Form+10', label: 'Form 10', icon: FileText },
        { href: '/admin/tasks?category=GSTR+9', label: 'GSTR 9', icon: FileBarChart2 },
        { href: '/admin/tasks?category=GSTR+9C', label: 'GSTR 9C', icon: FileBarChart2 },
        { href: '/admin/tasks?category=TDS-GST', label: 'TDS-GST', icon: Receipt },
        { href: '/admin/tasks?category=GST+Notice', label: 'GST Notice', icon: Bell },
      ]},
      { href: '/admin/income-tax', label: 'Income Tax', icon: Landmark, children: [
        { href: '/admin/income-tax', label: 'Overview', icon: Eye },
        { href: '/admin/income-tax/search', label: 'Search', icon: Search },
        { href: '/admin/income-tax/deadlines', label: 'Form Deadlines', icon: CalendarClock },
        { href: '/admin/tasks?category=ITR1', label: 'ITR1', icon: FileText },
        { href: '/admin/tasks?category=ITR2', label: 'ITR2', icon: FileText },
        { href: '/admin/tasks?category=ITR3', label: 'ITR3', icon: FileText },
        { href: '/admin/tasks?category=ITR4', label: 'ITR4', icon: FileText },
        { href: '/admin/tasks?category=ITR5', label: 'ITR5', icon: FileText },
        { href: '/admin/tasks?category=ITR6', label: 'ITR6', icon: FileText },
        { href: '/admin/tasks?category=ITR7', label: 'ITR7', icon: FileText },
        { href: '/admin/tasks?category=TDS+Filling', label: 'TDS Filling', icon: Receipt },
        { href: '/admin/tasks?category=IT+Notice', label: 'Notice', icon: Bell },
        { href: '/admin/tasks?category=IT+Other', label: 'Other', icon: MoreHorizontal },
      ]},
      { href: '/admin/audit', label: 'Audit', icon: FileCheck, children: [
        { href: '/admin/audit', label: 'Overview', icon: Eye },
        { href: '/admin/audit/search', label: 'Search', icon: Search },
        { href: '/admin/audit/deadlines', label: 'Form Deadlines', icon: CalendarClock },
        { href: '/admin/tasks?category=Statutory+Audit', label: 'Statutory Audit', icon: ShieldCheck },
        { href: '/admin/tasks?category=Tax+Audit', label: 'Tax Audit', icon: ShieldCheck },
        { href: '/admin/tasks?category=Internal+Audit', label: 'Internal Audit', icon: ShieldCheck },
        { href: '/admin/tasks?category=Stock+Audit', label: 'Stock Audit', icon: Package },
        { href: '/admin/tasks?category=GST+Audit', label: 'GST Audit', icon: ShieldCheck },
        { href: '/admin/tasks?category=Concurrent+Audit', label: 'Concurrent Audit', icon: ShieldCheck },
        { href: '/admin/tasks?category=Bank+Audit', label: 'Bank Audit', icon: Landmark },
        { href: '/admin/tasks?category=Audit+Other', label: 'Other', icon: MoreHorizontal },
      ]},
      { href: '/admin/balance-sheet', label: 'Balance Sheet', icon: BarChart3, children: [
        { href: '/admin/balance-sheet', label: 'Overview', icon: Eye },
        { href: '/admin/balance-sheet/search', label: 'Search', icon: Search },
        { href: '/admin/balance-sheet/deadlines', label: 'Form Deadlines', icon: CalendarClock },
        { href: '/admin/tasks?category=1+Year+Balance', label: 'Balance Sheet', icon: BarChart3 },
        { href: '/admin/tasks?category=2+Year+Balance', label: 'Balance Sheet Estimated & Projected', icon: TrendingUp },
        { href: '/admin/tasks?category=3+Year+Balance', label: 'CMA Report', icon: FileBarChart2 },
        { href: '/admin/tasks?category=4+Year+Balance', label: 'Project Report', icon: FileBarChart2 },
        { href: '/admin/tasks?category=BS+Other', label: 'Other', icon: MoreHorizontal },
      ]},
      { href: '/admin/ca-certificate', label: 'CA Certificate', icon: Award, children: [
        { href: '/admin/ca-certificate', label: 'Overview', icon: Eye },
        { href: '/admin/ca-certificate/search', label: 'Search', icon: Search },
        { href: '/admin/ca-certificate/deadlines', label: 'Form Deadlines', icon: CalendarClock },
        { href: '/admin/tasks?category=NetWorth', label: 'NetWorth', icon: Wallet },
        { href: '/admin/tasks?category=UDIN', label: 'UDIN', icon: FileCheck },
        { href: '/admin/tasks?category=Liquidity+Certificate', label: 'Liquidity Certificate', icon: Wallet },
        { href: '/admin/tasks?category=Valuation+Certificate', label: 'Valuation Certificate', icon: Award },
        { href: '/admin/tasks?category=CA+Other', label: 'Other', icon: MoreHorizontal },
      ]},
      { href: '/admin/mca', label: 'MCA', icon: BriefcaseBusiness, children: [
        { href: '/admin/mca', label: 'Overview', icon: Eye },
        { href: '/admin/mca/search', label: 'Search', icon: Search },
        { href: '/admin/mca/deadlines', label: 'Form Deadlines', icon: CalendarClock },
        { href: '/admin/mca-log', label: 'MCA Log', icon: ScrollText },
        { href: '/admin/tasks?category=Company+Incorporation+Forms', label: 'Company Incorporation Forms', icon: FilePlus2 },
        { href: '/admin/tasks?category=Director+%26+KYC+Forms', label: 'Director & KYC Forms', icon: Users },
        { href: '/admin/tasks?category=Annual+Filing+Forms', label: 'Annual Filing Forms', icon: FileText },
        { href: '/admin/tasks?category=Charge+%26+Loan+Related', label: 'Charge & Loan Related', icon: FileText },
        { href: '/admin/tasks?category=Share+%26+Capital+Related', label: 'Share & Capital Related', icon: FileText },
        { href: '/admin/tasks?category=LLP+Forms', label: 'LLP Forms', icon: FileText },
        { href: '/admin/tasks?category=Closure+%2F+Strike+Off', label: 'Closure / Strike Off', icon: FileX },
        { href: '/admin/tasks?category=Event+Based+Forms', label: 'Event Based Forms', icon: CalendarClock },
      ]},
      { href: '/admin/tasks?category=Notice', label: 'Notice', icon: Bell },
      { href: '/admin/tasks?category=Other', label: 'Other', icon: MoreHorizontal },
    ],
  },
  {
    label: 'FINANCE',
    links: [
      { href: '/admin/billing', label: 'Billing', icon: Receipt, permission: 'billing.view', children: [
        { href: '/admin/billing', label: 'Sale Invoices', icon: FileText },
        { href: '/admin/billing/estimates', label: 'Estimate/Quotation', icon: FileCheck },
        { href: '/admin/billing/proforma', label: 'Proforma Invoice', icon: FileClock },
        { href: '/admin/billing/payment-in', label: 'Payment-In', icon: ArrowDownToLine },
        { href: '/admin/billing/sale-order', label: 'Sale Order', icon: ShoppingCart },
        { href: '/admin/billing/delivery-challan', label: 'Delivery Challan', icon: Truck },
        { href: '/admin/billing/credit-note', label: 'Sale Return/Credit Note', icon: RotateCcw },
      ]},
      { href: '/admin/net-price-quotes', label: 'Net Price Quote', icon: FileSpreadsheet, permission: 'netPriceQuotes.view' },
      { href: '/admin/items', label: 'Items', icon: Package },
      { href: '/admin/expenses', label: 'Expenses', icon: Wallet },
    ],
  },
  {
    label: 'HR',
    links: [
      { href: '/admin/attendance', label: 'Attendance', icon: CalendarCheck, permission: 'attendance.view_own' },
      { href: '/admin/time-logs', label: 'Time Logs', icon: Clock },
      { href: '/admin/leave-requests', label: 'Leave Requests', icon: CalendarOff },
      { href: '/admin/wfh-requests', label: 'WFH Requests', icon: Home },
      { href: '/admin/holidays', label: 'Holidays', icon: Calendar },
      { href: '/admin/policies', label: 'Policies', icon: BookOpen },
      { href: '/admin/profile-requests', label: 'Profile Requests', icon: ClipboardCheck },
    ],
  },
  {
    label: 'SYSTEM',
    links: [
      { href: '/admin/roles-permissions', label: 'Roles & Permissions', icon: Settings },
      { href: '/admin/user-permissions', label: 'User Permissions', icon: Settings },
      { href: '/admin/privacy-settings', label: 'Privacy Settings', icon: Settings },
      { href: '/admin/departments', label: 'Departments', icon: Building2 },
      { href: '/admin/reports', label: 'Reports', icon: FileText, permission: 'reports.view_own' },
      { href: '/admin/audit-log', label: 'Audit Log', icon: ScrollText },
      { href: '/admin/support-tickets', label: 'Support Tickets', icon: LifeBuoy },
      { href: '/admin/notifications', label: 'Notifications', icon: Bell },
      { href: '/admin/chat', label: 'Chat', icon: MessageCircle },
      { href: '/admin/company-settings', label: 'Company Settings', icon: Settings },
      { href: '/admin/settings/notifications', label: 'Notification Defaults', icon: Settings, permission: 'settings.edit' },
      { href: '/app/settings/notifications', label: 'My Notification Preferences', icon: Bell },
      { href: '/admin/office-location', label: 'Office Location', icon: MapPin },
      { href: '/admin/accounting-clients/manage', label: 'Accounting Clients — BDM', icon: UsersRound },
      { href: '/admin/profile', label: 'Profile', icon: UserCircle },
    ],
  },
]

export const bdmSections = [
  { label: 'MAIN MENU', links: [{ href: '/bdm/dashboard', label: 'Dashboard', icon: LayoutDashboard }] },
  {
    label: 'CRM',
    links: [
      { href: '/bdm/tasks', label: 'Tasks', icon: ListTodo, permission: 'tasks.view' },
      { href: '/app/clients', label: 'Clients', icon: Building2, permission: 'clients.view' },
      { href: '/app/deals', label: 'Deals', icon: Briefcase, permission: 'deals.view' },
      { href: '/app/leads', label: 'Leads', icon: UserPlus, permission: 'leads.view' },
      { href: '/bdm/calendar', label: 'Calendar', icon: Calendar },
    ],
  },
  {
    label: 'ACCOUNTING TASKS',
    links: [
      { href: '/app/whatsapp', label: 'WhatsApp', icon: MessageCircle },
      { href: '/app/gst', label: 'GST', icon: Calculator, children: [
        { href: '/app/gst', label: 'Overview' },
        { href: '/app/gst-taxpayer', label: 'Search Taxpayer' },
        { href: '/app/gst-log', label: 'GST Log' },
        { href: '/app/ai', label: 'AI Assist' },
        { href: '/bdm/tasks?category=GST+Registration', label: 'GST Registration' },
        { href: '/bdm/tasks?category=GSTR1+Filling', label: 'GSTR1 Filling' },
        { href: '/bdm/tasks?category=GSTR3B+Filling', label: 'GSTR3B Filling' },
        { href: '/bdm/tasks?category=GST+Composition+Filling', label: 'GST Composition Filling' },
        { href: '/bdm/tasks?category=GST+Cancel', label: 'GST Cancel' },
        { href: '/bdm/tasks?category=Form+10', label: 'Form 10' },
        { href: '/bdm/tasks?category=GSTR+9', label: 'GSTR 9' },
        { href: '/bdm/tasks?category=GSTR+9C', label: 'GSTR 9C' },
        { href: '/bdm/tasks?category=TDS-GST', label: 'TDS-GST' },
        { href: '/bdm/tasks?category=GSTR1(QRMP)', label: 'GSTR1 (QRMP)' },
        { href: '/bdm/tasks?category=GSTR3B(QRMP)', label: 'GSTR3B (QRMP)' },
        { href: '/bdm/tasks?category=GST+Suspend', label: 'GST Suspend' },
        { href: '/bdm/tasks?category=GST+Notice', label: 'GST Notice' },
      ]},
      { href: '/bdm/tasks?category=Income+Tax', label: 'Income Tax', icon: Landmark, children: [
        { href: '/bdm/tasks?category=ITR1', label: 'ITR1' },
        { href: '/bdm/tasks?category=ITR2', label: 'ITR2' },
        { href: '/bdm/tasks?category=ITR3', label: 'ITR3' },
        { href: '/bdm/tasks?category=ITR4', label: 'ITR4' },
        { href: '/bdm/tasks?category=ITR5', label: 'ITR5' },
        { href: '/bdm/tasks?category=ITR6', label: 'ITR6' },
        { href: '/bdm/tasks?category=ITR7', label: 'ITR7' },
        { href: '/bdm/tasks?category=TDS+Filling', label: 'TDS Filling' },
        { href: '/bdm/tasks?category=IT+Notice', label: 'Notice' },
        { href: '/bdm/tasks?category=IT+Other', label: 'Other' },
      ]},
      { href: '/bdm/tasks?category=Balance+Sheet', label: 'Balance Sheet', icon: BarChart3, children: [
        { href: '/bdm/tasks?category=1+Year+Balance', label: '1 Year Balance' },
        { href: '/bdm/tasks?category=2+Year+Balance', label: '2 Year Balance' },
        { href: '/bdm/tasks?category=3+Year+Balance', label: '3 Year Balance' },
        { href: '/bdm/tasks?category=4+Year+Balance', label: '4 Year Balance' },
        { href: '/bdm/tasks?category=5+Year+Balance', label: '5 Year Balance' },
        { href: '/bdm/tasks?category=6+Year+Balance', label: '6 Year Balance' },
        { href: '/bdm/tasks?category=7+Year+Balance', label: '7 Year Balance' },
        { href: '/bdm/tasks?category=BS+Other', label: 'Other' },
      ]},
      { href: '/bdm/tasks?category=CA+Certificate', label: 'CA Certificate', icon: Award, children: [
        { href: '/bdm/tasks?category=NetWorth', label: 'NetWorth' },
        { href: '/bdm/tasks?category=UDIN', label: 'UDIN' },
        { href: '/bdm/tasks?category=Liquidity+Certificate', label: 'Liquidity Certificate' },
        { href: '/bdm/tasks?category=Valuation+Certificate', label: 'Valuation Certificate' },
        { href: '/bdm/tasks?category=CA+Other', label: 'Other' },
      ]},
      { href: '/bdm/tasks?category=MCA', label: 'MCA', icon: BriefcaseBusiness },
      { href: '/bdm/tasks?category=Notice', label: 'Notice', icon: Bell },
      { href: '/bdm/tasks?category=Other', label: 'Other', icon: MoreHorizontal },
    ],
  },
  {
    label: 'FINANCE',
    links: [
      { href: '/bdm/billing', label: 'Billing', icon: Receipt, permission: 'billing.view', children: [
        { href: '/bdm/billing', label: 'Sale Invoices', icon: FileText },
        { href: '/bdm/billing/estimates', label: 'Estimate/Quotation', icon: FileCheck },
        { href: '/bdm/billing/proforma', label: 'Proforma Invoice', icon: FileClock },
        { href: '/bdm/billing/payment-in', label: 'Payment-In', icon: ArrowDownToLine },
        { href: '/bdm/billing/sale-order', label: 'Sale Order', icon: ShoppingCart },
        { href: '/bdm/billing/delivery-challan', label: 'Delivery Challan', icon: Truck },
        { href: '/bdm/billing/credit-note', label: 'Sale Return/Credit Note', icon: RotateCcw },
      ]},
      { href: '/bdm/net-price-quotes', label: 'Net Price Quote', icon: FileSpreadsheet, permission: 'netPriceQuotes.view' },
      { href: '/bdm/items', label: 'Items', icon: Package },
      { href: '/bdm/expenses', label: 'Expenses', icon: Wallet },
    ],
  },
  {
    label: 'HR',
    links: [
      { href: '/bdm/attendance', label: 'Attendance', icon: CalendarCheck, permission: 'attendance.view_own' },
      { href: '/bdm/leave-requests', label: 'Leave Request', icon: CalendarOff },
      { href: '/bdm/wfh-requests', label: 'WFH Request', icon: Home },
      { href: '/bdm/holidays', label: 'Holidays', icon: Calendar },
      { href: '/bdm/policies', label: 'Policies', icon: BookOpen },
    ],
  },
  {
    label: 'SYSTEM',
    links: [
      { href: '/bdm/reports', label: 'Reports', icon: FileText, permission: 'reports.view_own' },
      { href: '/bdm/notifications', label: 'Notifications', icon: Bell },
      { href: '/app/settings/notifications', label: 'My Notification Preferences', icon: Settings },
      { href: '/bdm/chat', label: 'Chat', icon: MessageCircle },
      { href: '/bdm/profile', label: 'Profile', icon: UserCircle },
    ],
  },
]

export const leaderSections = [
  { label: 'MAIN MENU', links: [{ href: '/leader/dashboard', label: 'Dashboard', icon: LayoutDashboard }] },
  {
    label: 'CRM',
    links: [
      { href: '/leader/tasks', label: 'Tasks', icon: ListTodo, permission: 'tasks.view' },
      { href: '/app/clients', label: 'Clients', icon: Building2, permission: 'clients.view' },
      { href: '/app/deals', label: 'Deals', icon: Briefcase, permission: 'deals.view' },
      { href: '/app/leads', label: 'Leads', icon: UserPlus, permission: 'leads.view' },
      { href: '/leader/calendar', label: 'Calendar', icon: Calendar },
      { href: '/leader/team', label: 'My Team', icon: UsersRound },
    ],
  },
  {
    label: 'ACCOUNTING TASKS',
    links: [
      { href: '/app/whatsapp', label: 'WhatsApp', icon: MessageCircle },
      { href: '/app/gst', label: 'GST', icon: Calculator, children: [
        { href: '/app/gst', label: 'Overview' },
        { href: '/app/gst-taxpayer', label: 'Search Taxpayer' },
        { href: '/app/gst-log', label: 'GST Log' },
        { href: '/app/ai', label: 'AI Assist' },
        { href: '/leader/tasks?category=GST+Registration', label: 'GST Registration' },
        { href: '/leader/tasks?category=GSTR1+Filling', label: 'GSTR1 Filling' },
        { href: '/leader/tasks?category=GSTR3B+Filling', label: 'GSTR3B Filling' },
        { href: '/leader/tasks?category=GST+Composition+Filling', label: 'GST Composition Filling' },
        { href: '/leader/tasks?category=GST+Cancel', label: 'GST Cancel' },
        { href: '/leader/tasks?category=Form+10', label: 'Form 10' },
        { href: '/leader/tasks?category=GSTR+9', label: 'GSTR 9' },
        { href: '/leader/tasks?category=GSTR+9C', label: 'GSTR 9C' },
        { href: '/leader/tasks?category=TDS-GST', label: 'TDS-GST' },
        { href: '/leader/tasks?category=GSTR1(QRMP)', label: 'GSTR1 (QRMP)' },
        { href: '/leader/tasks?category=GSTR3B(QRMP)', label: 'GSTR3B (QRMP)' },
        { href: '/leader/tasks?category=GST+Suspend', label: 'GST Suspend' },
        { href: '/leader/tasks?category=GST+Notice', label: 'GST Notice' },
      ]},
      { href: '/leader/tasks?category=Income+Tax', label: 'Income Tax', icon: Landmark, children: [
        { href: '/leader/tasks?category=ITR1', label: 'ITR1' },
        { href: '/leader/tasks?category=ITR2', label: 'ITR2' },
        { href: '/leader/tasks?category=ITR3', label: 'ITR3' },
        { href: '/leader/tasks?category=ITR4', label: 'ITR4' },
        { href: '/leader/tasks?category=ITR5', label: 'ITR5' },
        { href: '/leader/tasks?category=ITR6', label: 'ITR6' },
        { href: '/leader/tasks?category=ITR7', label: 'ITR7' },
        { href: '/leader/tasks?category=TDS+Filling', label: 'TDS Filling' },
        { href: '/leader/tasks?category=IT+Notice', label: 'Notice' },
        { href: '/leader/tasks?category=IT+Other', label: 'Other' },
      ]},
      { href: '/leader/tasks?category=Balance+Sheet', label: 'Balance Sheet', icon: BarChart3, children: [
        { href: '/leader/tasks?category=1+Year+Balance', label: '1 Year Balance' },
        { href: '/leader/tasks?category=2+Year+Balance', label: '2 Year Balance' },
        { href: '/leader/tasks?category=3+Year+Balance', label: '3 Year Balance' },
        { href: '/leader/tasks?category=4+Year+Balance', label: '4 Year Balance' },
        { href: '/leader/tasks?category=5+Year+Balance', label: '5 Year Balance' },
        { href: '/leader/tasks?category=6+Year+Balance', label: '6 Year Balance' },
        { href: '/leader/tasks?category=7+Year+Balance', label: '7 Year Balance' },
        { href: '/leader/tasks?category=BS+Other', label: 'Other' },
      ]},
      { href: '/leader/tasks?category=CA+Certificate', label: 'CA Certificate', icon: Award, children: [
        { href: '/leader/tasks?category=NetWorth', label: 'NetWorth' },
        { href: '/leader/tasks?category=UDIN', label: 'UDIN' },
        { href: '/leader/tasks?category=Liquidity+Certificate', label: 'Liquidity Certificate' },
        { href: '/leader/tasks?category=Valuation+Certificate', label: 'Valuation Certificate' },
        { href: '/leader/tasks?category=CA+Other', label: 'Other' },
      ]},
      { href: '/leader/tasks?category=MCA', label: 'MCA', icon: BriefcaseBusiness },
      { href: '/leader/tasks?category=Notice', label: 'Notice', icon: Bell },
      { href: '/leader/tasks?category=Other', label: 'Other', icon: MoreHorizontal },
    ],
  },
  {
    label: 'FINANCE',
    links: [
      { href: '/leader/billing', label: 'Billing', icon: Receipt, permission: 'billing.view' },
      { href: '/leader/net-price-quotes', label: 'Net Price Quote', icon: FileSpreadsheet, permission: 'netPriceQuotes.view' },
    ],
  },
  {
    label: 'HR',
    links: [
      { href: '/leader/attendance', label: 'Attendance', icon: CalendarCheck, permission: 'attendance.view_own' },
      { href: '/leader/leave-requests', label: 'Leave Request', icon: CalendarOff },
      { href: '/leader/wfh-requests', label: 'WFH Request', icon: Home },
      { href: '/leader/holidays', label: 'Holidays', icon: Calendar },
      { href: '/leader/policies', label: 'Policies', icon: BookOpen },
    ],
  },
  {
    label: 'SYSTEM',
    links: [
      { href: '/leader/reports', label: 'Reports', icon: FileText, permission: 'reports.view_own' },
      { href: '/leader/notifications', label: 'Notifications', icon: Bell },
      { href: '/app/settings/notifications', label: 'My Notification Preferences', icon: Settings },
      { href: '/leader/chat', label: 'Chat', icon: MessageCircle },
      { href: '/leader/profile', label: 'Profile', icon: UserCircle },
    ],
  },
]

export const memberSections = [
  { label: 'MAIN MENU', links: [{ href: '/member/dashboard', label: 'Dashboard', icon: LayoutDashboard }] },
  {
    label: 'CRM',
    links: [
      { href: '/member/tasks', label: 'Tasks', icon: ListTodo, permission: 'tasks.view' },
      { href: '/app/clients', label: 'Clients', icon: Building2, permission: 'clients.view' },
      { href: '/app/deals', label: 'Deals', icon: Briefcase, permission: 'deals.view' },
      { href: '/app/leads', label: 'Leads', icon: UserPlus, permission: 'leads.view' },
      { href: '/member/calendar', label: 'Calendar', icon: Calendar },
      { href: '/member/team', label: 'My Team', icon: UsersRound },
    ],
  },
  {
    label: 'ACCOUNTING TASKS',
    links: [
      { href: '/app/whatsapp', label: 'WhatsApp', icon: MessageCircle },
      { href: '/app/gst', label: 'GST', icon: Calculator, children: [
        { href: '/app/gst', label: 'Overview' },
        { href: '/app/gst-taxpayer', label: 'Search Taxpayer' },
        { href: '/app/gst-log', label: 'GST Log' },
        { href: '/app/ai', label: 'AI Assist' },
        { href: '/member/tasks?category=GST+Registration', label: 'GST Registration' },
        { href: '/member/tasks?category=GSTR1+Filling', label: 'GSTR1 Filling' },
        { href: '/member/tasks?category=GSTR3B+Filling', label: 'GSTR3B Filling' },
        { href: '/member/tasks?category=GST+Composition+Filling', label: 'GST Composition Filling' },
        { href: '/member/tasks?category=GST+Suspend', label: 'GST Suspend' },
        { href: '/member/tasks?category=GST+Cancel', label: 'GST Cancel' },
        { href: '/member/tasks?category=Form+10', label: 'Form 10' },
        { href: '/member/tasks?category=GSTR+9', label: 'GSTR 9' },
        { href: '/member/tasks?category=GSTR+9C', label: 'GSTR 9C' },
        { href: '/member/tasks?category=TDS-GST', label: 'TDS-GST' },
        { href: '/member/tasks?category=GSTR1(QRMP)', label: 'GSTR1 (QRMP)' },
        { href: '/member/tasks?category=GSTR3B(QRMP)', label: 'GSTR3B (QRMP)' },
        { href: '/member/tasks?category=GST+Notice', label: 'GST Notice' },
      ]},
      { href: '/member/tasks?category=Income+Tax', label: 'Income Tax', icon: Landmark, children: [
        { href: '/member/tasks?category=ITR1', label: 'ITR1' },
        { href: '/member/tasks?category=ITR2', label: 'ITR2' },
        { href: '/member/tasks?category=ITR3', label: 'ITR3' },
        { href: '/member/tasks?category=ITR4', label: 'ITR4' },
        { href: '/member/tasks?category=ITR5', label: 'ITR5' },
        { href: '/member/tasks?category=ITR6', label: 'ITR6' },
        { href: '/member/tasks?category=ITR7', label: 'ITR7' },
        { href: '/member/tasks?category=TDS+Filling', label: 'TDS Filling' },
        { href: '/member/tasks?category=IT+Notice', label: 'Notice' },
        { href: '/member/tasks?category=IT+Other', label: 'Other' },
      ]},
      { href: '/member/tasks?category=Balance+Sheet', label: 'Balance Sheet', icon: BarChart3, children: [
        { href: '/member/tasks?category=1+Year+Balance', label: '1 Year Balance' },
        { href: '/member/tasks?category=2+Year+Balance', label: '2 Year Balance' },
        { href: '/member/tasks?category=3+Year+Balance', label: '3 Year Balance' },
        { href: '/member/tasks?category=4+Year+Balance', label: '4 Year Balance' },
        { href: '/member/tasks?category=5+Year+Balance', label: '5 Year Balance' },
        { href: '/member/tasks?category=6+Year+Balance', label: '6 Year Balance' },
        { href: '/member/tasks?category=7+Year+Balance', label: '7 Year Balance' },
        { href: '/member/tasks?category=BS+Other', label: 'Other' },
      ]},
      { href: '/member/tasks?category=CA+Certificate', label: 'CA Certificate', icon: Award, children: [
        { href: '/member/tasks?category=NetWorth', label: 'NetWorth' },
        { href: '/member/tasks?category=UDIN', label: 'UDIN' },
        { href: '/member/tasks?category=Liquidity+Certificate', label: 'Liquidity Certificate' },
        { href: '/member/tasks?category=Valuation+Certificate', label: 'Valuation Certificate' },
        { href: '/member/tasks?category=CA+Other', label: 'Other' },
      ]},
      { href: '/member/tasks?category=MCA', label: 'MCA', icon: BriefcaseBusiness },
      { href: '/member/tasks?category=Notice', label: 'Notice', icon: Bell },
      { href: '/member/tasks?category=Other', label: 'Other', icon: MoreHorizontal },
    ],
  },
  {
    label: 'FINANCE',
    links: [
      { href: '/member/billing', label: 'Billing', icon: Receipt, permission: 'billing.view' },
      { href: '/member/net-price-quotes', label: 'Net Price Quote', icon: FileSpreadsheet, permission: 'netPriceQuotes.view' },
    ],
  },
  {
    label: 'HR',
    links: [
      { href: '/member/attendance', label: 'Attendance', icon: CalendarCheck, permission: 'attendance.view_own' },
      { href: '/member/leave-requests', label: 'Leave Request', icon: CalendarOff },
      { href: '/member/wfh-requests', label: 'WFH Request', icon: Home },
      { href: '/member/holidays', label: 'Holidays', icon: Calendar },
      { href: '/member/policies', label: 'Policies', icon: BookOpen },
    ],
  },
  {
    label: 'SYSTEM',
    links: [
      { href: '/member/reports', label: 'Reports', icon: FileText, permission: 'reports.view_own' },
      { href: '/member/notifications', label: 'Notifications', icon: Bell },
      { href: '/app/settings/notifications', label: 'My Notification Preferences', icon: Settings },
      { href: '/member/chat', label: 'Chat', icon: MessageCircle },
      { href: '/member/profile', label: 'Profile', icon: UserCircle },
    ],
  },
]

const sectionsByRole = {
  admin: adminSections,
  // sub-admin shares the admin sidebar — same routes, same access via the
  // /admin URL prefix per src/proxy.js. Without this entry, the sidebar
  // was empty when a sub-admin landed on /app/* (where the layout passes
  // their actual role through), making sections look like they disappeared
  // when they crossed back to /admin/*.
  'sub-admin': adminSections,
  bdm: bdmSections,
  team_leader: leaderSections,
  team_member: memberSections,
}

// ── Icon box component (28x28 with background) ──

function IconBox({ icon: Icon, active }) {
  return (
    <span
      className="flex items-center justify-center flex-shrink-0"
      style={{
        width: 28,
        height: 28,
        borderRadius: 5,
        background: active ? 'var(--primary)' : 'var(--background)',
        color: active ? '#fff' : 'var(--gray-500)',
        transition: 'all 0.2s ease',
      }}
    >
      <Icon size={16} />
    </span>
  )
}

// ── Sub-section link (3rd level — expandable child with its own children) ──

// Read an array from localStorage once at state init. Used by Sidebar's
// favorites/recents (5.2/5.3). Guards against SSR where window is undefined.
function loadStored(key) {
  if (typeof window === 'undefined') return []
  try {
    const v = JSON.parse(window.localStorage.getItem(key) || '[]')
    return Array.isArray(v) ? v : []
  } catch { return [] }
}

// Filter the section tree by a search query. Keeps a link if its label
// matches; for parent links, also keeps if any child matches (and prunes to
// just matching children). Sections with no surviving links are dropped.
// Operates on the already permission+privacy-filtered tree, so hidden items
// can never appear in search results.
function filterSectionsByQuery(sections, query) {
  const q = String(query || '').trim().toLowerCase()
  if (!q) return sections
  const linkMatches = (l) => (l.label || '').toLowerCase().includes(q)
  const out = []
  for (const section of sections) {
    const links = []
    for (const link of section.links) {
      const selfMatch = linkMatches(link)
      const kids = link.children ? link.children.filter(c => linkMatches(c) || (c.children || []).some(linkMatches)) : null
      if (selfMatch) {
        links.push(link)
      } else if (kids && kids.length) {
        links.push({ ...link, children: kids })
      }
    }
    if (links.length) out.push({ ...section, links })
  }
  return out
}

// Walk the section tree to find the link (leaf or child) whose href matches
// the current URL — used to record recents with a label/icon.
function findLinkInSections(sections, url) {
  for (const section of sections) {
    for (const link of section.links) {
      if (link.href === url) return { href: link.href, label: link.label }
      if (link.children) {
        for (const child of link.children) {
          if (child.href === url) return { href: child.href, label: child.label }
          if (child.children) {
            for (const sc of child.children) {
              if (sc.href === url) return { href: sc.href, label: sc.label }
            }
          }
        }
      }
    }
  }
  return null
}

// Active-state matcher. When the link href carries a query string (e.g.
// `/admin/tasks?category=GSTR1+Filling`), require an EXACT path+query match —
// otherwise every `?category` child under /admin/tasks would highlight at once
// (a real bug the audit flagged). Plain hrefs keep prefix matching.
function isActive(href, pathname, currentSearch = '') {
  const qIdx = href.indexOf('?')
  if (qIdx !== -1) {
    return pathname === href.slice(0, qIdx) && currentSearch === href.slice(qIdx + 1)
  }
  return pathname === href || pathname.startsWith(href + '/')
}

function SubSectionLink({ child, pathname, currentSearch, cActive, subChildActive }) {
  const [subExpanded, setSubExpanded] = useState(subChildActive)

  return (
    <div>
      <button
        onClick={() => setSubExpanded(v => !v)}
        className="flex items-center gap-2.5 w-full transition-all"
        style={{
          padding: '7px 10px',
          marginBottom: 1,
          borderRadius: 5,
          fontSize: 13,
          fontWeight: 500,
          color: (cActive || subChildActive) ? 'var(--primary)' : 'var(--sidebar-text-dim, var(--menu-text))',
        }}
        onMouseEnter={e => { if (!cActive && !subChildActive) e.currentTarget.style.color = 'var(--primary)' }}
        onMouseLeave={e => { if (!cActive && !subChildActive) e.currentTarget.style.color = 'var(--sidebar-text-dim, var(--menu-text))' }}
      >
        {child.icon ? (
          <child.icon
            size={15}
            className="shrink-0"
            style={{ color: (cActive || subChildActive) ? 'var(--primary)' : 'var(--sidebar-text-dim, var(--gray-400))' }}
          />
        ) : (
          <span
            className="shrink-0 rounded-full"
            style={{
              width: 6, height: 6,
              background: (cActive || subChildActive) ? 'var(--primary)' : 'var(--sidebar-text-dim, var(--gray-400))',
            }}
          />
        )}
        <span className="flex-1 text-left">{child.label}</span>
        <ChevronDown
          size={12}
          style={{
            color: 'var(--sidebar-text-dim, var(--gray-400))',
            transition: 'transform 0.2s',
            transform: subExpanded ? 'rotate(180deg)' : 'rotate(0deg)',
          }}
        />
      </button>
      {subExpanded && (
        <div className="relative" style={{ marginLeft: 12, paddingLeft: 14, borderLeft: '1px solid var(--border-color)' }}>
          {child.children.map(sc => {
            const scActive = isActive(sc.href, pathname, currentSearch)
            return (
              <Link
                key={sc.href}
                href={sc.href}
                className="flex items-center gap-2.5 transition-all"
                style={{
                  padding: '6px 10px',
                  marginBottom: 1,
                  borderRadius: 5,
                  fontSize: 12.5,
                  fontWeight: 500,
                  color: scActive ? 'var(--primary)' : 'var(--sidebar-text-dim, var(--menu-text))',
                }}
                onMouseEnter={e => { if (!scActive) e.currentTarget.style.color = 'var(--primary)' }}
                onMouseLeave={e => { if (!scActive) e.currentTarget.style.color = 'var(--sidebar-text-dim, var(--menu-text))' }}
              >
                {sc.icon ? (
                  <sc.icon
                    size={15}
                    className="shrink-0"
                    style={{ color: scActive ? 'var(--primary)' : 'var(--sidebar-text-dim, var(--gray-400))' }}
                  />
                ) : (
                  <span
                    className="shrink-0 rounded-full"
                    style={{
                      width: 5, height: 5,
                      background: scActive ? 'var(--primary)' : 'var(--sidebar-text-dim, var(--gray-400))',
                    }}
                  />
                )}
                {sc.label}
              </Link>
            )
          })}
        </div>
      )}
    </div>
  )
}

// ── Sidebar Link (supports children for expandable sub-menus) ──

function SidebarLink({ link, pathname, currentSearch, badgeCount = 0 }) {
  const active = isActive(link.href, pathname, currentSearch)
  const hasChildren = link.children && link.children.length > 0
  const childActive = hasChildren && link.children.some(c => isActive(c.href, pathname, currentSearch))
  const [expanded, setExpanded] = useState(childActive)

  const linkStyle = {
    padding: '10px 15px',
    marginBottom: 2,
    borderRadius: 6,
    fontSize: 15,
    fontWeight: 500,
    color: (active || childActive) ? 'var(--primary)' : 'var(--sidebar-text, var(--gray-900))',
    background: (active && !hasChildren) ? 'var(--menu-active-bg)' : undefined,
  }

  if (hasChildren) {
    return (
      <div>
        {/* Parent link — toggles expand */}
        <button
          onClick={() => setExpanded(v => !v)}
          className="flex items-center gap-3 w-full transition-all"
          style={linkStyle}
          onMouseEnter={e => {
            if (!active && !childActive) {
              e.currentTarget.style.background = 'var(--menu-active-bg)'
              e.currentTarget.style.color = 'var(--primary)'
              const box = e.currentTarget.querySelector('[data-icon-box]')
              if (box) { box.style.background = 'var(--primary)'; box.style.color = '#fff' }
            }
          }}
          onMouseLeave={e => {
            if (!active && !childActive) {
              e.currentTarget.style.background = ''
              e.currentTarget.style.color = 'var(--sidebar-text, var(--gray-900))'
              const box = e.currentTarget.querySelector('[data-icon-box]')
              if (box) { box.style.background = 'var(--background)'; box.style.color = 'var(--gray-500)' }
            }
          }}
        >
          <span
            data-icon-box=""
            className="flex items-center justify-center flex-shrink-0"
            style={{
              width: 28, height: 28, borderRadius: 5,
              background: (active || childActive) ? 'var(--primary)' : 'var(--background)',
              color: (active || childActive) ? '#fff' : 'var(--gray-500)',
              transition: 'all 0.2s ease',
            }}
          >
            <link.icon size={16} />
          </span>
          <span className="flex-1 text-left">{link.label}</span>
          <ChevronDown
            size={14}
            style={{
              color: 'var(--sidebar-text-dim, var(--gray-400))',
              transition: 'transform 0.2s',
              transform: expanded ? 'rotate(180deg)' : 'rotate(0deg)',
            }}
          />
        </button>

        {/* Children — bullet/icon list with vertical line */}
        {expanded && (
          <div className="relative" style={{ marginLeft: 29, paddingLeft: 18, borderLeft: '1px solid var(--border-color)' }}>
            {link.children.map(child => {
              const cActive = isActive(child.href, pathname, currentSearch)
              const hasSubChildren = child.children && child.children.length > 0
              const subChildActive = hasSubChildren && child.children.some(sc => isActive(sc.href, pathname, currentSearch))

              if (hasSubChildren) {
                return <SubSectionLink key={child.label} child={child} pathname={pathname} currentSearch={currentSearch} cActive={cActive} subChildActive={subChildActive} />
              }

              return (
                <Link
                  key={child.href}
                  href={child.href}
                  className="flex items-center gap-2.5 transition-all"
                  style={{
                    padding: '7px 10px',
                    marginBottom: 1,
                    borderRadius: 5,
                    fontSize: 13,
                    fontWeight: 500,
                    color: cActive ? 'var(--primary)' : 'var(--sidebar-text-dim, var(--menu-text))',
                  }}
                  onMouseEnter={e => { if (!cActive) e.currentTarget.style.color = 'var(--primary)' }}
                  onMouseLeave={e => { if (!cActive) e.currentTarget.style.color = 'var(--sidebar-text-dim, var(--menu-text))' }}
                >
                  {child.icon ? (
                    <child.icon
                      size={15}
                      className="shrink-0"
                      style={{ color: cActive ? 'var(--primary)' : 'var(--sidebar-text-dim, var(--gray-400))' }}
                    />
                  ) : (
                    <span
                      className="shrink-0 rounded-full"
                      style={{
                        width: 6, height: 6,
                        background: cActive ? 'var(--primary)' : 'var(--sidebar-text-dim, var(--gray-400))',
                      }}
                    />
                  )}
                  {child.label}
                </Link>
              )
            })}
          </div>
        )}
      </div>
    )
  }

  // Regular link (no children)
  return (
    <Link
      href={link.href}
      className="flex items-center gap-3 transition-all"
      style={linkStyle}
      onMouseEnter={e => {
        if (!active) {
          e.currentTarget.style.background = 'var(--menu-active-bg)'
          e.currentTarget.style.color = 'var(--primary)'
          const box = e.currentTarget.querySelector('[data-icon-box]')
          if (box) { box.style.background = 'var(--primary)'; box.style.color = '#fff' }
        }
      }}
      onMouseLeave={e => {
        if (!active) {
          e.currentTarget.style.background = ''
          e.currentTarget.style.color = 'var(--sidebar-text, var(--gray-900))'
          const box = e.currentTarget.querySelector('[data-icon-box]')
          if (box) { box.style.background = 'var(--background)'; box.style.color = 'var(--gray-500)' }
        }
      }}
    >
      <span
        data-icon-box=""
        className="flex items-center justify-center flex-shrink-0"
        style={{
          width: 28, height: 28, borderRadius: 5,
          background: active ? 'var(--primary)' : 'var(--background)',
          color: active ? '#fff' : 'var(--gray-500)',
          transition: 'all 0.2s ease',
        }}
      >
        <link.icon size={16} />
      </span>
      <span className="flex-1">{link.label}</span>
      {badgeCount > 0 && (
        <span
          className="inline-flex items-center justify-center rounded-full text-[10px] font-bold text-white"
          style={{ background: 'var(--primary)', minWidth: 20, height: 20, padding: '0 5px' }}
        >
          {badgeCount > 99 ? '99+' : badgeCount}
        </span>
      )}
    </Link>
  )
}

// ── Sidebar Section ──

function getBadgeCount(href, counts) {
  if (!counts || !href) return 0
  for (const [key, pattern] of Object.entries(COUNT_KEY_MAP)) {
    if (pattern.test(href) && counts[key] > 0) return counts[key]
  }
  return 0
}

function SidebarSection({ section, isCollapsed, pathname, currentSearch, badgeCounts, forceOpen = false }) {
  // Persist open/closed state across navigations so a user collapsing CRM
  // or FINANCE doesn't have it pop back open every time they switch
  // between /app/* and /admin/* (which sit in different route groups and
  // remount the entire shell). Keyed by section label so the four role
  // sidebars share state for shared section names.
  const storageKey = `bizotic-sidebar-section-${section.label}`
  const [open, setOpen] = useState(true)
  useEffect(() => {
    try {
      const saved = localStorage.getItem(storageKey)
      if (saved === 'false') setOpen(false)
      else if (saved === 'true') setOpen(true)
    } catch { /* ignore */ }
  }, [storageKey])
  function toggle() {
    setOpen(v => {
      const next = !v
      try { localStorage.setItem(storageKey, String(next)) } catch { /* ignore */ }
      return next
    })
  }

  // Collapsed mode — icon only
  if (isCollapsed) {
    return (
      <div style={{ marginBottom: 6 }}>
        {section.links.map(link => {
          const active = pathname === link.href || pathname.startsWith(link.href + '/')
          return (
            <Link
              key={link.href}
              href={link.href}
              title={link.label}
              className="flex items-center justify-center transition-all"
              style={{
                padding: '8px 0',
                borderRadius: 6,
                background: active ? 'var(--menu-active-bg)' : undefined,
              }}
              onMouseEnter={e => { if (!active) e.currentTarget.style.background = 'var(--menu-active-bg)' }}
              onMouseLeave={e => { if (!active) e.currentTarget.style.background = '' }}
            >
              <IconBox icon={link.icon} active={active} />
            </Link>
          )
        })}
      </div>
    )
  }

  return (
    <div style={{ marginBottom: 4 }}>
      {/* Section heading — matching reference: 13px, 500 weight, uppercase, gray */}
      <div
        className="flex items-center justify-between cursor-pointer select-none"
        onClick={toggle}
        style={{ padding: '8px 15px 12px', margin: '8px 0 0' }}
      >
        <span
          style={{
            fontSize: 13,
            fontWeight: 500,
            textTransform: 'uppercase',
            color: 'var(--sidebar-text-dim, var(--menu-text))',
            letterSpacing: '0.02em',
          }}
        >
          {section.label}
        </span>
        <span
          aria-hidden="true"
          className="flex items-center justify-center"
          style={{
            width: 16,
            height: 16,
            borderRadius: 3,
            color: 'var(--sidebar-text-dim, var(--menu-text))',
            transition: 'all 0.15s ease',
          }}
        >
          {open ? <Minus size={13} /> : <Plus size={16} />}
        </span>
      </div>

      {/* Links — auto-expand when searching so matches are visible. */}
      {(open || forceOpen) && (
        <div>
          {section.links.map(link => (
            <SidebarLink key={link.href} link={link} pathname={pathname} currentSearch={currentSearch} badgeCount={getBadgeCount(link.href, badgeCounts)} />
          ))}
        </div>
      )}
    </div>
  )
}

// ── Main Sidebar ──

// Map sidebar hrefs to count keys from /api/sidebar-counts
const COUNT_KEY_MAP = {
  tasks: /\/tasks$/,
  leaveRequests: /\/leave-requests$/,
  wfhRequests: /\/wfh-requests$/,
  profileRequests: /\/profile-requests$/,
}

// Default export is a Suspense wrapper — `useSearchParams()` inside SidebarMain
// would otherwise CSR-bail the dynamic-rendered shell pages at build time.
// The fallback is a shaped skeleton so cross-group navigation (e.g.
// /app/clients → /admin/tasks, where the DashboardShell remounts under a new
// layout) shows the sidebar silhouette instead of going blank.
export default function Sidebar(props) {
  return (
    <Suspense fallback={<SidebarSkeleton />}>
      <SidebarMain {...props} />
    </Suspense>
  )
}

function SidebarSkeleton() {
  // Honor the collapsed preference so the rail width stays constant — the
  // page content doesn't reflow when the real sidebar resolves.
  const { collapsed } = useSidebar()
  return (
    <aside
      data-sidebar
      aria-hidden="true"
      className="fixed left-0 top-0 z-50 hidden md:flex h-screen flex-col"
      style={{
        width: collapsed ? 'var(--sidebar-collapsed)' : 'var(--sidebar-width)',
        background: 'var(--sidebar-bg)',
        borderRight: '1px solid var(--sidebar-border)',
      }}
    >
      <div
        className="flex-shrink-0"
        style={{ minHeight: 'var(--topbar-height)', borderBottom: '1px solid var(--sidebar-border)' }}
      />
      <div className="flex-1 overflow-hidden" style={{ padding: '12px' }}>
        {collapsed
          ? Array.from({ length: 8 }).map((_, j) => (
              <div key={j} className="sb-skel mx-auto" style={{ width: 28, height: 28, borderRadius: 6, marginBottom: 12 }} />
            ))
          : [4, 5, 3].map((rows, i) => (
              <div key={i} style={{ marginBottom: 20 }}>
                <div className="sb-skel" style={{ width: '40%', height: 10, borderRadius: 3, marginBottom: 10 }} />
                {Array.from({ length: rows }).map((_, j) => (
                  <div key={j} className="sb-skel" style={{ width: `${60 + (j * 13) % 30}%`, height: 12, borderRadius: 4, marginBottom: 8 }} />
                ))}
              </div>
            ))}
      </div>
      <style>{`
        .sb-skel {
          background: linear-gradient(
            90deg,
            color-mix(in srgb, var(--sidebar-border) 50%, transparent) 0%,
            color-mix(in srgb, var(--sidebar-border) 100%, transparent) 50%,
            color-mix(in srgb, var(--sidebar-border) 50%, transparent) 100%
          );
          background-size: 200% 100%;
          animation: sb-skel-shimmer 1.4s ease-in-out infinite;
        }
        @keyframes sb-skel-shimmer {
          0% { background-position: 200% 0; }
          100% { background-position: -200% 0; }
        }
      `}</style>
    </aside>
  )
}

function SidebarMain({ role }) {
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const currentSearch = searchParams ? searchParams.toString() : ''
  const can = useHasPermission()
  const baseSections = sectionsByRole[role] || []
  const [hiddenKeys, setHiddenKeys] = useState([])
  // Pull the admin-controlled hidden-section list once on mount, then again
  // whenever someone fires "privacy-settings-updated" (after the admin saves
  // the privacy page) so the menu reacts without a full reload.
  useEffect(() => {
    let cancelled = false
    function load() {
      fetch('/api/privacy-settings')
        .then(r => r.ok ? r.json() : { hiddenKeys: [] })
        .then(d => { if (!cancelled) setHiddenKeys(d.hiddenKeys || []) })
        .catch(() => {})
    }
    load()
    const onUpdate = () => load()
    window.addEventListener('privacy-settings-updated', onUpdate)
    return () => { cancelled = true; window.removeEventListener('privacy-settings-updated', onUpdate) }
  }, [])
  // Re-derive whenever the user's permission set changes (UserContext refreshes
  // on the `permissions-updated` event after admin saves the role page) or
  // when the privacy hidden-key set changes.
  const sections = useMemo(
    () => filterSectionsByPrivacy(filterSectionsByPermission(baseSections, can), hiddenKeys),
    [baseSections, can, hiddenKeys],
  )

  // Nav search (5.1) — filter the section tree by label. Operates on the
  // already permission+privacy-filtered list so hidden items can never leak.
  const [navQuery, setNavQuery] = useState('')
  const filteredSections = useMemo(() => filterSectionsByQuery(sections, navQuery), [sections, navQuery])

  // Favorites (5.2) and Recents (5.3) — load from localStorage during state
  // init (lazy initializer is the recommended way to read a synchronous source
  // once on mount; an effect-then-setState would trip the set-state-in-effect
  // rule). `typeof window` guards against the SSR pass for client components.
  const [favorites, setFavorites] = useState(() => loadStored('bizotic-sidebar-favorites'))
  const [recents, setRecents] = useState(() => loadStored('bizotic-sidebar-recents'))

  const [mobileOpen, setMobileOpen] = useState(false)
  const [isHovering, setIsHovering] = useState(false)
  const [badgeCounts, setBadgeCounts] = useState({})
  const { collapsed, toggleCollapsed } = useSidebar()
  // localStorage-derived UI (favorites/recents and the pin-current-page button)
  // must be hidden until after hydration, otherwise the first client render
  // includes nodes the server didn't and React discards and regenerates the
  // whole sidebar tree — visible as a brief "sections disappear" flash on
  // cross-group navigation.
  const [mounted, setMounted] = useState(false)
  useEffect(() => { setMounted(true) }, [])

  useEffect(() => { setMobileOpen(false) }, [pathname])

  // Track recents: when the user navigates, find the matching nav link in the
  // (already permission+privacy filtered) tree and push it onto the recents
  // list. Hidden items can never appear because they aren't in the tree.
  const fullUrl = currentSearch ? `${pathname}?${currentSearch}` : pathname
  const currentLink = useMemo(() => findLinkInSections(sections, fullUrl), [sections, fullUrl])
  useEffect(() => {
    if (!currentLink) return
    setRecents((prev) => {
      const next = [currentLink, ...prev.filter((r) => r.href !== currentLink.href)].slice(0, 5)
      try { localStorage.setItem('bizotic-sidebar-recents', JSON.stringify(next)) } catch { /* ignore */ }
      return next
    })
  }, [currentLink])

  // Drop favorites whose link is no longer visible (permission lost, item hidden) — 5.5.
  const visibleFavorites = useMemo(
    () => favorites.filter((f) => findLinkInSections(sections, f.href)),
    [favorites, sections],
  )
  const currentIsFavorite = currentLink && favorites.some((f) => f.href === currentLink.href)
  function toggleFavorite() {
    if (!currentLink) return
    setFavorites((prev) => {
      const exists = prev.some((f) => f.href === currentLink.href)
      const next = exists ? prev.filter((f) => f.href !== currentLink.href) : [...prev, currentLink].slice(0, 10)
      try { localStorage.setItem('bizotic-sidebar-favorites', JSON.stringify(next)) } catch { /* ignore */ }
      return next
    })
  }

  // Fetch sidebar badge counts once on mount
  useEffect(() => {
    fetch('/api/sidebar-counts')
      .then(r => r.ok ? r.json() : null)
      .then(d => { if (d?.counts) setBadgeCounts(d.counts) })
      .catch(() => {})
  }, [])

  async function handleLogout() {
    await fetch('/api/attendance/check-out', { method: 'POST' }).catch(() => {})
    await fetch('/api/auth/logout', { method: 'POST' })
    window.location.href = '/login?logout=1'
  }

  // Physical collapsed state — whether the sidebar slot in the layout holds a
  // rail or the full panel. `displayedCollapsed` is what we actually render:
  // when the user is hovering the rail we temporarily show it fully expanded
  // over the content without shifting the page (matches the reference "Mini"
  // and "Hover View" layouts).
  const isCollapsed = collapsed && !mobileOpen
  const displayedCollapsed = isCollapsed && !isHovering

  return (
    <>
      {/* Mobile toggle */}
      <button
        onClick={() => setMobileOpen(true)}
        className="fixed left-4 top-3.5 z-40 rounded-md p-1.5 shadow-sm md:hidden"
        style={{ background: 'var(--card-bg)', border: '1px solid var(--card-border)' }}
      >
        <Menu size={20} style={{ color: 'var(--menu-text)' }} />
      </button>

      {/* Overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 bg-black/30 md:hidden" onClick={() => setMobileOpen(false)} />
      )}

      {/* Sidebar */}
      <aside
        data-sidebar
        onMouseEnter={() => { if (isCollapsed) setIsHovering(true) }}
        onMouseLeave={() => { if (isCollapsed) setIsHovering(false) }}
        className={`fixed left-0 top-0 z-50 flex h-screen flex-col transition-[width] duration-200 md:translate-x-0 ${mobileOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}`}
        style={{
          width: displayedCollapsed ? 'var(--sidebar-collapsed)' : 'var(--sidebar-width)',
          background: 'var(--sidebar-bg)',
          borderRight: '1px solid var(--sidebar-border)',
          boxShadow: isHovering && isCollapsed ? '0 10px 30px rgba(0,0,0,0.08)' : undefined,
        }}
      >
        {/* Logo + Collapse toggle */}
        <div
          className="flex items-center justify-between flex-shrink-0"
          style={{
            minHeight: 'var(--topbar-height)',
            padding: displayedCollapsed ? '0 10px' : '0 15px',
            borderBottom: '1px solid var(--sidebar-border)',
          }}
        >
          {!displayedCollapsed && (
            <img
              src="/logo.png"
              alt="Bizotic"
              className="h-10 w-auto drop-shadow-[0_2px_4px_rgba(0,0,0,0.15)] dark:invert dark:hue-rotate-180"
            />
          )}
          {displayedCollapsed && (
            <img
              src="/apple-touch-icon.png"
              alt="Bizotic"
              className="size-7 object-contain drop-shadow-[0_2px_4px_rgba(0,0,0,0.15)]"
            />
          )}

          {/* Inline collapse toggle — ghost button, no border, sits in the header */}
          <button
            onClick={mobileOpen ? () => setMobileOpen(false) : toggleCollapsed}
            className="hidden md:inline-flex items-center justify-center rounded-md transition-colors"
            style={{
              width: 28,
              height: 28,
              color: 'var(--gray-500)',
              background: 'transparent',
            }}
            onMouseEnter={e => { e.currentTarget.style.background = 'var(--primary-light)'; e.currentTarget.style.color = 'var(--primary)' }}
            onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = 'var(--gray-500)' }}
            title={collapsed ? 'Expand' : 'Collapse'}
          >
            {collapsed ? <ArrowRightToLine size={16} /> : <ArrowLeftToLine size={16} />}
          </button>

          {/* Mobile close */}
          <button
            onClick={() => setMobileOpen(false)}
            className="rounded p-1 md:hidden"
            style={{ color: 'var(--menu-text)' }}
          >
            <X size={18} />
          </button>
        </div>

        {/* Search box + pin-current-page — hidden when the sidebar rail is collapsed. */}
        {!displayedCollapsed && (
          <div className="shrink-0 flex items-center gap-1.5 px-2 pt-1 pb-2">
            <div className="relative flex-1">
              <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2" style={{ color: 'var(--gray-500)' }} />
              <input
                value={navQuery}
                onChange={(e) => setNavQuery(e.target.value)}
                placeholder="Search menu…"
                className="w-full rounded-md py-1.5 pl-7 pr-7 text-sm outline-none"
                style={{ background: 'var(--background)', color: 'var(--foreground)', border: '1px solid var(--sidebar-border)' }}
                aria-label="Search navigation"
              />
              {navQuery && (
                <button
                  onClick={() => setNavQuery('')}
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded p-0.5"
                  style={{ color: 'var(--gray-500)' }}
                  aria-label="Clear search"
                >
                  <X size={13} />
                </button>
              )}
            </div>
            {mounted && currentLink && (
              <button
                onClick={toggleFavorite}
                className="rounded-md p-1.5"
                style={{ color: currentIsFavorite ? 'var(--primary)' : 'var(--gray-500)', border: '1px solid var(--sidebar-border)' }}
                title={currentIsFavorite ? 'Unpin this page' : 'Pin this page to Favorites'}
                aria-label={currentIsFavorite ? 'Unpin this page' : 'Pin this page'}
              >
                <Star size={14} fill={currentIsFavorite ? 'currentColor' : 'none'} />
              </button>
            )}
          </div>
        )}

        {/* Nav */}
        <nav className="flex-1 min-h-0 overflow-y-auto" style={{ padding: displayedCollapsed ? '8px 6px' : '0 8px 8px' }}>
          {/* Favorites — pinned pages. Filtered to only currently-visible items (5.5). */}
          {mounted && !displayedCollapsed && !navQuery && visibleFavorites.length > 0 && (
            <div className="mb-3">
              <div className="flex items-center gap-1.5 px-2.5 pt-2 pb-1 text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--gray-500)' }}>
                <Star size={11} /> Favorites
              </div>
              {visibleFavorites.map((f) => {
                const fActive = isActive(f.href, pathname, currentSearch)
                return (
                  <Link
                    key={f.href}
                    href={f.href}
                    className="flex items-center gap-2 truncate transition-colors"
                    style={{
                      padding: '6px 10px',
                      marginBottom: 1,
                      borderRadius: 5,
                      fontSize: 13,
                      color: fActive ? 'var(--primary)' : 'var(--menu-text)',
                    }}
                  >
                    <Star size={11} className="shrink-0" style={{ color: fActive ? 'var(--primary)' : 'var(--gray-400)' }} fill="currentColor" />
                    <span className="truncate">{f.label}</span>
                  </Link>
                )
              })}
            </div>
          )}

          {/* Recents — only when not searching and there are recents. */}
          {mounted && !displayedCollapsed && !navQuery && recents.length > 0 && (
            <div className="mb-3">
              <div className="flex items-center gap-1.5 px-2.5 pt-2 pb-1 text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--gray-500)' }}>
                <History size={11} /> Recent
              </div>
              {recents.map((r) => {
                const rActive = isActive(r.href, pathname, currentSearch)
                return (
                  <Link
                    key={r.href}
                    href={r.href}
                    className="flex items-center gap-2 truncate transition-colors"
                    style={{
                      padding: '6px 10px',
                      marginBottom: 1,
                      borderRadius: 5,
                      fontSize: 13,
                      color: rActive ? 'var(--primary)' : 'var(--menu-text)',
                    }}
                  >
                    <span className="shrink-0 rounded-full" style={{ width: 5, height: 5, background: rActive ? 'var(--primary)' : 'var(--gray-400)' }} />
                    <span className="truncate">{r.label}</span>
                  </Link>
                )
              })}
            </div>
          )}

          {filteredSections.length === 0 ? (
            <p className="px-3 py-4 text-xs" style={{ color: 'var(--gray-500)' }}>
              No matching menu items.
            </p>
          ) : (
            filteredSections.map((section, idx) => (
              <SidebarSection
                key={section.label + idx}
                section={section}
                isCollapsed={displayedCollapsed}
                pathname={pathname}
                currentSearch={currentSearch}
                badgeCounts={badgeCounts}
                forceOpen={Boolean(navQuery)}
              />
            ))
          )}
        </nav>

        {/* Logout */}
        <div className="flex-shrink-0" style={{ borderTop: '1px solid var(--sidebar-border)' }}>
          <button
            onClick={handleLogout}
            className={`flex w-full items-center gap-3 transition-colors ${displayedCollapsed ? 'justify-center' : ''}`}
            style={{
              padding: displayedCollapsed ? '12px 0' : '12px 15px',
              fontSize: 15,
              fontWeight: 500,
              color: 'var(--menu-text)',
            }}
            onMouseEnter={e => { e.currentTarget.style.color = 'var(--danger)'; e.currentTarget.style.background = 'var(--danger-light)' }}
            onMouseLeave={e => { e.currentTarget.style.color = 'var(--menu-text)'; e.currentTarget.style.background = '' }}
            title="Sign out"
          >
            <span
              className="flex items-center justify-center flex-shrink-0"
              style={{ width: 28, height: 28, borderRadius: 5, background: 'var(--background)', color: 'var(--gray-500)' }}
            >
              <LogOut size={16} />
            </span>
            {!displayedCollapsed && <span>Sign out</span>}
          </button>
          {/* Build version — package.json version + short SHA. Bump
              package.json to roll the visible label; the SHA refreshes
              automatically on every deploy. */}
          {!displayedCollapsed && (
            <div
              className="text-center"
              style={{
                fontSize: 10,
                padding: '4px 15px 8px',
                color: 'var(--gray-400)',
                fontFamily: 'monospace',
                letterSpacing: 0.5,
              }}
              title={`Build ${process.env.NEXT_PUBLIC_BUILD_SHA}`}
            >
              v{process.env.NEXT_PUBLIC_APP_VERSION}
            </div>
          )}
        </div>
      </aside>
    </>
  )
}
