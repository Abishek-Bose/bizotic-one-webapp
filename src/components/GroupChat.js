'use client'

import { useState, useEffect, useRef } from 'react'
import { SendHorizontal, Plus, X, FileText, Download, Trash2, Image as ImageIcon, Smile, Eye, FileImage, Headphones, Film } from 'lucide-react'
import { useToast } from '@/components/Toast'

const ROLE_COLORS = {
  admin: 'text-purple-600 dark:text-purple-400',
  bdm: 'text-blue-600 dark:text-blue-400',
  team_leader: 'text-emerald-600 dark:text-emerald-400',
  team_member: 'text-[var(--gray-500)]',
}
const ROLE_LABELS = { admin: 'Admin', bdm: 'BDM', team_leader: 'Leader', team_member: 'Member' }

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

function isImage(fileType) { return fileType?.startsWith('image/') }
function isVideo(fileType) { return fileType?.startsWith('video/') }
function isAudio(fileType) { return fileType?.startsWith('audio/') }

function formatTime(dt) {
  return new Date(dt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true })
}

function formatDateSeparator(dt) {
  const d = new Date(dt)
  const today = new Date()
  const yesterday = new Date()
  yesterday.setDate(today.getDate() - 1)
  if (d.toDateString() === today.toDateString()) return 'Today'
  if (d.toDateString() === yesterday.toDateString()) return 'Yesterday'
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
}

function isSameDay(a, b) { return new Date(a).toDateString() === new Date(b).toDateString() }

function canDelete(msg) {
  return Date.now() - new Date(msg.createdAt).getTime() < DELETE_WINDOW_MS
}

