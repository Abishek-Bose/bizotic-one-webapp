'use client'

import { createContext, useContext, useState, useCallback, useMemo } from 'react'
import { X, CheckCircle, AlertTriangle, Info, XCircle } from 'lucide-react'

const ToastContext = createContext(null)

const ICONS = {
  success: <CheckCircle size={16} style={{ color: 'var(--success)' }} />,
  error: <XCircle size={16} style={{ color: 'var(--danger)' }} />,
  warning: <AlertTriangle size={16} style={{ color: 'var(--warning)' }} />,
  info: <Info size={16} style={{ color: 'var(--info)' }} />,
}

const BG_STYLES = {
  success: { background: 'var(--success-light)', borderColor: 'var(--success)' },
  error: { background: 'var(--danger-light)', borderColor: 'var(--danger)' },
  warning: { background: 'var(--warning-light)', borderColor: 'var(--warning)' },
  info: { background: 'var(--info-light)', borderColor: 'var(--info)' },
}

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])

  const addToast = useCallback((message, type = 'info', duration = 3000) => {
    const id = Date.now()
    setToasts(prev => [...prev, { id, message, type }])
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id))
    }, duration)
  }, [])

  const removeToast = useCallback((id) => {
    setToasts(prev => prev.filter(t => t.id !== id))
  }, [])

  const toast = useMemo(() => ({
    success: (msg) => addToast(msg, 'success'),
    error: (msg) => addToast(msg, 'error', 5000),
    warning: (msg) => addToast(msg, 'warning'),
    info: (msg) => addToast(msg, 'info'),
  }), [addToast])

  return (
    <ToastContext.Provider value={toast}>
      {children}
      {/* Toast Container */}
      <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2">
        {toasts.map(t => (
          <div
            key={t.id}
            className="flex items-center gap-2 px-4 py-3 animate-slide-in"
            style={{
              ...BG_STYLES[t.type],
              borderWidth: '1px',
              borderStyle: 'solid',
              borderRadius: 'var(--card-radius)',
              boxShadow: 'var(--card-shadow-lg)',
            }}
          >
            {ICONS[t.type]}
            <p className="text-sm" style={{ color: 'var(--foreground)' }}>{t.message}</p>
            <button
              onClick={() => removeToast(t.id)}
              className="ml-2 transition-colors"
              style={{ color: 'var(--gray-500)' }}
              onMouseEnter={e => e.currentTarget.style.color = 'var(--foreground)'}
              onMouseLeave={e => e.currentTarget.style.color = 'var(--gray-500)'}
            >
              <X size={14} />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}

export function useToast() {
  const context = useContext(ToastContext)
  if (!context) throw new Error('useToast must be used within ToastProvider')
  return context
}
