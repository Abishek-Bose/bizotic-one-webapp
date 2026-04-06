'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import { Bell, Check, CheckCheck, Trash2, ExternalLink } from 'lucide-react'
import { useRouter } from 'next/navigation'

const typeColors = {
  TASK_ASSIGNED: 'bg-blue-500',
  STATUS_CHANGED: 'bg-amber-500',
  FILE_UPLOADED: 'bg-green-500',
  INVOICE_CREATED: 'bg-purple-500',
  PAYMENT_UPDATED: 'bg-emerald-500',
  PROFILE_REQUEST: 'bg-orange-500',
  PROFILE_APPROVED: 'bg-green-500',
  PROFILE_REJECTED: 'bg-red-500',
  ATTENDANCE_CHECKIN: 'bg-teal-500',
  CHAT_MESSAGE: 'bg-emerald-500',
  LATE_WARNING: 'bg-amber-500',
  LATE_DEDUCTION: 'bg-red-600',
}

const typeIcons = {
  TASK_ASSIGNED: '📋',
  STATUS_CHANGED: '🔄',
  FILE_UPLOADED: '📎',
  INVOICE_CREATED: '🧾',
  PAYMENT_UPDATED: '💰',
  PROFILE_REQUEST: '👤',
  PROFILE_APPROVED: '✅',
  PROFILE_REJECTED: '❌',
  ATTENDANCE_CHECKIN: '📍',
  CHAT_MESSAGE: '💬',
  LATE_WARNING: '⚠️',
  LATE_DEDUCTION: '🚨',
}

