import DealForm from '@/components/deals/DealForm'

export default function NewDealPage() {
  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs text-[var(--gray-500)]">Home &gt; Deals &gt; New Deal</p>
        <h1 className="mt-1 text-xl font-bold text-[var(--foreground)]">Create Deal</h1>
      </div>
      <DealForm />
    </div>
  )
}
