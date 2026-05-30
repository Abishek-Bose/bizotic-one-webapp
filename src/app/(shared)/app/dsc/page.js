import DscManagementClient from '@/components/dsc/DscManagementClient'

export const metadata = {
  title: 'DSC Management — Bizotic',
}

// /app/dsc — DSC (Digital Signature Certificate) tracker, shared across all
// roles. Per-route permission gating happens inside DscManagementClient via
// useHasPermission('dsc.view' / 'dsc.create' / 'dsc.edit' / 'dsc.delete').
export default function DscPage() {
  return <DscManagementClient />
}
