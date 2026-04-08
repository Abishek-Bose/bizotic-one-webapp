import LeadForm from '@/components/leads/LeadForm'

export default function NewLeadPage() {
  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs text-[var(--gray-500)]">Home &gt; Leads &gt; New Lead</p>
        <h1 className="mt-1 text-xl font-bold text-[var(--foreground)]">Create Lead</h1>
      </div>
      <LeadForm />
    </div>
  )
}
