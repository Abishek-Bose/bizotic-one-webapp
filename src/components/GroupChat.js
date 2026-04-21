'use client'

import { useState, useEffect, useRef } from 'react'
import { SendHorizontal, Plus, X, FileText, Download, Trash2, Image as ImageIcon, Smile, Eye, FileImage, Headphones, Search, Users, MoreVertical, Pencil } from 'lucide-react'
import { useToast } from '@/components/Toast'
import ChatSettingsModal from '@/components/chat/ChatSettingsModal'
import { isAdmin } from '@/lib/auth'

const ROLE_COLORS = {
  admin: 'text-purple-600',
  'sub-admin': 'text-purple-600',
  bdm: 'text-blue-600',
  team_leader: 'text-emerald-600',
  team_member: 'text-[var(--gray-500)]',
}
const ROLE_LABELS = { admin: 'Admin', 'sub-admin': 'Sub-Admin', bdm: 'BDM', team_leader: 'Leader', team_member: 'Member' }
const DELETE_WINDOW_MS = 10 * 60 * 1000

const EMOJI_LIST = [
  '😀','😂','🤣','😊','😍','🥰','😘','😎','🤩','😇',
  '🙂','😉','😋','🤤','😜','🤪','😝','🤑','🤗','🤭',
  '😐','😑','😶','🙄','😏','😒','😔','😢','😭','😤',
  '😠','🤬','😈','👿','💀','☠️','💩','🤡','👹','👻',
  '👍','👎','👏','🙌','🤝','🙏','💪','✌️','🤞','🤟',
  '❤️','🧡','💛','💚','💙','💜','🖤','🤍','💔','❣️',
  '💯','💥','🔥','⭐','🌟','✨','💫','🎉','🎊','🎁',
  '✅','❌','⚠️','🚀','💡','📌','📎','🔔','💬','👀',
]

function isImage(ft) { return ft?.startsWith('image/') }
function isVideo(ft) { return ft?.startsWith('video/') }
function isAudio(ft) { return ft?.startsWith('audio/') }
function formatTime(dt) { return new Date(dt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true }) }
function formatDateSeparator(dt) {
  const d = new Date(dt), today = new Date(), yesterday = new Date()
  yesterday.setDate(today.getDate() - 1)
  if (d.toDateString() === today.toDateString()) return 'Today'
  if (d.toDateString() === yesterday.toDateString()) return 'Yesterday'
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
}
function isSameDay(a, b) { return new Date(a).toDateString() === new Date(b).toDateString() }
function canDelete(msg) { return Date.now() - new Date(msg.createdAt).getTime() < DELETE_WINDOW_MS }

// ── Avatar helper ──
function Avatar({ src, name, size = 36, online }) {
  return (
    <div className="relative shrink-0">
      {src ? (
        <img src={src} alt={name} className="rounded-full object-cover" style={{ width: size, height: size }} />
      ) : (
        <div className="flex items-center justify-center rounded-full text-xs font-bold" style={{ width: size, height: size, background: 'var(--background)', color: 'var(--gray-500)' }}>
          {name?.charAt(0)?.toUpperCase()}
        </div>
      )}
      {online !== undefined && (
        <span className="absolute -bottom-0.5 -right-0.5 rounded-full" style={{ width: 10, height: 10, background: online ? 'var(--success)' : 'var(--gray-300)', border: '2px solid var(--card-bg)' }} />
      )}
    </div>
  )
}

