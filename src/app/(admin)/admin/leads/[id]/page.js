'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useParams, useRouter } from 'next/navigation'
import { ArrowRightCircle, CheckCircle } from 'lucide-react'
import LeadForm from '@/components/leads/LeadForm'
import ConvertLeadModal from '@/components/leads/ConvertLeadModal'

export default function EditLeadPage() {
  const { id } = useParams()
  const router = useRouter()
  const [lead, setLead] = useState(null)
  const [loading, setLoading] = useState(true)
  const [showConvert, setShowConvert] = useState(false)

  async function load() {
    setLoading(true)
    try {
      const res = await fetch(`/api/leads/${id}`)
      const d = await res.json()
      if (d.lead) setLead(d.lead)
      else router.replace('/admin/leads')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [id])

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-6 w-40 animate-pulse rounded" style={{ background: 'var(--gray-100)' }} />
        <div className="h-96 animate-pulse rounded-lg" style={{ background: 'var(--gray-100)' }} />
      </div>
    )
  }

  if (!lead) return null

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-xs text-[var(--gray-500)]">Home &gt; Leads &gt; {lead.name}</p>
          <h1 className="mt-1 text-xl font-bold text-[var(--foreground)]">Edit Lead</h1>
        </div>
        {lead.status === 'CONVERTED' && lead.convertedToClient ? (
          <div className="flex items-center gap-2 rounded-lg border border-green-200 bg-green-50 px-3 py-2 text-xs text-green-700 dark:border-green-800 dark:bg-green-950 dark:text-green-400">
            <CheckCircle size={14} />
            <span>
              Converted to{' '}
              <Link href={`/admin/clients`} className="font-medium underline">
                {lead.convertedToClient.clientName} ({lead.convertedToClient.clientShortCode})
              </Link>
            </span>
          </div>
        ) : (
          <button
            onClick={() => setShowConvert(true)}
            className="flex items-center gap-2 btn btn-primary"
          >
            <ArrowRightCircle size={16} /> Convert to Client
          </button>
        )}
      </div>

      <LeadForm initial={lead} leadId={lead.id} />

      <ConvertLeadModal
        open={showConvert}
        onClose={() => setShowConvert(false)}
        leadId={lead.id}
        onConverted={() => { load() }}
      />
    </div>
  )
}
