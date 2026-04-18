import DealForm from '@/components/deals/DealForm'
import PageHeader from '@/components/PageHeader'

export default function NewDealPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumb={['Home', { label: 'Deals', href: '/admin/deals' }, 'New Deal']}
        title="Create Deal"
      />
      <DealForm />
    </div>
  )
}
