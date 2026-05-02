'use client'

import { useState, useEffect, useCallback, useRef, Suspense } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import { Users, Search, Plus, X, ArrowLeft } from 'lucide-react'
import GroupChat from '@/components/GroupChat'

const ROLE_LABELS = { admin: 'Admin', 'sub-admin': 'Sub-Admin', bdm: 'BDM', team_leader: 'Leader', team_member: 'Member' }

function Avatar({ src, name, size = 36 }) {
  if (src) {
    return <img src={src} alt={name} className="rounded-full object-cover shrink-0" style={{ width: size, height: size }} />
  }
  return (
    <div
      className="flex items-center justify-center rounded-full text-xs font-bold shrink-0"
      style={{ width: size, height: size, background: 'var(--background)', color: 'var(--gray-500)' }}
    >
      {name?.charAt(0)?.toUpperCase() || '?'}
    </div>
  )
}

function formatRelativeTime(dt) {
  if (!dt) return ''
  const d = new Date(dt)
  const now = new Date()
  const diffMin = Math.floor((now - d) / 60000)
  if (diffMin < 1) return 'now'
  if (diffMin < 60) return `${diffMin}m`
  const diffHr = Math.floor(diffMin / 60)
  if (diffHr < 24) return `${diffHr}h`
  const diffDay = Math.floor(diffHr / 24)
  if (diffDay < 7) return `${diffDay}d`
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
}

function lastMessagePreview(msg) {
  if (!msg) return ''
  if (msg.content) return msg.content
  if (msg.fileType?.startsWith('image/')) return '📷 Photo'
  if (msg.fileType?.startsWith('video/')) return '🎥 Video'
  if (msg.fileType?.startsWith('audio/')) return '🎵 Audio'
  if (msg.fileName) return `📎 ${msg.fileName}`
  return ''
}

export default function ChatPage() {
  return (
    <Suspense fallback={<div className="flex h-[calc(100vh-7rem)] card overflow-hidden" />}>
      <ChatPageInner />
    </Suspense>
  )
}

