'use client'

import { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import DealForm from '@/components/deals/DealForm'

export default function EditDealPage() {
  const { id } = useParams()
  const router = useRouter()
  const [deal, setDeal] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch(`/api/deals/${id}`)
      .then(r => r.json())
      .then(d => {
        if (d.deal) setDeal(d.deal)
        else router.replace('/admin/deals')
      })
      .finally(() => setLoading(false))
  }, [id, router])

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-6 w-40 animate-pulse rounded" style={{ background: 'var(--gray-100)' }} />
        <div className="h-96 animate-pulse rounded-lg" style={{ background: 'var(--gray-100)' }} />
      </div>
    )
  }

  if (!deal) return null

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs text-[var(--gray-500)]">Home &gt; Deals &gt; {deal.name}</p>
        <h1 className="mt-1 text-xl font-bold text-[var(--foreground)]">Edit Deal</h1>
      </div>
      <DealForm initial={{
        ...deal,
        expectedCloseDate: deal.expectedCloseDate ? new Date(deal.expectedCloseDate).toISOString() : '',
      }} dealId={deal.id} />
    </div>
  )
}
