'use client'

import PageHeader from '@/components/PageHeader'
import NotificationMatrix from '@/components/notifications/NotificationMatrix'

// Self-service notification preferences for the calling staff user.
export default function StaffNotificationSettingsPage() {
  return (
    <div className="space-y-6">
      <PageHeader breadcrumb={['Home', 'Settings', 'Notifications']} title="Notification preferences" />
      <p className="text-sm text-[var(--gray-500)]">
        Choose how you receive each kind of alert. Per-event channels you don&apos;t set use the organization default.
      </p>
      <NotificationMatrix
        fetchUrl="/api/notifications/preferences"
        saveUrl="/api/notifications/preferences"
        resetUrl="/api/notifications/preferences"
        audience="staff"
      />
    </div>
  )
}
