'use client'

import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { Bell, Check, CheckCheck, Trash2, ExternalLink, Filter, Loader2 } from 'lucide-react'

const typeColors = {
  TASK_ASSIGNED: 'bg-blue-500',
  STATUS_CHANGED: 'bg-amber-500',
  FILE_UPLOADED: 'bg-green-500',
  INVOICE_CREATED: 'bg-purple-500',
  ESTIMATE_CREATED: 'bg-purple-500',
  PROFORMA_CREATED: 'bg-purple-500',
  SALE_ORDER_CREATED: 'bg-purple-500',
  DELIVERY_CHALLAN_CREATED: 'bg-purple-500',
  CREDIT_NOTE_CREATED: 'bg-purple-500',
  PAYMENT_IN_CREATED: 'bg-emerald-500',
  PAYMENT_UPDATED: 'bg-emerald-500',
  PAYMENT_RECEIVED: 'bg-emerald-500',
  PROFILE_REQUEST: 'bg-orange-500',
  PROFILE_APPROVED: 'bg-green-500',
  PROFILE_REJECTED: 'bg-red-500',
  ATTENDANCE_CHECKIN: 'bg-teal-500',
  CHAT_MESSAGE: 'bg-emerald-500',
  LATE_WARNING: 'bg-amber-500',
  LATE_DEDUCTION: 'bg-red-600',
  INVOICE_OVERDUE: 'bg-red-500',
  INVOICE_SENT: 'bg-indigo-500',
  CLIENT_CREATED: 'bg-sky-500',
  DEAL_CREATED: 'bg-violet-500',
  DEAL_STAGE_CHANGED: 'bg-violet-500',
  DEAL_WON: 'bg-green-500',
  DEAL_LOST: 'bg-red-500',
  LEAD_CREATED: 'bg-fuchsia-500',
  LEAD_CONVERTED: 'bg-green-500',
  ITEM_CREATED: 'bg-amber-500',
  EXPENSE_CREATED: 'bg-rose-500',
  QUOTE_CREATED: 'bg-cyan-500',
  SUPPORT_TICKET: 'bg-orange-500',
}

const typeIcons = {
  TASK_ASSIGNED: '📋',
  STATUS_CHANGED: '🔄',
  FILE_UPLOADED: '📎',
  INVOICE_CREATED: '🧾',
  ESTIMATE_CREATED: '📄',
  PROFORMA_CREATED: '🧾',
  SALE_ORDER_CREATED: '🛒',
  DELIVERY_CHALLAN_CREATED: '🚚',
  CREDIT_NOTE_CREATED: '↩️',
  PAYMENT_IN_CREATED: '💰',
  PAYMENT_UPDATED: '💰',
  PAYMENT_RECEIVED: '💰',
  PROFILE_REQUEST: '👤',
  PROFILE_APPROVED: '✅',
  PROFILE_REJECTED: '❌',
  ATTENDANCE_CHECKIN: '📍',
  CHAT_MESSAGE: '💬',
  LATE_WARNING: '⚠️',
  LATE_DEDUCTION: '🚨',
  INVOICE_OVERDUE: '📅',
  INVOICE_SENT: '📨',
  CLIENT_CREATED: '🏢',
  DEAL_CREATED: '🤝',
  DEAL_STAGE_CHANGED: '🔀',
  DEAL_WON: '🏆',
  DEAL_LOST: '💔',
  LEAD_CREATED: '✨',
  LEAD_CONVERTED: '🎯',
  ITEM_CREATED: '📦',
  EXPENSE_CREATED: '💸',
  QUOTE_CREATED: '📝',
  SUPPORT_TICKET: '🎫',
}