export default function GroupChat({ recipientId = null, partner = null, hideSidebar = false } = {}) {
  const threadQuery = recipientId ? `&with=${recipientId}` : ''
  const initialQuery = recipientId ? `?with=${recipientId}&limit=50` : '?limit=50'
  const [messages, setMessages] = useState([])
  const [text, setText] = useState('')
  const [file, setFile] = useState(null)
  const [sending, setSending] = useState(false)
  const [loading, setLoading] = useState(true)
  const [loadingOlder, setLoadingOlder] = useState(false)
  const [hasOlder, setHasOlder] = useState(true)
  const [user, setUser] = useState(null)
  const [members, setMembers] = useState([])
  const [memberSearch, setMemberSearch] = useState('')
  const [showEmoji, setShowEmoji] = useState(false)
  const [showAttachMenu, setShowAttachMenu] = useState(false)
  const [seenPopup, setSeenPopup] = useState(null)
  const [chatSettings, setChatSettings] = useState(null)
  const [showSettings, setShowSettings] = useState(false)
  const messagesEndRef = useRef(null)
  const containerRef = useRef(null)
  const latestIdRef = useRef(null)
  const emojiRef = useRef(null)
  const attachMenuRef = useRef(null)
  const docInputRef = useRef(null)
  const mediaInputRef = useRef(null)
  const audioInputRef = useRef(null)
  const toast = useToast()

  useEffect(() => {
    fetch('/api/auth/me').then(r => r.json()).then(d => setUser(d.user)).catch(() => {})
    fetch('/api/users/online').then(r => r.json()).then(d => setMembers(d.users || [])).catch(() => {})
    if (!recipientId) {
      fetch('/api/chat/settings').then(r => r.json()).then(d => setChatSettings(d.settings || null)).catch(() => {})
    }
  }, [recipientId])

  useEffect(() => {
    fetch(`/api/chat/messages${initialQuery}`)
      .then(r => r.json())
      .then(d => {
        const msgs = d.messages || []
        setMessages(msgs)
        if (msgs.length > 0) latestIdRef.current = msgs[msgs.length - 1].id
        if (msgs.length < 50) setHasOlder(false)
        setLoading(false)
        setTimeout(() => scrollToBottom(), 100)
      })
      .catch(() => setLoading(false))
  }, [])

  useEffect(() => {
    const interval = setInterval(async () => {
      if (!latestIdRef.current) return
      try {
        const res = await fetch(`/api/chat/messages?after=${latestIdRef.current}&limit=50${threadQuery}`)
        const data = await res.json()
        const newMsgs = data.messages || []
        if (newMsgs.length > 0) {
          setMessages(prev => [...prev, ...newMsgs])
          latestIdRef.current = newMsgs[newMsgs.length - 1].id
          const el = containerRef.current
          if (el && el.scrollHeight - el.scrollTop - el.clientHeight < 150) {
            setTimeout(() => scrollToBottom(), 50)
          }
        }
      } catch {}
    }, 3000)
    return () => clearInterval(interval)
  }, [])

  useEffect(() => {
    if (!user || messages.length === 0) return
    const unseenIds = messages
      .filter(m => m.senderId !== user.id && !(m.seenBy || []).some(s => s.userId === user.id))
      .map(m => m.id)
    if (unseenIds.length === 0) return
    fetch('/api/chat/seen', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ messageIds: unseenIds }) })
      .then(() => {
        setMessages(prev => prev.map(m => {
          if (unseenIds.includes(m.id)) return { ...m, seenBy: [...(m.seenBy || []), { userId: user.id, user: { id: user.id, name: user.name, profilePicture: user.profilePicture } }] }
          return m
        }))
      }).catch(() => {})
  }, [messages, user])

  useEffect(() => {
    function h(e) { if (emojiRef.current && !emojiRef.current.contains(e.target)) setShowEmoji(false) }
    if (showEmoji) document.addEventListener('mousedown', h)
    return () => document.removeEventListener('mousedown', h)
  }, [showEmoji])

  useEffect(() => {
    function h(e) { if (attachMenuRef.current && !attachMenuRef.current.contains(e.target)) setShowAttachMenu(false) }
    if (showAttachMenu) document.addEventListener('mousedown', h)
    return () => document.removeEventListener('mousedown', h)
  }, [showAttachMenu])

  function scrollToBottom() { messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }) }

  async function loadOlder() {
    if (!hasOlder || loadingOlder || messages.length === 0) return
    setLoadingOlder(true)
    try {
      const res = await fetch(`/api/chat/messages?before=${messages[0].id}&limit=50${threadQuery}`)
      const data = await res.json()
      const older = data.messages || []
      if (older.length < 50) setHasOlder(false)
      if (older.length > 0) setMessages(prev => [...older, ...prev])
    } catch {}
    setLoadingOlder(false)
  }

  async function handleSend() {
    if (sending || (!text.trim() && !file)) return
    setSending(true)
    try {
      let res
      if (file) {
        const fd = new FormData()
        fd.append('file', file)
        if (text.trim()) fd.append('content', text.trim())
        if (recipientId) fd.append('recipientId', recipientId)
        res = await fetch('/api/chat/upload', { method: 'POST', body: fd })
      } else {
        res = await fetch('/api/chat/messages', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ content: text.trim(), ...(recipientId ? { recipientId } : {}) }),
        })
      }
      const data = await res.json()
      if (!res.ok) { toast.error(data.error || 'Failed to send') }
      else {
        setMessages(prev => [...prev, data.message])
        latestIdRef.current = data.message.id
        setText(''); setFile(null); setShowEmoji(false)
        setTimeout(() => scrollToBottom(), 50)
      }
    } catch { toast.error('Network error') }
    setSending(false)
  }

  async function handleDelete(msgId) {
    const msg = messages.find(m => m.id === msgId)
    if (msg && !canDelete(msg)) { toast.error('Cannot delete messages older than 10 minutes'); return }
    try {
      const res = await fetch(`/api/chat/messages/${msgId}`, { method: 'DELETE' })
      if (res.ok) setMessages(prev => prev.filter(m => m.id !== msgId))
      else { const d = await res.json(); toast.error(d.error || 'Failed to delete') }
    } catch {}
  }

  function handleKeyDown(e) { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend() } }
  function handleFileSelect(e) {
    const f = e.target.files?.[0]
    if (!f) return
    if (f.size > 10 * 1024 * 1024) { toast.error('File too large (max 10MB)'); return }
    setFile(f); setShowAttachMenu(false)
  }
  function openFilePicker(t) {
    if (t === 'document') docInputRef.current?.click()
    else if (t === 'media') mediaInputRef.current?.click()
    else if (t === 'audio') audioInputRef.current?.click()
  }

  const filteredMembers = members.filter(m => m.name?.toLowerCase().includes(memberSearch.toLowerCase()))
  const onlineCount = members.filter(m => m.isOnline).length
  const lastMsg = messages[messages.length - 1]

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[calc(100vh-10rem)]">
        <div className="h-8 w-8 animate-spin rounded-full border-2" style={{ borderRightColor: 'var(--border-color)', borderBottomColor: 'var(--border-color)', borderLeftColor: 'var(--border-color)', borderTopColor: 'var(--foreground)' }} />
      </div>
    )
  }

  const Outer = hideSidebar ? 'div' : 'div'
  const outerClass = hideSidebar ? 'flex flex-1 h-full overflow-hidden' : 'flex h-[calc(100vh-7rem)] card overflow-hidden'
  return (
    <Outer className={outerClass}>
      {/* ═══ Left Panel — User + Members ═══ */}
      {!hideSidebar && (
      <div className="w-[300px] shrink-0 flex flex-col border-r" style={{ borderColor: 'var(--border-color)' }}>
        {/* Current user */}
        <div className="flex items-center gap-3 px-4 py-3.5" style={{ borderBottom: '1px solid var(--border-color)' }}>
          <Avatar src={user?.profilePicture} name={user?.name} size={40} online={true} />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold truncate" style={{ color: 'var(--foreground)' }}>{user?.name}</p>
            <p className="text-xs" style={{ color: 'var(--gray-500)' }}>{ROLE_LABELS[user?.role] || user?.role}</p>
          </div>
        </div>

        {/* Search */}
        <div className="px-4 py-3">
          <div className="relative">
            <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2" style={{ color: 'var(--gray-400)' }} />
            <input
              type="text"
              placeholder="Search Keyword"
              value={memberSearch}
              onChange={e => setMemberSearch(e.target.value)}
              className="w-full"
              style={{ height: 36, fontSize: 13, padding: '0 12px 0 32px', background: 'transparent', color: 'var(--foreground)', border: '1px solid var(--border-color)', borderRadius: 6, outline: 'none' }}
            />
          </div>
        </div>

        {/* All Messages label */}
        <div className="px-4 pb-2">
          <p className="text-sm font-semibold" style={{ color: 'var(--foreground)' }}>All Messages</p>
        </div>

        {/* Members list */}
        <div className="flex-1 overflow-y-auto">
          {filteredMembers.map(m => {
            const isOnline = m.isOnline
            const memberLastMsg = messages.filter(msg => msg.senderId === m.id).slice(-1)[0]
            return (
              <div
                key={m.id}
                className="flex items-center gap-3 px-4 py-3 transition-colors cursor-default"
                style={{ borderBottom: '1px solid var(--border-color)' }}
                onMouseEnter={e => e.currentTarget.style.background = 'var(--background)'}
                onMouseLeave={e => e.currentTarget.style.background = ''}
              >
                <Avatar src={m.profilePicture} name={m.name} size={36} online={isOnline} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-medium truncate" style={{ color: 'var(--foreground)' }}>{m.name}</p>
                    {memberLastMsg && (
                      <span className="text-[11px] shrink-0 ml-2" style={{ color: 'var(--gray-500)' }}>
                        {formatTime(memberLastMsg.createdAt)}
                      </span>
                    )}
                  </div>
                  <p className="text-xs truncate mt-0.5" style={{ color: 'var(--gray-500)' }}>
                    {memberLastMsg?.content ? memberLastMsg.content.slice(0, 30) + (memberLastMsg.content.length > 30 ? '...' : '') : ROLE_LABELS[m.role] || m.role}
                  </p>
                </div>
              </div>
            )
          })}
        </div>
      </div>
      )}

      {/* ═══ Right Panel — Chat ═══ */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Chat header */}
        <div className="flex items-center justify-between px-5 py-3" style={{ borderBottom: '1px solid var(--border-color)' }}>
          <div className="flex items-center gap-3">
            {partner ? (
              <Avatar src={partner.profilePicture} name={partner.name} size={40} />
            ) : chatSettings?.logoUrl ? (
              <img src={chatSettings.logoUrl} alt="" className="rounded-full object-cover" style={{ width: 40, height: 40 }} />
            ) : (
              <div className="flex items-center justify-center rounded-full" style={{ width: 40, height: 40, background: 'var(--primary-light)' }}>
                <Users size={18} style={{ color: 'var(--primary)' }} />
              </div>
            )}
            <div>
              <p className="text-sm font-semibold" style={{ color: 'var(--foreground)' }}>
                {partner ? partner.name : (chatSettings?.name || 'Company Chat')}
              </p>
              <div className="flex items-center gap-1.5">
                {partner ? (
                  <span className="text-xs" style={{ color: 'var(--gray-500)' }}>
                    {ROLE_LABELS[partner.role] || 'Member'}
                  </span>
                ) : (
                  <>
                    <span className="rounded-full" style={{ width: 6, height: 6, background: '#1ABE17' }} />
                    <span className="text-xs" style={{ color: 'var(--gray-500)' }}>{onlineCount} Online</span>
                  </>
                )}
              </div>
            </div>
          </div>
          {!partner && (
            <div className="flex items-center gap-2">
              {isAdmin(user) && (
                <button
                  onClick={() => setShowSettings(true)}
                  className="flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors"
                  style={{ borderColor: 'var(--border-color)', color: 'var(--gray-500)' }}
                  onMouseEnter={e => { e.currentTarget.style.background = 'var(--primary-light)'; e.currentTarget.style.color = 'var(--primary)'; e.currentTarget.style.borderColor = 'var(--primary)' }}
                  onMouseLeave={e => { e.currentTarget.style.background = ''; e.currentTarget.style.color = 'var(--gray-500)'; e.currentTarget.style.borderColor = 'var(--border-color)' }}
                  title="Edit group"
                >
                  <Pencil size={12} /> Edit
                </button>
              )}
              <span className="text-xs px-2 py-1 rounded-full" style={{ background: 'var(--background)', color: 'var(--gray-500)' }}>
                {members.length} members
              </span>
            </div>
          )}
        </div>

        {/* Messages area */}
        <div ref={containerRef} className="flex-1 overflow-y-auto px-5 py-4 space-y-1" style={{ background: 'var(--background)' }}>
          {hasOlder && (
            <div className="flex justify-center py-2">
              <button onClick={loadOlder} disabled={loadingOlder} className="rounded-full px-4 py-1.5 text-xs font-medium transition-colors" style={{ background: 'var(--card-bg)', color: 'var(--gray-500)', border: '1px solid var(--border-color)' }}>
                {loadingOlder ? 'Loading...' : 'Load older messages'}
              </button>
            </div>
          )}

          {messages.map((msg, idx) => {
            const isOwn = msg.senderId === user?.id
            const prevMsg = messages[idx - 1]
            const showDate = !prevMsg || !isSameDay(prevMsg.createdAt, msg.createdAt)
            const showSender = !isOwn && (!prevMsg || prevMsg.senderId !== msg.senderId || showDate)
            const deletable = (isOwn || isAdmin(user)) && canDelete(msg)
            const seenUsers = (msg.seenBy || []).filter(s => s.userId !== msg.senderId)

            return (
              <div key={msg.id}>
                {showDate && (
                  <div className="flex justify-center py-3">
                    <span className="rounded-full px-3 py-1 text-[10px] font-medium shadow-sm" style={{ background: 'var(--card-bg)', color: 'var(--gray-500)', border: '1px solid var(--border-color)' }}>
                      {formatDateSeparator(msg.createdAt)}
                    </span>
                  </div>
                )}

                <div className={`flex ${isOwn ? 'justify-end' : 'justify-start'} ${showSender && !isOwn ? 'mt-4' : 'mt-1'} group`}>
                  <div className={`flex gap-2.5 max-w-[65%] ${isOwn ? 'flex-row-reverse' : ''}`}>
                    {/* Avatar */}
                    {!isOwn && showSender ? (
                      <Avatar src={msg.sender?.profilePicture} name={msg.sender?.name} size={32} online={true} />
                    ) : !isOwn ? <div className="w-8 shrink-0" /> : null}
                    {isOwn && showSender ? (
                      <Avatar src={user?.profilePicture} name={user?.name} size={32} />
                    ) : isOwn && (!prevMsg || prevMsg.senderId !== msg.senderId || showDate) ? (
                      <Avatar src={user?.profilePicture} name={user?.name} size={32} />
                    ) : isOwn ? <div className="w-8 shrink-0" /> : null}

                    <div className="min-w-0">
                      {/* Sender name + time */}
                      {showSender && (
                        <div className={`flex items-center gap-2 mb-1 ${isOwn ? 'justify-end' : ''}`}>
                          {isOwn && <span className="text-[11px]" style={{ color: 'var(--gray-500)' }}>{formatTime(msg.createdAt)}</span>}
                          <span className="text-xs font-semibold" style={{ color: 'var(--foreground)' }}>
                            {isOwn ? 'You' : msg.sender?.name}
                          </span>
                          {!isOwn && (
                            <>
                              <span className="text-[10px] rounded-full" style={{ color: 'var(--gray-400)' }}>•</span>
                              <span className="text-[11px]" style={{ color: 'var(--gray-500)' }}>{formatTime(msg.createdAt)}</span>
                            </>
                          )}
                        </div>
                      )}

                      {/* Bubble */}
                      <div className={`relative rounded-lg px-3.5 py-2.5 ${
                        isOwn
                          ? 'rounded-tr-none'
                          : 'rounded-tl-none'
                      }`} style={{
                        background: isOwn ? '#FEF9C3' : 'var(--card-bg)',
                        border: isOwn ? '1px solid #FDE68A' : '1px solid var(--border-color)',
                      }}>
                        {/* File */}
                        {msg.fileUrl && (
                          <div className="mb-1.5">
                            {isImage(msg.fileType) ? (
                              <a href={msg.fileUrl} target="_blank" rel="noopener noreferrer">
                                <img src={msg.fileUrl} alt={msg.fileName || 'Image'} className="rounded-lg max-h-52 max-w-full object-cover cursor-pointer hover:opacity-90" />
                              </a>
                            ) : isVideo(msg.fileType) ? (
                              <video controls className="rounded-lg max-h-52 max-w-full" preload="metadata"><source src={msg.fileUrl} type={msg.fileType} /></video>
                            ) : isAudio(msg.fileType) ? (
                              <audio controls className="w-full max-w-[240px]" preload="metadata"><source src={msg.fileUrl} type={msg.fileType} /></audio>
                            ) : (
                              <a href={msg.fileUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 rounded-lg p-2.5 hover:opacity-80 transition-opacity" style={{ background: 'var(--background)' }}>
                                <FileText size={20} className="text-blue-500 shrink-0" />
                                <div className="min-w-0 flex-1">
                                  <p className="text-xs font-medium truncate">{msg.fileName || 'File'}</p>
                                  <p className="text-[10px]" style={{ color: 'var(--gray-500)' }}>{msg.fileType?.split('/').pop()?.toUpperCase()}</p>
                                </div>
                                <Download size={14} style={{ color: 'var(--gray-500)' }} />
                              </a>
                            )}
                          </div>
                        )}

                        {msg.content && <p className="text-sm whitespace-pre-wrap break-words" style={{ color: 'var(--foreground)' }}>{msg.content}</p>}

                        {/* Footer */}
                        <div className={`flex items-center gap-1.5 mt-1 ${isOwn ? 'justify-end' : ''}`}>
                          {!showSender && <span className="text-[10px]" style={{ color: 'var(--gray-500)' }}>{formatTime(msg.createdAt)}</span>}
                          {isOwn && seenUsers.length > 0 && (
                            <div className="relative">
                              <button onClick={() => setSeenPopup(seenPopup === msg.id ? null : msg.id)} className="flex items-center gap-0.5" style={{ color: '#1ABE17' }} title={`Seen by ${seenUsers.length}`}>
                                <Eye size={10} />
                                <span className="text-[9px] font-medium">{seenUsers.length}</span>
                              </button>
                              {seenPopup === msg.id && (
                                <div className="absolute bottom-full right-0 mb-1 w-36 rounded-lg shadow-lg z-10 p-2" style={{ background: 'var(--card-bg)', border: '1px solid var(--border-color)' }}>
                                  <p className="text-[10px] font-semibold mb-1" style={{ color: 'var(--gray-500)' }}>Seen by</p>
                                  <div className="space-y-1 max-h-32 overflow-y-auto">
                                    {seenUsers.map(s => (
                                      <div key={s.userId} className="flex items-center gap-1.5">
                                        <Avatar src={s.user?.profilePicture} name={s.user?.name} size={16} />
                                        <span className="text-[10px] truncate" style={{ color: 'var(--foreground)' }}>{s.user?.name}</span>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              )}
                            </div>
                          )}
                          {deletable && (
                            <button onClick={() => handleDelete(msg.id)} className="opacity-0 group-hover:opacity-100 transition-opacity rounded p-0.5 hover:text-red-500" style={{ color: 'var(--gray-400)' }} title="Delete">
                              <Trash2 size={11} />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )
          })}

          {messages.length === 0 && (
            <div className="flex flex-col items-center justify-center h-full" style={{ color: 'var(--gray-500)' }}>
              <p className="text-sm">No messages yet</p>
              <p className="text-xs mt-1">Start the conversation!</p>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* File preview */}
        {file && (
          <div className="flex items-center gap-2 px-5 py-2" style={{ borderTop: '1px solid var(--border-color)', background: 'var(--background)' }}>
            <div className="flex items-center gap-2 rounded-lg px-3 py-1.5 min-w-0" style={{ background: 'var(--card-bg)', border: '1px solid var(--border-color)' }}>
              {file.type?.startsWith('image/') || file.type?.startsWith('video/') ? <ImageIcon size={14} className="text-green-500 shrink-0" /> : file.type?.startsWith('audio/') ? <Headphones size={14} className="text-orange-500 shrink-0" /> : <FileText size={14} className="text-blue-500 shrink-0" />}
              <span className="text-xs truncate" style={{ color: 'var(--gray-500)' }}>{file.name}</span>
              <span className="text-[10px] shrink-0" style={{ color: 'var(--gray-500)' }}>({(file.size / 1024).toFixed(0)} KB)</span>
            </div>
            <button onClick={() => setFile(null)} className="rounded p-1 hover:text-red-500" style={{ color: 'var(--gray-500)' }}><X size={14} /></button>
          </div>
        )}

        {/* Emoji picker */}
        {showEmoji && (
          <div ref={emojiRef} className="px-5 py-2" style={{ borderTop: '1px solid var(--border-color)', background: 'var(--background)' }}>
            <div className="grid grid-cols-10 gap-1 max-h-36 overflow-y-auto">
              {EMOJI_LIST.map((emoji, i) => (
                <button key={i} onClick={() => { setText(p => p + emoji) }} className="flex items-center justify-center h-8 w-8 rounded-lg text-lg transition-colors" style={{ ':hover': { background: 'var(--gray-100)' } }}
                  onMouseEnter={e => e.currentTarget.style.background = 'var(--gray-100)'}
                  onMouseLeave={e => e.currentTarget.style.background = ''}
                >{emoji}</button>
              ))}
            </div>
          </div>
        )}

        {/* Hidden inputs */}
        <input ref={docInputRef} type="file" className="hidden" accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv,.zip,.rar" onChange={handleFileSelect} />
        <input ref={mediaInputRef} type="file" className="hidden" accept="image/*,video/*" onChange={handleFileSelect} />
        <input ref={audioInputRef} type="file" className="hidden" accept="audio/*" onChange={handleFileSelect} />

        {/* Input bar */}
        <div className="flex items-center gap-2 px-5 py-3" style={{ borderTop: '1px solid var(--border-color)' }}>
          <input
            value={text}
            onChange={e => setText(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Type Something..."
            className="flex-1 text-sm outline-none"
            style={{ height: 40, padding: '0 12px', background: 'transparent', color: 'var(--foreground)', border: 'none' }}
          />

          {/* Action icons */}
          <div className="flex items-center gap-1 shrink-0">
            {/* Emoji */}
            <button onClick={() => { setShowEmoji(v => !v); setShowAttachMenu(false) }} className="flex items-center justify-center rounded-md p-2 transition-colors" style={{ color: showEmoji ? 'var(--primary)' : 'var(--gray-500)' }}
              onMouseEnter={e => { if (!showEmoji) e.currentTarget.style.color = 'var(--foreground)' }}
              onMouseLeave={e => { if (!showEmoji) e.currentTarget.style.color = 'var(--gray-500)' }}
            >
              <Smile size={18} />
            </button>

            {/* More (attach menu) */}
            <div className="relative" ref={attachMenuRef}>
              <button onClick={() => { setShowAttachMenu(v => !v); setShowEmoji(false) }} className="flex items-center justify-center rounded-md p-2 transition-colors" style={{ color: 'var(--gray-500)' }}
                onMouseEnter={e => e.currentTarget.style.color = 'var(--foreground)'}
                onMouseLeave={e => e.currentTarget.style.color = 'var(--gray-500)'}
              >
                <MoreVertical size={18} />
              </button>
              {showAttachMenu && (
                <div className="absolute bottom-full right-0 mb-2 w-44 rounded-lg py-1 shadow-lg z-20" style={{ background: 'var(--card-bg)', border: '1px solid var(--border-color)' }}>
                  <button onClick={() => openFilePicker('media')} className="flex items-center gap-2.5 w-full px-4 py-2 text-sm transition-colors" style={{ color: 'var(--foreground)' }}
                    onMouseEnter={e => e.currentTarget.style.background = 'var(--background)'}
                    onMouseLeave={e => e.currentTarget.style.background = ''}
                  ><FileImage size={15} style={{ color: 'var(--gray-500)' }} /> Gallery</button>
                  <button onClick={() => openFilePicker('audio')} className="flex items-center gap-2.5 w-full px-4 py-2 text-sm transition-colors" style={{ color: 'var(--foreground)' }}
                    onMouseEnter={e => e.currentTarget.style.background = 'var(--background)'}
                    onMouseLeave={e => e.currentTarget.style.background = ''}
                  ><Headphones size={15} style={{ color: 'var(--gray-500)' }} /> Audio</button>
                  <button onClick={() => openFilePicker('document')} className="flex items-center gap-2.5 w-full px-4 py-2 text-sm transition-colors" style={{ color: 'var(--foreground)' }}
                    onMouseEnter={e => e.currentTarget.style.background = 'var(--background)'}
                    onMouseLeave={e => e.currentTarget.style.background = ''}
                  ><FileText size={15} style={{ color: 'var(--gray-500)' }} /> Document</button>
                </div>
              )}
            </div>

            {/* Send */}
            <button
              onClick={handleSend}
              disabled={sending || (!text.trim() && !file)}
              className="flex items-center justify-center rounded-md text-white transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
              style={{ width: 40, height: 40, background: 'var(--primary)' }}
            >
              {sending ? (
                <div className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
              ) : (
                <SendHorizontal size={18} />
              )}
            </button>
          </div>
        </div>
      </div>

      {showSettings && (
        <ChatSettingsModal
          settings={chatSettings}
          onClose={() => setShowSettings(false)}
          onSaved={(updated) => { setChatSettings(updated); setShowSettings(false) }}
        />
      )}
    </Outer>
  )
}