function ChatPageInner() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const withParam = searchParams.get('with')
  const [selected, setSelected] = useState(withParam ? { type: 'dm', userId: withParam } : { type: 'company' })
  // Mobile drill-down: 'list' shows conversation list, 'message' shows the
  // chat panel. Defaults to 'list' so phone users land on the threads view
  // and tap one to drill in. Above md, both panels render side-by-side.
  const [mobileView, setMobileView] = useState(withParam ? 'message' : 'list')
  const [threads, setThreads] = useState([])
  const [users, setUsers] = useState([])
  const [search, setSearch] = useState('')
  const [showPicker, setShowPicker] = useState(false)
  const [chatSettings, setChatSettings] = useState(null)
  const pickerRef = useRef(null)

  const fetchConversations = useCallback(async () => {
    try {
      const res = await fetch('/api/chat/conversations')
      if (!res.ok) return
      const data = await res.json()
      setThreads(data.threads || [])
      setUsers(data.users || [])
    } catch { /* ignore */ }
  }, [])

  useEffect(() => {
    fetchConversations()
    const i = setInterval(fetchConversations, 20000)
    return () => clearInterval(i)
  }, [fetchConversations])

  useEffect(() => {
    fetch('/api/chat/settings').then(r => r.json()).then(d => setChatSettings(d.settings || null)).catch(() => {})
    // Refresh settings when focus returns (to pick up admin updates)
    function onFocus() {
      fetch('/api/chat/settings').then(r => r.json()).then(d => setChatSettings(d.settings || null)).catch(() => {})
    }
    window.addEventListener('focus', onFocus)
    return () => window.removeEventListener('focus', onFocus)
  }, [])

  // If user navigated with ?with=<id> but that thread doesn't exist yet, the
  // conversations list won't include it — fall back to the users list for the partner.
  useEffect(() => {
    setSelected(withParam ? { type: 'dm', userId: withParam } : { type: 'company' })
  }, [withParam])

  useEffect(() => {
    function onClick(e) {
      if (pickerRef.current && !pickerRef.current.contains(e.target)) setShowPicker(false)
    }
    if (showPicker) document.addEventListener('mousedown', onClick)
    return () => document.removeEventListener('mousedown', onClick)
  }, [showPicker])

  function openCompany() {
    setSelected({ type: 'company' })
    setMobileView('message')
    router.replace(window.location.pathname)
  }

  function openDm(userId) {
    setSelected({ type: 'dm', userId })
    setMobileView('message')
    router.replace(`${window.location.pathname}?with=${userId}`)
    setShowPicker(false)
    // Refresh conversations to reflect the new thread in the list
    setTimeout(fetchConversations, 500)
  }

  const filteredThreads = threads.filter(t =>
    !search || t.user?.name?.toLowerCase().includes(search.toLowerCase())
  )
  const threadUserIds = new Set(threads.map(t => t.user.id))
  const pickerUsers = users
    .filter(u => !search || u.name?.toLowerCase().includes(search.toLowerCase()))

  // Compute the partner for the selected DM (from threads first, fallback to users)
  const partner = selected.type === 'dm'
    ? (threads.find(t => t.user.id === selected.userId)?.user
      || users.find(u => u.id === selected.userId)
      || { id: selected.userId, name: 'Direct message', role: null, profilePicture: null })
    : null

  return (
    <div className="flex h-[calc(100vh-7rem)] card overflow-hidden">
      {/* Left — Conversations list. Hidden on mobile when drilled into a chat. */}
      <div
        className={`shrink-0 flex flex-col border-r w-full md:w-[300px] ${mobileView === 'message' ? 'hidden md:flex' : 'flex'}`}
        style={{ borderColor: 'var(--border-color)' }}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3.5" style={{ borderBottom: '1px solid var(--border-color)' }}>
          <p className="text-sm font-semibold" style={{ color: 'var(--foreground)' }}>Chats</p>
          <div className="relative" ref={pickerRef}>
            <button
              onClick={() => setShowPicker(v => !v)}
              className="flex items-center justify-center rounded-full transition-colors"
              style={{ width: 30, height: 30, background: 'var(--primary-light)', color: 'var(--primary)' }}
              title="Start a new chat"
            >
              <Plus size={16} />
            </button>
            {showPicker && (
              <div
                className="absolute right-0 top-full mt-2 z-20 flex flex-col"
                style={{
                  width: 260,
                  maxHeight: 360,
                  background: 'var(--card-bg)',
                  border: '1px solid var(--border-color)',
                  borderRadius: 'var(--card-radius)',
                  boxShadow: 'var(--card-shadow-lg)',
                }}
              >
                <div className="flex items-center justify-between px-3 py-2" style={{ borderBottom: '1px solid var(--border-color)' }}>
                  <p className="text-xs font-semibold" style={{ color: 'var(--foreground)' }}>Start new chat</p>
                  <button onClick={() => setShowPicker(false)} className="text-[var(--gray-500)] hover:text-[var(--foreground)]">
                    <X size={14} />
                  </button>
                </div>
                <div className="overflow-y-auto">
                  {pickerUsers.length === 0 ? (
                    <p className="px-3 py-4 text-xs text-center" style={{ color: 'var(--gray-500)' }}>No users found</p>
                  ) : (
                    pickerUsers.map(u => (
                      <button
                        key={u.id}
                        onClick={() => openDm(u.id)}
                        className="flex items-center gap-3 px-3 py-2 w-full text-left transition-colors"
                        onMouseEnter={e => e.currentTarget.style.background = 'var(--background)'}
                        onMouseLeave={e => e.currentTarget.style.background = ''}
                      >
                        <Avatar src={u.profilePicture} name={u.name} size={32} />
                        <div className="min-w-0">
                          <p className="text-sm truncate" style={{ color: 'var(--foreground)' }}>{u.name}</p>
                          <p className="text-xs" style={{ color: 'var(--gray-500)' }}>{ROLE_LABELS[u.role] || u.role}</p>
                        </div>
                      </button>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Search */}
        <div className="px-4 py-3">
          <div className="relative">
            <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2" style={{ color: 'var(--gray-400)' }} />
            <input
              type="text"
              placeholder="Search conversations"
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full"
              style={{ height: 36, fontSize: 13, padding: '0 12px 0 32px', background: 'transparent', color: 'var(--foreground)', border: '1px solid var(--border-color)', borderRadius: 6, outline: 'none' }}
            />
          </div>
        </div>

        {/* Conversations */}
        <div className="flex-1 overflow-y-auto">
          {/* Company chat — pinned at top */}
          <button
            onClick={openCompany}
            className="flex items-center gap-3 px-4 py-3 w-full text-left transition-colors"
            style={{
              background: selected.type === 'company' ? 'var(--background)' : 'transparent',
              borderBottom: '1px solid var(--border-color)',
            }}
          >
            {chatSettings?.logoUrl ? (
              <img src={chatSettings.logoUrl} alt="" className="rounded-full object-cover shrink-0" style={{ width: 36, height: 36 }} />
            ) : (
              <div className="flex items-center justify-center rounded-full shrink-0" style={{ width: 36, height: 36, background: 'var(--primary-light)' }}>
                <Users size={16} style={{ color: 'var(--primary)' }} />
              </div>
            )}
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold truncate" style={{ color: 'var(--foreground)' }}>
                {chatSettings?.name || 'Company Chat'}
              </p>
              <p className="text-xs truncate mt-0.5" style={{ color: 'var(--gray-500)' }}>Broadcast to everyone</p>
            </div>
          </button>

          {/* DM threads */}
          {filteredThreads.map(t => {
            const active = selected.type === 'dm' && selected.userId === t.user.id
            return (
              <button
                key={t.user.id}
                onClick={() => openDm(t.user.id)}
                className="flex items-center gap-3 px-4 py-3 w-full text-left transition-colors"
                style={{
                  background: active ? 'var(--background)' : 'transparent',
                  borderBottom: '1px solid var(--border-color)',
                }}
                onMouseEnter={e => { if (!active) e.currentTarget.style.background = 'var(--background)' }}
                onMouseLeave={e => { if (!active) e.currentTarget.style.background = 'transparent' }}
              >
                <Avatar src={t.user.profilePicture} name={t.user.name} size={36} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-medium truncate" style={{ color: 'var(--foreground)' }}>{t.user.name}</p>
                    <span className="text-[11px] shrink-0 ml-2" style={{ color: 'var(--gray-500)' }}>
                      {formatRelativeTime(t.lastMessage?.createdAt)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between mt-0.5">
                    <p className="text-xs truncate" style={{ color: 'var(--gray-500)' }}>
                      {lastMessagePreview(t.lastMessage)}
                    </p>
                    {t.unread > 0 && (
                      <span
                        className="ml-2 inline-flex items-center justify-center rounded-full text-[10px] font-bold text-white shrink-0"
                        style={{ minWidth: 18, height: 18, padding: '0 6px', background: 'var(--primary)' }}
                      >
                        {t.unread}
                      </span>
                    )}
                  </div>
                </div>
              </button>
            )
          })}

          {filteredThreads.length === 0 && !search && (
            <div className="px-4 py-8 text-center">
              <p className="text-xs" style={{ color: 'var(--gray-500)' }}>No direct messages yet.<br />Click + to start one.</p>
            </div>
          )}
        </div>
      </div>

      {/* Right — Active chat. Hidden on mobile until a thread is opened. */}
      <div className={`flex-1 min-w-0 flex flex-col ${mobileView === 'list' ? 'hidden md:flex' : 'flex'}`}>
        {/* Mobile back-bar — only on mobile, lets user return to the
            conversation list. Hidden above md where both panels are visible. */}
        <div
          className="md:hidden flex items-center gap-3 px-3 py-2.5 shrink-0"
          style={{ borderBottom: '1px solid var(--border-color)' }}
        >
          <button
            type="button"
            onClick={() => setMobileView('list')}
            className="flex items-center justify-center rounded-md p-1 transition-colors"
            style={{ color: 'var(--gray-500)' }}
            onMouseEnter={e => { e.currentTarget.style.background = 'var(--background)'; e.currentTarget.style.color = 'var(--foreground)' }}
            onMouseLeave={e => { e.currentTarget.style.background = ''; e.currentTarget.style.color = 'var(--gray-500)' }}
            aria-label="Back to chats"
          >
            <ArrowLeft size={18} />
          </button>
          <span className="text-sm font-semibold truncate" style={{ color: 'var(--foreground)' }}>
            {selected.type === 'company' ? (chatSettings?.name || 'Company Chat') : (partner?.name || 'Direct message')}
          </span>
        </div>
        <GroupChat
          key={selected.type === 'dm' ? `dm-${selected.userId}` : 'company'}
          recipientId={selected.type === 'dm' ? selected.userId : null}
          partner={partner}
          hideSidebar
        />
      </div>
    </div>
  )
}
