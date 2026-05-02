'use client'

import { useState, useEffect } from 'react'
import { Search, Star } from 'lucide-react'
import { SkeletonTable } from '@/components/Skeleton'
import Pagination from '@/components/Pagination'

export default function FaqPage() {
  const [faqs, setFaqs] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [total, setTotal] = useState(0)

  async function fetchFaqs() {
    setLoading(true)
    const params = new URLSearchParams()
    if (search) params.set('search', search)
    params.set('page', String(page))
    params.set('limit', '10')
    try {
      const res = await fetch(`/api/faq?${params}`)
      const data = await res.json()
      setFaqs(data.faqs || [])
      setTotalPages(data.totalPages || 1)
      setTotal(data.total || 0)
    } catch {}
    setLoading(false)
  }

  useEffect(() => { fetchFaqs() }, [search, page])

  function formatDate(d) {
    const dt = new Date(d)
    return dt.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' }) +
      ', ' + dt.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true })
  }

  return (
    <div className="p-6">
      <div className="flex items-center gap-2 mb-1">
        <h1 className="text-xl font-bold" style={{ color: 'var(--foreground)' }}>FAQ</h1>
        <span className="text-xs font-semibold px-1.5 py-0.5 rounded" style={{ background: 'var(--success)', color: '#fff', minWidth: 24, textAlign: 'center' }}>{total}</span>
      </div>
      <p className="text-xs mb-5" style={{ color: 'var(--gray-500)' }}>Home &nbsp;&rsaquo;&nbsp; FAQ</p>

      <div className="card p-4">
        <div className="mb-4 relative" style={{ width: 200 }}>
          <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2" style={{ color: 'var(--gray-400)' }} />
          <input type="text" placeholder="Search" value={search} onChange={e => { setSearch(e.target.value); setPage(1) }} className="w-full" style={{ height: 36, fontSize: 13, padding: '0 12px 0 32px', background: 'transparent', color: 'var(--foreground)', border: '1px solid var(--border-color)', borderRadius: 6, outline: 'none' }} />
        </div>

        {loading ? <SkeletonTable rows={6} cols={5} /> : faqs.length === 0 ? (
          <div className="text-center py-12 text-sm" style={{ color: 'var(--gray-500)' }}>No FAQs found.</div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table className="w-full" style={{ minWidth: 800 }}>
              <thead>
                <tr className="table-header">
                  <th style={{ width: 36, padding: '12px 4px' }}></th>
                  <th className="text-left text-xs font-semibold" style={{ padding: '12px 16px', color: 'var(--foreground)' }}>Questions</th>
                  <th className="text-left text-xs font-semibold" style={{ padding: '12px 16px', color: 'var(--foreground)' }}>Category</th>
                  <th className="text-left text-xs font-semibold" style={{ padding: '12px 16px', color: 'var(--foreground)' }}>Answers</th>
                  <th className="text-left text-xs font-semibold" style={{ padding: '12px 16px', color: 'var(--foreground)' }}>Created at</th>
                  <th className="text-left text-xs font-semibold" style={{ padding: '12px 16px', color: 'var(--foreground)' }}>Status</th>
                </tr>
              </thead>
              <tbody>
                {faqs.map(faq => (
                  <tr key={faq.id} className="table-row">
                    <td style={{ padding: '12px 4px' }}><Star size={16} style={{ color: 'var(--gray-300)' }} /></td>
                    <td className="text-sm" style={{ padding: '12px 16px', color: 'var(--foreground)', maxWidth: 280 }}><span className="line-clamp-1">{faq.question}</span></td>
                    <td className="text-sm" style={{ padding: '12px 16px', color: 'var(--gray-500)' }}>{faq.category}</td>
                    <td className="text-sm" style={{ padding: '12px 16px', color: 'var(--gray-500)', maxWidth: 350 }}><span className="line-clamp-1">{faq.answer}</span></td>
                    <td className="text-sm" style={{ padding: '12px 16px', color: 'var(--gray-500)', whiteSpace: 'nowrap' }}>{formatDate(faq.createdAt)}</td>
                    <td style={{ padding: '12px 16px' }}>
                      <span className="text-xs font-medium px-2.5 py-1 rounded-full" style={{ background: faq.status === 'Active' ? 'var(--success)' : 'var(--gray-300)', color: '#fff' }}>{faq.status}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {totalPages > 1 && <div className="mt-4"><Pagination page={page} totalPages={totalPages} onPageChange={setPage} /></div>}
      </div>
    </div>
  )
}
