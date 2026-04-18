import LeadForm from '@/components/leads/LeadForm'
import PageHeader from '@/components/PageHeader'

export default function NewLeadPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumb={['Home', { label: 'Leads', href: '/admin/leads' }, 'New Lead']}
        title="Create Lead"
      />
      <LeadForm />
    </div>
  )
}
