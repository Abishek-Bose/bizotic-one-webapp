'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import { Bell, Clock, X, Circle } from 'lucide-react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useToast } from '@/components/Toast'
import { useUser } from '@/components/UserContext'
import { playAlertSound, showBrowserNotification, requestNotificationPermission } from '@/lib/alertSound'
import { getPusherClient } from '@/lib/pusherClient'
import { userNotificationChannel, EVENT_NEW_NOTIFICATION } from '@/lib/pusherChannels'

const LAST_SEEN_KEY = 'bizotic-notif-last-seen-id'

export default function NotificationBell() {
  const [notifications, setNotifications] = useState([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [open, setOpen] = useState(false)
  const dropdownRef = useRef(null)
  const router = useRouter()
  const toast = useToast()
  const { user } = useUser()
  const initialisedRef = useRef(false)

  const fetchNotifications = useCallback(async () => {
    try {
      const res = await fetch('/api/notifications?limit=10')
      if (!res.ok) return
      const data = await res.json()
      const list = data.notifications || []
      setNotifications(list)
      setUnreadCount(data.unreadCount || 0)

      // Alert on new notifications that arrived since last poll.
      // Skip the first load (so we don't announce pre-existing notifications).
      const lastSeenId = typeof window !== 'undefined' ? localStorage.getItem(LAST_SEEN_KEY) : null
      const newest = list[0]
      if (!initialisedRef.current) {
        if (newest) localStorage.setItem(LAST_SEEN_KEY, newest.id)
        initialisedRef.current = true
        return
      }
      if (!newest || newest.id === lastSeenId) return

      // Find all notifications newer than lastSeenId
      const lastSeenIdx = list.findIndex(n => n.id === lastSeenId)
      const fresh = lastSeenIdx === -1 ? list : list.slice(0, lastSeenIdx)
      if (fresh.length === 0) return

      // Play sound + toast + browser popup for the newest one (avoid spam)
      const headline = fresh[0]
      const summary = fresh.length > 1
        ? `${headline.title} (and ${fresh.length - 1} more)`
        : headline.title
      toast.info(summary)
      showBrowserNotification(headline.title, headline.message, headline.id)
      playAlertSound()

      localStorage.setItem(LAST_SEEN_KEY, newest.id)
    } catch {
      // silently fail
    }
  }, [toast])

  useEffect(() => {
    requestNotificationPermission()
    fetchNotifications()
    // Pusher (below) is the realtime primary. This poll is a pure fallback
    // for environments where the websocket is blocked — 5 min is fine.
    const interval = setInterval(fetchNotifications, 5 * 60 * 1000)
    return () => clearInterval(interval)
  }, [fetchNotifications])

  // Real-time push via Pusher. Each user has a private channel; the server
  // fires EVENT_NEW_NOTIFICATION on it from createNotification(). On that
  // event we just re-fetch the list (cheap, and keeps unreadCount accurate).
  // Replaces the old /api/notifications/stream SSE connection that held a
  // Vercel function open for the whole session.
  useEffect(() => {
    if (!user?.id) return
    const pusher = getPusherClient()
    if (!pusher) return
    const channelName = userNotificationChannel(user.id)
    const channel = pusher.subscribe(channelName)
    channel.bind(EVENT_NEW_NOTIFICATION, () => { fetchNotifications() })
    return () => {
      channel.unbind(EVENT_NEW_NOTIFICATION)
      pusher.unsubscribe(channelName)
    }
  }, [user?.id, fetchNotifications])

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

  async function deleteNotification(id, wasUnread) {
    await fetch(`/api/notifications/${id}`, { method: 'DELETE' })
    setNotifications(prev => prev.filter(n => n.id !== id))
    if (wasUnread) setUnreadCount(prev => Math.max(0, prev - 1))
  }

  async function markAllAsRead() {
    if (unreadCount === 0) return
    await fetch('/api/notifications/read-all', { method: 'PUT' })
    setNotifications(prev => prev.map(n => ({ ...n, isRead: true })))
    setUnreadCount(0)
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
    if (minutes < 60) return `${minutes} min ago`
    const hours = Math.floor(minutes / 60)
    if (hours < 24) return `${hours} hr ago`
    const days = Math.floor(hours / 24)
    if (days < 7) return `${days} day${days > 1 ? 's' : ''} ago`
    return new Date(date).toLocaleDateString()
  }

  // Determine notifications link based on current path
  const notificationsHref = typeof window !== 'undefined'
    ? (window.location.pathname.startsWith('/bdm') ? '/bdm/notifications'
      : window.location.pathname.startsWith('/leader') ? '/leader/notifications'
      : window.location.pathname.startsWith('/member') ? '/member/notifications'
      : '/admin/notifications')
    : '/admin/notifications'

  return (
    <div className="relative" ref={dropdownRef}>
      {/* Bell Button — 38x38 topbar style */}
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
        <div
          className="absolute right-0 top-full mt-2 z-50 overflow-hidden"
          style={{
            width: 320,
            maxWidth: 'calc(100vw - 2rem)',
            background: 'var(--card-bg)',
            border: '1px solid var(--border-color)',
            borderRadius: 'var(--card-radius)',
            boxShadow: 'var(--card-shadow-lg)',
          }}
        >
          {/* Header */}
          <div
            className="flex items-center justify-between gap-3 px-5 py-4"
            style={{ borderBottom: '1px solid var(--border-color)' }}
          >
            <h3 className="text-base font-semibold" style={{ color: 'var(--heading-color)' }}>
              Notifications
            </h3>
            {unreadCount > 0 && (
              <button
                onClick={markAllAsRead}
                className="text-xs font-medium hover:underline"
                style={{ color: 'var(--primary)' }}
              >
                Mark all as read
              </button>
            )}
          </div>

          {/* Notification List */}
          <div className="overflow-y-auto" style={{ maxHeight: 380 }}>
            {notifications.length === 0 ? (
              <div className="px-5 py-10 text-center">
                <Bell size={32} style={{ color: 'var(--gray-100)', margin: '0 auto 8px' }} />
                <p className="text-sm" style={{ color: 'var(--gray-500)' }}>No notifications yet</p>
              </div>
            ) : (
              notifications.map(n => (
                <div
                  key={n.id}
                  className="group flex gap-3 px-5 py-3.5 cursor-pointer transition-colors"
                  style={{ borderBottom: '1px solid var(--border-color)' }}
                  onMouseEnter={e => e.currentTarget.style.background = 'var(--background)'}
                  onMouseLeave={e => e.currentTarget.style.background = ''}
                  onClick={() => handleNotificationClick(n)}
                >
                  {/* Avatar — actor profile picture, fallback to initials */}
                  <div className="flex-shrink-0">
                    {n.actor?.profilePicture ? (
                      <img
                        src={n.actor.profilePicture}
                        alt={n.actor.name || 'User'}
                        className="rounded-full object-cover"
                        style={{ width: 40, height: 40 }}
                      />
                    ) : (
                      <div
                        className="flex items-center justify-center rounded-full text-xs font-semibold"
                        style={{
                          width: 40,
                          height: 40,
                          background: !n.isRead ? 'var(--primary)' : 'var(--gray-100)',
                          color: !n.isRead ? '#fff' : 'var(--gray-500)',
                        }}
                      >
                        {(n.actor?.name || n.title)?.charAt(0)?.toUpperCase() || 'N'}
                      </div>
                    )}
                  </div>

                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    {n.actor?.name ? (
                      <>
                        <p
                          className="text-[13px] leading-snug"
                          style={{ color: 'var(--heading-color)', fontWeight: 600 }}
                        >
                          {n.actor.name}
                        </p>
                        <p
                          className="text-[13px] mt-0.5 line-clamp-2 leading-snug"
                          style={{ color: 'var(--body-color)' }}
                        >
                          {n.message}
                        </p>
                      </>
                    ) : (
                      <>
                        <p
                          className="text-[13px] leading-snug"
                          style={{
                            color: 'var(--heading-color)',
                            fontWeight: !n.isRead ? 600 : 400,
                          }}
                        >
                          {n.title}
                        </p>
                        <p
                          className="text-[13px] mt-0.5 line-clamp-2 leading-snug"
                          style={{ color: 'var(--body-color)' }}
                        >
                          {n.message}
                        </p>
                      </>
                    )}
                    <div className="flex items-center gap-1 mt-1.5">
                      <Clock size={12} style={{ color: 'var(--gray-300)' }} />
                      <span className="text-xs" style={{ color: 'var(--gray-300)' }}>
                        {timeAgo(n.createdAt)}
                      </span>
                    </div>
                  </div>

                  {/* Actions — visible on hover */}
                  <div className="flex-shrink-0 flex items-start gap-1.5 pt-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    {!n.isRead && (
                      <button
                        onClick={(e) => { e.stopPropagation(); markAsRead(n.id) }}
                        className="flex items-center justify-center transition-colors"
                        style={{ width: 22, height: 22, borderRadius: '50%', color: 'var(--primary)' }}
                        onMouseEnter={e => e.currentTarget.style.background = 'var(--primary-light)'}
                        onMouseLeave={e => e.currentTarget.style.background = ''}
                        title="Mark as read"
                      >
                        <Circle size={10} fill="var(--primary)" />
                      </button>
                    )}
                    <button
                      onClick={(e) => { e.stopPropagation(); deleteNotification(n.id, !n.isRead) }}
                      className="flex items-center justify-center transition-colors"
                      style={{ width: 22, height: 22, borderRadius: '50%', color: 'var(--gray-400)' }}
                      onMouseEnter={e => { e.currentTarget.style.background = 'var(--danger-light)'; e.currentTarget.style.color = 'var(--danger)' }}
                      onMouseLeave={e => { e.currentTarget.style.background = ''; e.currentTarget.style.color = 'var(--gray-400)' }}
                      title="Remove"
                    >
                      <X size={14} />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Footer — View All link */}
          <div
            className="px-5 py-3 text-center"
            style={{ borderTop: '1px solid var(--border-color)' }}
          >
            <Link
              href={notificationsHref}
              onClick={() => setOpen(false)}
              className="text-sm font-medium hover:underline"
              style={{ color: 'var(--primary)' }}
            >
              View All Notifications
            </Link>
          </div>
        </div>
      )}
    </div>
  )
}