export default function GroupChat() {
  const [messages, setMessages] = useState([])
  const [text, setText] = useState('')
  const [file, setFile] = useState(null)
  const [sending, setSending] = useState(false)
  const [loading, setLoading] = useState(true)
  const [loadingOlder, setLoadingOlder] = useState(false)
  const [hasOlder, setHasOlder] = useState(true)
  const [user, setUser] = useState(null)
  const [showEmoji, setShowEmoji] = useState(false)
  const [showAttachMenu, setShowAttachMenu] = useState(false)
  const [seenPopup, setSeenPopup] = useState(null)
  const messagesEndRef = useRef(null)
  const containerRef = useRef(null)
  const latestIdRef = useRef(null)
  const fileInputRef = useRef(null)
  const emojiRef = useRef(null)
  const attachMenuRef = useRef(null)
  const docInputRef = useRef(null)
  const mediaInputRef = useRef(null)
  const audioInputRef = useRef(null)
  const toast = useToast()

  useEffect(() => {
    fetch('/api/auth/me').then(r => r.json()).then(d => setUser(d.user)).catch(() => {})
  }, [])

  // Initial load
  useEffect(() => {
    fetch('/api/chat/messages?limit=50')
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

  // Poll every 3s
  useEffect(() => {
    const interval = setInterval(async () => {
      if (!latestIdRef.current) return
      try {
        const res = await fetch(`/api/chat/messages?after=${latestIdRef.current}&limit=50`)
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
      } catch { /* ignore */ }
    }, 3000)
    return () => clearInterval(interval)
  }, [])

  // Mark messages as seen when they appear
  useEffect(() => {
    if (!user || messages.length === 0) return
    const unseenIds = messages
      .filter(m => m.senderId !== user.id && !(m.seenBy || []).some(s => s.userId === user.id))
      .map(m => m.id)
    if (unseenIds.length === 0) return

    fetch('/api/chat/seen', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messageIds: unseenIds }),
    }).then(() => {
      // Update local state
      setMessages(prev => prev.map(m => {
        if (unseenIds.includes(m.id)) {
          return { ...m, seenBy: [...(m.seenBy || []), { userId: user.id, user: { id: user.id, name: user.name, profilePicture: user.profilePicture } }] }
        }
        return m
      }))
    }).catch(() => {})
  }, [messages, user])

  // Close emoji on outside click
  useEffect(() => {
    function handleClick(e) {
      if (emojiRef.current && !emojiRef.current.contains(e.target)) setShowEmoji(false)
    }
    if (showEmoji) document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [showEmoji])

  // Close attach menu on outside click
  useEffect(() => {
    function handleClick(e) {
      if (attachMenuRef.current && !attachMenuRef.current.contains(e.target)) setShowAttachMenu(false)
    }
    if (showAttachMenu) document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [showAttachMenu])

  function scrollToBottom() {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  async function loadOlder() {
    if (!hasOlder || loadingOlder || messages.length === 0) return
    setLoadingOlder(true)
    try {
      const res = await fetch(`/api/chat/messages?before=${messages[0].id}&limit=50`)
      const data = await res.json()
      const older = data.messages || []
      if (older.length < 50) setHasOlder(false)
      if (older.length > 0) setMessages(prev => [...older, ...prev])
    } catch { /* ignore */ }
    setLoadingOlder(false)
  }

  async function handleSend() {
    if (sending) return
    if (!text.trim() && !file) return

    setSending(true)
    try {
      let res
      if (file) {
        const formData = new FormData()
        formData.append('file', file)
        if (text.trim()) formData.append('content', text.trim())
        res = await fetch('/api/chat/upload', { method: 'POST', body: formData })
      } else {
        res = await fetch('/api/chat/messages', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ content: text.trim() }),
        })
      }

      const data = await res.json()
      if (!res.ok) {
        toast.error(data.error || 'Failed to send')
      } else {
        setMessages(prev => [...prev, data.message])
        latestIdRef.current = data.message.id
        setText('')
        setFile(null)
        setShowEmoji(false)
        if (fileInputRef.current) fileInputRef.current.value = ''
        setTimeout(() => scrollToBottom(), 50)
      }
    } catch {
      toast.error('Network error')
    }
    setSending(false)
  }

  async function handleDelete(msgId) {
    const msg = messages.find(m => m.id === msgId)
    if (msg && !canDelete(msg)) {
      toast.error('Cannot delete messages older than 10 minutes')
      return
    }
    try {
      const res = await fetch(`/api/chat/messages/${msgId}`, { method: 'DELETE' })
      if (res.ok) {
        setMessages(prev => prev.filter(m => m.id !== msgId))
      } else {
        const data = await res.json()
        toast.error(data.error || 'Failed to delete')
      }
    } catch { /* ignore */ }
  }

  function handleKeyDown(e) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  function handleFileSelect(e) {
    const f = e.target.files?.[0]
    if (!f) return
    if (f.size > 10 * 1024 * 1024) { toast.error('File too large (max 10MB)'); return }
    setFile(f)
    setShowAttachMenu(false)
  }

  function openFilePicker(type) {
    if (type === 'document') docInputRef.current?.click()
    else if (type === 'media') mediaInputRef.current?.click()
    else if (type === 'audio') audioInputRef.current?.click()
  }

  function insertEmoji(emoji) {
    setText(prev => prev + emoji)
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[calc(100vh-10rem)]">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-[var(--card-border)] border-t-[var(--foreground)] dark:border-[var(--card-border)] dark:border-t-zinc-100" />
      </div>
    )
  }

  return (
    <div className="flex flex-col h-[calc(100vh-7rem)] card overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--card-border)] bg-[var(--background)]/50">
        <div>
          <h2 className="text-sm font-bold text-[var(--foreground)]">Company Chat</h2>
          <p className="text-xs text-[var(--gray-500)]">Everyone in the organization</p>
        </div>
      </div>

      {/* Messages */}
      <div
        ref={containerRef}
        className="flex-1 overflow-y-auto px-4 py-3 space-y-1"
        style={{ backgroundImage: 'radial-gradient(circle at 1px 1px, rgba(0,0,0,0.03) 1px, transparent 0)', backgroundSize: '20px 20px' }}
      >
        {hasOlder && (
          <div className="flex justify-center py-2">
            <button onClick={loadOlder} disabled={loadingOlder} className="rounded-full bg-[var(--background)] px-4 py-1.5 text-xs font-medium text-[var(--gray-500)] hover:bg-[var(--gray-100)] dark:hover:bg-[var(--primary-light)] disabled:opacity-50">
              {loadingOlder ? 'Loading...' : 'Load older messages'}
            </button>
          </div>
        )}

        {messages.map((msg, idx) => {
          const isOwn = msg.senderId === user?.id
          const prevMsg = messages[idx - 1]
          const showDate = !prevMsg || !isSameDay(prevMsg.createdAt, msg.createdAt)
          const showSender = !isOwn && (!prevMsg || prevMsg.senderId !== msg.senderId || showDate)
          const deletable = (isOwn || user?.role === 'admin') && canDelete(msg)
          const seenUsers = (msg.seenBy || []).filter(s => s.userId !== msg.senderId)

          return (
            <div key={msg.id}>
              {showDate && (
                <div className="flex justify-center py-3">
                  <span className="rounded-full bg-[var(--gray-100)]/80 dark:bg-[var(--background)]/80 px-3 py-1 text-[10px] font-medium text-[var(--gray-500)] shadow-sm">
                    {formatDateSeparator(msg.createdAt)}
                  </span>
                </div>
              )}

              <div className={`flex ${isOwn ? 'justify-end' : 'justify-start'} ${showSender && !isOwn ? 'mt-3' : 'mt-0.5'} group`}>
                <div className={`flex gap-2 max-w-[75%] ${isOwn ? 'flex-row-reverse' : ''}`}>
                  {!isOwn && showSender ? (
                    <div className="flex-shrink-0 mt-1">
                      {msg.sender?.profilePicture ? (
                        <img src={msg.sender.profilePicture} alt="" className="h-7 w-7 rounded-full object-cover" />
                      ) : (
                        <div className="flex h-7 w-7 items-center justify-center rounded-full bg-[var(--background)] text-[10px] font-bold text-[var(--gray-500)] dark:text-[var(--foreground)]">
                          {msg.sender?.name?.charAt(0)?.toUpperCase()}
                        </div>
                      )}
                    </div>
                  ) : !isOwn ? <div className="w-7 flex-shrink-0" /> : null}

                  <div className="min-w-0">
                    {showSender && !isOwn && (
                      <div className="flex items-baseline gap-1.5 mb-0.5 px-1">
                        <span className={`text-xs font-semibold ${ROLE_COLORS[msg.sender?.role] || 'text-[var(--gray-500)]'}`}>{msg.sender?.name}</span>
                        <span className="text-[9px] text-[var(--gray-500)]">{ROLE_LABELS[msg.sender?.role] || ''}</span>
                      </div>
                    )}

                    <div className={`relative rounded-2xl px-3 py-2 shadow-sm ${
                      isOwn
                        ? 'bg-emerald-100 dark:bg-emerald-900/40 text-[var(--foreground)] rounded-tr-sm'
                        : 'bg-[var(--card-bg)] text-[var(--foreground)] rounded-tl-sm border border-[var(--card-border)]'
                    }`}>
                      {msg.fileUrl && (
                        <div className="mb-1.5">
                          {isImage(msg.fileType) ? (
                            <a href={msg.fileUrl} target="_blank" rel="noopener noreferrer">
                              <img src={msg.fileUrl} alt={msg.fileName || 'Image'} className="rounded-lg max-h-52 max-w-full object-cover cursor-pointer hover:opacity-90" />
                            </a>
                          ) : isVideo(msg.fileType) ? (
                            <video controls className="rounded-lg max-h-52 max-w-full" preload="metadata">
                              <source src={msg.fileUrl} type={msg.fileType} />
                            </video>
                          ) : isAudio(msg.fileType) ? (
                            <audio controls className="w-full max-w-[240px]" preload="metadata">
                              <source src={msg.fileUrl} type={msg.fileType} />
                            </audio>
                          ) : (
                            <a href={msg.fileUrl} target="_blank" rel="noopener noreferrer" className={`flex items-center gap-2 rounded-lg p-2.5 ${isOwn ? 'bg-emerald-200/60 dark:bg-emerald-800/40' : 'bg-[var(--background)] dark:bg-[var(--background)]/50'} hover:opacity-80 transition-opacity`}>
                              <FileText size={20} className="text-blue-500 flex-shrink-0" />
                              <div className="min-w-0 flex-1">
                                <p className="text-xs font-medium truncate">{msg.fileName || 'File'}</p>
                                <p className="text-[10px] text-[var(--gray-500)]">{msg.fileType?.split('/').pop()?.toUpperCase()}</p>
                              </div>
                              <Download size={14} className="text-[var(--gray-500)] flex-shrink-0" />
                            </a>
                          )}
                        </div>
                      )}

                      {msg.content && <p className="text-sm whitespace-pre-wrap break-words">{msg.content}</p>}

                      {/* Footer: time + seen + delete */}
                      <div className={`flex items-center gap-1.5 mt-1 ${isOwn ? 'justify-end' : ''}`}>
                        <span className="text-[10px] text-[var(--gray-500)]">{formatTime(msg.createdAt)}</span>

                        {/* Seen indicator */}
                        {isOwn && seenUsers.length > 0 && (
                          <div className="relative">
                            <button
                              onClick={() => setSeenPopup(seenPopup === msg.id ? null : msg.id)}
                              className="flex items-center gap-0.5 text-blue-500 dark:text-blue-400"
                              title={`Seen by ${seenUsers.length}`}
                            >
                              <Eye size={10} />
                              <span className="text-[9px] font-medium">{seenUsers.length}</span>
                            </button>
                            {seenPopup === msg.id && (
                              <div className="absolute bottom-full right-0 mb-1 w-36 rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] shadow-lg z-10 p-2">
                                <p className="text-[10px] font-semibold text-[var(--gray-500)] mb-1">Seen by</p>
                                <div className="space-y-1 max-h-32 overflow-y-auto">
                                  {seenUsers.map(s => (
                                    <div key={s.userId} className="flex items-center gap-1.5">
                                      {s.user?.profilePicture ? (
                                        <img src={s.user.profilePicture} alt="" className="h-4 w-4 rounded-full object-cover" />
                                      ) : (
                                        <div className="flex h-4 w-4 items-center justify-center rounded-full bg-[var(--background)] text-[7px] font-bold text-[var(--gray-500)]">{s.user?.name?.charAt(0)?.toUpperCase()}</div>
                                      )}
                                      <span className="text-[10px] text-[var(--foreground)] truncate">{s.user?.name}</span>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>
                        )}

                        {/* Delete (only within 10 min) */}
                        {deletable && (
                          <button
                            onClick={() => handleDelete(msg.id)}
                            className="opacity-0 group-hover:opacity-100 transition-opacity rounded p-0.5 text-zinc-300 hover:text-red-500 dark:text-[var(--gray-500)] dark:hover:text-red-400"
                            title="Delete (within 10 min)"
                          >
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
          <div className="flex flex-col items-center justify-center h-full text-[var(--gray-500)]">
            <p className="text-sm">No messages yet</p>
            <p className="text-xs mt-1">Start the conversation!</p>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* File preview */}
      {file && (
        <div className="flex items-center gap-2 px-4 py-2 border-t border-[var(--table-border)] bg-[var(--background)]/50">
          <div className="flex items-center gap-2 rounded-lg bg-[var(--card-bg)] border border-[var(--card-border)] px-3 py-1.5 min-w-0">
            {file.type?.startsWith('image/') || file.type?.startsWith('video/') ? <ImageIcon size={14} className="text-green-500 flex-shrink-0" /> : file.type?.startsWith('audio/') ? <Headphones size={14} className="text-orange-500 flex-shrink-0" /> : <FileText size={14} className="text-blue-500 flex-shrink-0" />}
            <span className="text-xs text-[var(--gray-500)] dark:text-[var(--foreground)] truncate">{file.name}</span>
            <span className="text-[10px] text-[var(--gray-500)] flex-shrink-0">({(file.size / 1024).toFixed(0)} KB)</span>
          </div>
          <button onClick={() => { setFile(null); if (fileInputRef.current) fileInputRef.current.value = '' }} className="rounded p-1 text-[var(--gray-500)] hover:text-red-500">
            <X size={14} />
          </button>
        </div>
      )}

      {/* Emoji picker */}
      {showEmoji && (
        <div ref={emojiRef} className="border-t border-[var(--table-border)] bg-[var(--background)]/50 px-4 py-2">
          <div className="grid grid-cols-10 gap-1 max-h-36 overflow-y-auto">
            {EMOJI_LIST.map((emoji, i) => (
              <button
                key={i}
                onClick={() => insertEmoji(emoji)}
                className="flex items-center justify-center h-8 w-8 rounded-lg hover:bg-[var(--gray-100)] dark:hover:bg-[var(--primary-light)] text-lg transition-colors"
              >
                {emoji}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Hidden file inputs */}
      <input ref={docInputRef} type="file" className="hidden" accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv,.zip,.rar" onChange={handleFileSelect} />
      <input ref={mediaInputRef} type="file" className="hidden" accept="image/*,video/*" onChange={handleFileSelect} />
      <input ref={audioInputRef} type="file" className="hidden" accept="audio/*" onChange={handleFileSelect} />

      {/* Input */}
      <div className="flex items-end gap-2 px-4 py-3 border-t border-[var(--card-border)] bg-[var(--background)]/50">
        {/* Attach menu */}
        <div className="relative flex-shrink-0" ref={attachMenuRef}>
          <button
            onClick={() => { setShowAttachMenu(v => !v); setShowEmoji(false) }}
            className={`rounded-full p-2 transition-all ${showAttachMenu ? 'bg-[var(--background)] text-[var(--foreground)] dark:text-[var(--foreground)] rotate-45' : 'text-[var(--gray-500)] hover:bg-[var(--gray-100)] dark:hover:bg-[var(--primary-light)] hover:text-[var(--gray-500)] dark:hover:text-[var(--foreground)]'}`}
          >
            <Plus size={18} />
          </button>

          {showAttachMenu && (
            <div className="absolute bottom-full left-0 mb-2 w-48 rounded-xl border border-[var(--card-border)] bg-[var(--card-bg)] shadow-lg z-20 py-1.5 overflow-hidden">
              <button onClick={() => openFilePicker('document')} className="flex items-center gap-3 w-full px-4 py-2.5 text-sm text-[var(--foreground)] hover:bg-[var(--primary-light)] transition-colors">
                <div className="flex items-center justify-center w-8 h-8 rounded-full bg-purple-100 dark:bg-purple-900/40">
                  <FileText size={16} className="text-purple-600 dark:text-purple-400" />
                </div>
                Document
              </button>
              <button onClick={() => openFilePicker('media')} className="flex items-center gap-3 w-full px-4 py-2.5 text-sm text-[var(--foreground)] hover:bg-[var(--primary-light)] transition-colors">
                <div className="flex items-center justify-center w-8 h-8 rounded-full bg-blue-100 dark:bg-blue-900/40">
                  <FileImage size={16} className="text-blue-600 dark:text-blue-400" />
                </div>
                Photos & Videos
              </button>
              <button onClick={() => openFilePicker('audio')} className="flex items-center gap-3 w-full px-4 py-2.5 text-sm text-[var(--foreground)] hover:bg-[var(--primary-light)] transition-colors">
                <div className="flex items-center justify-center w-8 h-8 rounded-full bg-orange-100 dark:bg-orange-900/40">
                  <Headphones size={16} className="text-orange-600 dark:text-orange-400" />
                </div>
                Audio
              </button>
            </div>
          )}
        </div>

        <button
          onClick={() => setShowEmoji(v => !v)}
          className={`flex-shrink-0 rounded-full p-2 transition-colors ${showEmoji ? 'bg-[var(--background)] text-[var(--foreground)] dark:text-[var(--foreground)]' : 'text-[var(--gray-500)] hover:bg-[var(--gray-100)] dark:hover:bg-[var(--primary-light)] hover:text-[var(--gray-500)] dark:hover:text-[var(--foreground)]'}`}
        >
          <Smile size={18} />
        </button>

        <textarea
          value={text}
          onChange={e => setText(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Type a message..."
          rows={1}
          className="flex-1 resize-none rounded-2xl border border-[var(--card-border)] bg-[var(--card-bg)] px-4 py-2.5 text-sm text-[var(--foreground)] placeholder-[var(--gray-500)] outline-none focus:border-[var(--primary)] dark:focus:border-[var(--primary)] max-h-32"
          style={{ minHeight: '40px' }}
        />

        <button
          onClick={handleSend}
          disabled={sending || (!text.trim() && !file)}
          className="flex-shrink-0 flex items-center justify-center rounded-full w-10 h-10 bg-emerald-500 text-white hover:bg-emerald-600 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
        >
          {sending ? (
            <div className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
          ) : (
            <SendHorizontal size={18} />
          )}
        </button>
      </div>
    </div>
  )
}
