'use client'

import { useState, useEffect } from 'react'
import { Building2 } from 'lucide-react'

export default function TopClients() {
  const [clients, setClients] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch('/api/revenue/by-client')
      .then(r => r.json())
      .then(data => setClients((data.clients || []).slice(0, 5)))
      .finally(() => setLoading(false))
  }, [])

  return (
    <div className="card card-body">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-semibold" style={{ color: 'var(--foreground)' }}>Top Clients</h3>
        <span className="text-xs" style={{ color: 'var(--gray-500)' }}>By Revenue</span>
      </div>

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="flex items-center gap-3">
              <div className="size-9 rounded-md animate-pulse" style={{ background: 'var(--gray-100)' }} />
              <div className="flex-1">
                <div className="h-3 w-28 rounded animate-pulse mb-1" style={{ background: 'var(--gray-100)' }} />
                <div className="h-2.5 w-16 rounded animate-pulse" style={{ background: 'var(--gray-100)' }} />
              </div>
            </div>
          ))}
        </div>
      ) : clients.length === 0 ? (
        <p className="text-sm text-center py-6" style={{ color: 'var(--gray-500)' }}>No clients yet</p>
      ) : (
        <div className="space-y-3">
          {clients.map((c, i) => (
            <div key={c.clientId || c.id || i} className="flex items-center gap-3 rounded-md px-2 py-2 transition-colors" style={{ background: i % 2 === 0 ? 'var(--background)' : 'transparent' }}>
              <div className="flex size-9 items-center justify-center rounded-md shrink-0" style={{ background: ['#2F80ED18', '#1ABE1718', '#FFA20118', '#E41F0718', '#3538CD18'][i] || '#2F80ED18' }}>
                <Building2 size={16} style={{ color: ['#2F80ED', '#1ABE17', '#FFA201', '#E41F07', '#3538CD'][i] || '#2F80ED' }} />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate" style={{ color: 'var(--foreground)' }}>{c.clientName}</p>
                <p className="text-[11px]" style={{ color: 'var(--gray-500)' }}>
                  {c.totalProjects || 0} tasks · {c.bdm?.name || 'Unassigned'}
                </p>
              </div>
              <span className="text-sm font-bold shrink-0" style={{ color: 'var(--foreground)' }}>
                ₹{(c.totalInvoiced || 0).toLocaleString()}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