export default function NotificationBell() {
  const [notifications, setNotifications] = useState([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const dropdownRef = useRef(null)
  const router = useRouter()

  const fetchNotifications = useCallback(async () => {
    try {
      const res = await fetch('/api/notifications?limit=15')
      if (res.ok) {
        const data = await res.json()
        setNotifications(data.notifications)
        setUnreadCount(data.unreadCount)
      }
    } catch {
      // silently fail
    }
  }, [])

  // Fetch on mount and poll every 30 seconds
  useEffect(() => {
    fetchNotifications()
    const interval = setInterval(fetchNotifications, 30000)
    return () => clearInterval(interval)
  }, [fetchNotifications])

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(e) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  async function markAsRead(id) {
    await fetch(`/api/notifications/${id}`, { method: 'PUT' })
    setNotifications(prev =>
      prev.map(n => (n.id === id ? { ...n, isRead: true } : n))
    )
    setUnreadCount(prev => Math.max(0, prev - 1))
  }

  async function markAllRead() {
    setLoading(true)
    await fetch('/api/notifications/read-all', { method: 'PUT' })
    setNotifications(prev => prev.map(n => ({ ...n, isRead: true })))
    setUnreadCount(0)
    setLoading(false)
  }

  async function deleteNotification(id, wasUnread) {
    await fetch(`/api/notifications/${id}`, { method: 'DELETE' })
    setNotifications(prev => prev.filter(n => n.id !== id))
    if (wasUnread) setUnreadCount(prev => Math.max(0, prev - 1))
  }

  function handleNotificationClick(notification) {
    if (!notification.isRead) markAsRead(notification.id)
    if (notification.link) {
      setOpen(false)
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

  return (
    <div className="relative" ref={dropdownRef}>
      {/* Bell Button — 38x38 topbar style matching reference */}
      <button
        onClick={() => { setOpen(!open); if (!open) fetchNotifications() }}
        className="relative flex items-center justify-center transition-all"
        style={{
          width: 38,
          height: 38,
          borderRadius: 5,
          border: '1px solid var(--border-color)',
          boxShadow: '0px 4px 4px 0px rgba(219,219,219,0.25)',
          color: 'var(--foreground)',
          background: 'transparent',
        }}
        onMouseEnter={e => { e.currentTarget.style.background = 'var(--gray-100)'; e.currentTarget.style.borderColor = 'var(--gray-100)' }}
        onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.borderColor = 'var(--border-color)' }}
        title="Notifications"
      >
        <Bell size={18} />
        {unreadCount > 0 && (
          <span
            className="absolute"
            style={{
              top: 3,
              right: 3,
              width: 6,
              height: 6,
              borderRadius: '50%',
              background: 'var(--primary)',
            }}
          />
        )}
      </button>

      {/* Dropdown */}
      {open && (
        <div className="absolute right-0 top-full mt-2 w-80 sm:w-96 z-50 overflow-hidden dropdown-menu" style={{ boxShadow: 'var(--card-shadow-lg)' }}>
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3" style={{ borderBottom: '1px solid var(--card-border)' }}>
            <h3 className="text-sm font-semibold" style={{ color: 'var(--foreground)' }}>
              Notifications
              {unreadCount > 0 && (
                <span className="ml-2 badge badge-danger text-[11px]">
                  {unreadCount} new
                </span>
              )}
            </h3>
            {unreadCount > 0 && (
              <button
                onClick={markAllRead}
                disabled={loading}
                className="flex items-center gap-1 text-xs hover:underline disabled:opacity-50"
                style={{ color: 'var(--primary)' }}
              >
                <CheckCheck size={14} />
                Mark all read
              </button>
            )}
          </div>

          {/* Notification List */}
          <div className="max-h-96 overflow-y-auto">
            {notifications.length === 0 ? (
              <div className="px-4 py-8 text-center text-sm" style={{ color: 'var(--gray-500)' }}>
                No notifications yet
              </div>
            ) : (
              notifications.map(n => (
                <div
                  key={n.id}
                  className="group flex gap-3 px-4 py-3 transition-colors cursor-pointer"
                  style={{
                    borderBottom: '1px solid var(--card-border)',
                    background: !n.isRead ? 'var(--primary-light)' : undefined,
                  }}
                  onMouseEnter={e => { if (n.isRead) e.currentTarget.style.background = 'var(--table-row-hover)' }}
                  onMouseLeave={e => { e.currentTarget.style.background = !n.isRead ? 'var(--primary-light)' : '' }}
                  onClick={() => handleNotificationClick(n)}
                >
                  {/* Type indicator */}
                  <div className="flex-shrink-0 pt-0.5">
                    <div className={`w-2 h-2 rounded-full mt-1.5`} style={{ background: !n.isRead ? 'var(--primary)' : 'transparent' }} />
                  </div>

                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start gap-2">
                      <span className="text-sm">{typeIcons[n.type] || '🔔'}</span>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm leading-tight" style={{ fontWeight: !n.isRead ? 600 : 500, color: 'var(--foreground)' }}>
                          {n.title}
                        </p>
                        <p className="text-xs mt-0.5 line-clamp-2" style={{ color: 'var(--gray-500)' }}>
                          {n.message}
                        </p>
                        <p className="text-[11px] mt-1" style={{ color: 'var(--gray-300)' }}>
                          {timeAgo(n.createdAt)}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex-shrink-0 flex items-start gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    {!n.isRead && (
                      <button
                        onClick={(e) => { e.stopPropagation(); markAsRead(n.id) }}
                        className="btn-icon p-1"
                        style={{ border: 'none' }}
                        title="Mark as read"
                      >
                        <Check size={14} />
                      </button>
                    )}
                    {n.link && (
                      <button
                        onClick={(e) => { e.stopPropagation(); handleNotificationClick(n) }}
                        className="btn-icon p-1"
                        style={{ border: 'none' }}
                        title="Go to link"
                      >
                        <ExternalLink size={14} />
                      </button>
                    )}
                    <button
                      onClick={(e) => { e.stopPropagation(); deleteNotification(n.id, !n.isRead) }}
                      className="p-1 rounded-md transition-colors"
                      style={{ color: 'var(--gray-500)' }}
                      onMouseEnter={e => { e.currentTarget.style.background = 'var(--danger-light)'; e.currentTarget.style.color = 'var(--danger)' }}
                      onMouseLeave={e => { e.currentTarget.style.background = ''; e.currentTarget.style.color = 'var(--gray-500)' }}
                      title="Delete"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  )
}