const typeLabels = {
  TASK_ASSIGNED: 'Task Assigned',
  STATUS_CHANGED: 'Status Changed',
  FILE_UPLOADED: 'File Uploaded',
  INVOICE_CREATED: 'Invoice Created',
  ESTIMATE_CREATED: 'Estimate',
  PROFORMA_CREATED: 'Proforma',
  SALE_ORDER_CREATED: 'Sale Order',
  DELIVERY_CHALLAN_CREATED: 'Delivery Challan',
  CREDIT_NOTE_CREATED: 'Credit Note',
  PAYMENT_IN_CREATED: 'Payment In',
  PAYMENT_UPDATED: 'Payment Updated',
  PAYMENT_RECEIVED: 'Payment Received',
  PROFILE_REQUEST: 'Profile Request',
  PROFILE_APPROVED: 'Profile Approved',
  PROFILE_REJECTED: 'Profile Rejected',
  ATTENDANCE_CHECKIN: 'Attendance',
  CHAT_MESSAGE: 'Chat Message',
  LATE_WARNING: 'Late Warning',
  LATE_DEDUCTION: 'Late Deduction',
  INVOICE_OVERDUE: 'Invoice Overdue',
  INVOICE_SENT: 'Invoice Sent',
  CLIENT_CREATED: 'Client Created',
  DEAL_CREATED: 'Deal Created',
  DEAL_STAGE_CHANGED: 'Deal Stage Changed',
  DEAL_WON: 'Deal Won',
  DEAL_LOST: 'Deal Lost',
  LEAD_CREATED: 'Lead Created',
  LEAD_CONVERTED: 'Lead Converted',
  ITEM_CREATED: 'Item Created',
  EXPENSE_CREATED: 'Expense Submitted',
  QUOTE_CREATED: 'Quote Created',
  SUPPORT_TICKET: 'Support Ticket',
}

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('all') // 'all' | 'unread' | type string
  const [actionLoading, setActionLoading] = useState(false)
  const router = useRouter()
  const limit = 20

  const fetchNotifications = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({ page: page.toString(), limit: limit.toString() })
      if (filter === 'unread') params.set('unread', 'true')
      const res = await fetch(`/api/notifications?${params}`)
      if (res.ok) {
        const data = await res.json()
        let filtered = data.notifications
        if (filter !== 'all' && filter !== 'unread') {
          filtered = filtered.filter(n => n.type === filter)
        }
        setNotifications(filtered)
        setUnreadCount(data.unreadCount)
        setTotal(data.total)
        setTotalPages(data.totalPages)
      }
    } catch {
      // silently fail
    } finally {
      setLoading(false)
    }
  }, [page, filter])

  useEffect(() => {
    fetchNotifications()
  }, [fetchNotifications])

  async function markAsRead(id) {
    await fetch(`/api/notifications/${id}`, { method: 'PUT' })
    setNotifications(prev =>
      prev.map(n => (n.id === id ? { ...n, isRead: true } : n))
    )
    setUnreadCount(prev => Math.max(0, prev - 1))
  }

  async function markAllRead() {
    setActionLoading(true)
    await fetch('/api/notifications/read-all', { method: 'PUT' })
    setNotifications(prev => prev.map(n => ({ ...n, isRead: true })))
    setUnreadCount(0)
    setActionLoading(false)
  }

  async function deleteNotification(id, wasUnread) {
    await fetch(`/api/notifications/${id}`, { method: 'DELETE' })
    setNotifications(prev => prev.filter(n => n.id !== id))
    if (wasUnread) setUnreadCount(prev => Math.max(0, prev - 1))
    setTotal(prev => prev - 1)
  }

  function handleNotificationClick(notification) {
    if (!notification.isRead) markAsRead(notification.id)
    if (notification.link) {
      router.push(notification.link)
    }
  }

  function timeAgo(date) {
    const seconds = Math.floor((Date.now() - new Date(date).getTime()) / 1000)
    if (seconds < 60) return 'just now'
    const minutes = Math.floor(seconds / 60)
    if (minutes < 60) return `${minutes}m ago`
    const hours = Math.floor(minutes / 60)
    if (hours < 24) return `${hours}h ago`
    const days = Math.floor(hours / 24)
    if (days < 7) return `${days}d ago`
    return new Date(date).toLocaleDateString()
  }

  function formatDate(date) {
    return new Date(date).toLocaleString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  // Get unique types from all notifications for filter dropdown
  const uniqueTypes = [...new Set(notifications.map(n => n.type))]

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[var(--foreground)]">Notifications</h1>
          <p className="text-sm text-[var(--gray-500)] mt-1">
            {unreadCount > 0 ? `${unreadCount} unread` : 'All caught up'} &middot; {total} total
          </p>
        </div>
        <div className="flex items-center gap-3">
          {unreadCount > 0 && (
            <button
              onClick={markAllRead}
              disabled={actionLoading}
              className="flex items-center gap-2 rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] px-3 py-2 text-sm font-medium text-[var(--foreground)] hover:bg-[var(--primary-light)] transition-colors disabled:opacity-50"
            >
              <CheckCheck size={16} />
              Mark all read
            </button>
          )}
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          onClick={() => { setFilter('all'); setPage(1) }}
          className={`rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
            filter === 'all'
              ? 'bg-[var(--foreground)] text-white dark:bg-[var(--background)] dark:text-[var(--foreground)]'
              : 'bg-[var(--background)] text-[var(--gray-500)] dark:bg-[var(--card-bg)] dark:text-[var(--gray-500)] hover:bg-[var(--gray-100)] dark:hover:bg-[var(--primary-light)]'
          }`}
        >
          All
        </button>
        <button
          onClick={() => { setFilter('unread'); setPage(1) }}
          className={`rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
            filter === 'unread'
              ? 'bg-[var(--foreground)] text-white dark:bg-[var(--background)] dark:text-[var(--foreground)]'
              : 'bg-[var(--background)] text-[var(--gray-500)] dark:bg-[var(--card-bg)] dark:text-[var(--gray-500)] hover:bg-[var(--gray-100)] dark:hover:bg-[var(--primary-light)]'
          }`}
        >
          Unread
          {unreadCount > 0 && (
            <span className="ml-1.5 rounded-full bg-red-500 text-white px-1.5 py-0.5 text-[10px] font-bold">
              {unreadCount}
            </span>
          )}
        </button>
        {Object.keys(typeLabels).map(type => (
          <button
            key={type}
            onClick={() => { setFilter(type); setPage(1) }}
            className={`rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
              filter === type
                ? 'bg-[var(--foreground)] text-white dark:bg-[var(--background)] dark:text-[var(--foreground)]'
                : 'bg-[var(--background)] text-[var(--gray-500)] dark:bg-[var(--card-bg)] dark:text-[var(--gray-500)] hover:bg-[var(--gray-100)] dark:hover:bg-[var(--primary-light)]'
            }`}
          >
            {typeIcons[type]} {typeLabels[type]}
          </button>
        ))}
      </div>

      {/* Notification List */}
      <div className="rounded-xl border border-[var(--card-border)] bg-white dark:bg-[var(--card-bg)] overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 size={24} className="animate-spin text-[var(--gray-500)]" />
          </div>
        ) : notifications.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-[var(--gray-500)]">
            <Bell size={40} className="mb-3 opacity-50" />
            <p className="text-sm font-medium">No notifications</p>
            <p className="text-xs mt-1">
              {filter !== 'all' ? 'Try changing the filter' : "You're all caught up!"}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-zinc-100 dark:divide-zinc-800/50">
            {notifications.map(n => (
              <div
                key={n.id}
                className={`group flex gap-4 px-5 py-4 hover:bg-[var(--background)] dark:hover:bg-[var(--foreground)]/50 transition-colors cursor-pointer ${
                  !n.isRead ? 'bg-blue-50/40 dark:bg-blue-950/10' : ''
                }`}
                onClick={() => handleNotificationClick(n)}
              >
                {/* Avatar — actor profile picture, fallback to typed icon */}
                <div className="flex-shrink-0 relative">
                  {n.actor?.profilePicture ? (
                    <img
                      src={n.actor.profilePicture}
                      alt={n.actor.name || 'User'}
                      className="w-10 h-10 rounded-full object-cover"
                    />
                  ) : (
                    <div className={`size-10 rounded-full ${typeColors[n.type] || 'bg-zinc-400'} flex items-center justify-center text-lg`}>
                      {typeIcons[n.type] || '🔔'}
                    </div>
                  )}
                  {/* Small badge with the type icon when avatar is shown */}
                  {n.actor?.profilePicture && typeIcons[n.type] && (
                    <span
                      className="absolute -bottom-1 -right-1 flex items-center justify-center rounded-full bg-white dark:bg-[var(--card-bg)] border border-[var(--card-border)]"
                      style={{ width: 18, height: 18, fontSize: 10 }}
                    >
                      {typeIcons[n.type]}
                    </span>
                  )}
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      {n.actor?.name ? (
                        <p className="text-sm leading-tight font-semibold text-[var(--foreground)]">
                          {n.actor.name}
                        </p>
                      ) : (
                      <p className={`text-sm leading-tight ${
                        !n.isRead
                          ? 'font-semibold text-[var(--foreground)]'
                          : 'font-medium text-[var(--foreground)]'
                      }`}>
                        {n.title}
                      </p>
                      )}
                      <p className="text-sm text-[var(--gray-500)] mt-1 line-clamp-2">
                        {n.message}
                      </p>
                      <div className="flex items-center gap-3 mt-2">
                        <span className="text-xs text-[var(--gray-500)]">
                          {timeAgo(n.createdAt)}
                        </span>
                        <span className="text-xs text-[var(--gray-300)]">&middot;</span>
                        <span className="text-xs text-[var(--gray-500)]">
                          {formatDate(n.createdAt)}
                        </span>
                        {!n.isRead && (
                          <span className="inline-flex items-center rounded-full bg-blue-100 dark:bg-blue-900/30 px-2 py-0.5 text-[10px] font-medium text-blue-600 dark:text-blue-400">
                            New
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex-shrink-0 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      {!n.isRead && (
                        <button
                          onClick={(e) => { e.stopPropagation(); markAsRead(n.id) }}
                          className="p-1.5 rounded-lg hover:bg-[var(--gray-100)] dark:hover:bg-[var(--primary-light)] text-[var(--gray-500)] hover:text-[var(--gray-500)] dark:hover:text-[var(--foreground)]"
                          title="Mark as read"
                        >
                          <Check size={16} />
                        </button>
                      )}
                      {n.link && (
                        <button
                          onClick={(e) => { e.stopPropagation(); handleNotificationClick(n) }}
                          className="p-1.5 rounded-lg hover:bg-[var(--gray-100)] dark:hover:bg-[var(--primary-light)] text-[var(--gray-500)] hover:text-[var(--gray-500)] dark:hover:text-[var(--foreground)]"
                          title="Go to link"
                        >
                          <ExternalLink size={16} />
                        </button>
                      )}
                      <button
                        onClick={(e) => { e.stopPropagation(); deleteNotification(n.id, !n.isRead) }}
                        className="p-1.5 rounded-lg hover:bg-red-100 dark:hover:bg-red-900/30 text-[var(--gray-500)] hover:text-red-500"
                        title="Delete"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-[var(--gray-500)]">
            Page {page} of {totalPages}
          </p>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setPage(p => Math.max(1, p - 1))}
              disabled={page === 1}
              className="rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] px-3 py-1.5 text-sm font-medium text-[var(--foreground)] hover:bg-[var(--primary-light)] disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              Previous
            </button>
            <button
              onClick={() => setPage(p => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
              className="rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] px-3 py-1.5 text-sm font-medium text-[var(--foreground)] hover:bg-[var(--primary-light)] disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
