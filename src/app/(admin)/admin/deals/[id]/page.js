'use client'

import { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import DealForm from '@/components/deals/DealForm'
import PageHeader from '@/components/PageHeader'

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
      <PageHeader
        breadcrumb={['Home', { label: 'Deals', href: '/admin/deals' }, deal.name]}
        title="Edit Deal"
      />
      <DealForm initial={{
        ...deal,
        expectedCloseDate: deal.expectedCloseDate ? new Date(deal.expectedCloseDate).toISOString() : '',
      }} dealId={deal.id} />
    </div>
  )
}
