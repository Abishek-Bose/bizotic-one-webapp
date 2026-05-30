// Phase 9 — single catalog of every preferable alert event in the app.
// Drives both the settings UI matrix and the notify() dispatcher.
//
// Each entry:
//   label              human-readable name shown in the settings matrix
//   module             grouping in the settings UI
//   audience           'staff' | 'client' — which preference scope owns it
//   defaultChannels    org/catalog default when no preference row exists
//   buildInApp(ctx)    returns { type, title, message, link? } for createNotification
//   sendEmail(args)    optional — wraps an existing src/lib/email.js helper
//   sendWhatsApp(args) optional — for client-audience events, used with sendClientWhatsApp
//
// Transactional sends (auth, OTP, portal invite, trial drip, demo lead,
// signup verification) are NOT in this catalog — they bypass preferences.

import {
  sendTaskAssignedEmail,
  sendStatusChangeEmail,
  sendDeadlineReminderEmail,
  sendProfileRequestEmail,
  sendPortalDocumentShared,
  sendPortalDocumentRequested,
  sendDscExpiryEmail,
} from '@/lib/email'

// ─── STAFF EVENTS ──────────────────────────────────────────

const STAFF = {
  TASK_ASSIGNED: {
    label: 'Task assigned to me',
    module: 'Tasks',
    audience: 'staff',
    defaultChannels: { inApp: true, email: true, whatsapp: false },
    buildInApp: ({ task, actor }) => ({
      type: 'TASK_ASSIGNED',
      title: 'New task assigned',
      message: `${actor?.name || 'Someone'} assigned you "${task.category}" for ${task.client?.clientName || 'a client'}`,
      link: '/leader/tasks',
    }),
    sendEmail: ({ recipient, context }) =>
      sendTaskAssignedEmail({ leaderEmail: recipient.email, leaderName: recipient.name, task: context.task }),
  },
  TASK_STATUS_CHANGED: {
    label: 'Task status changed',
    module: 'Tasks',
    audience: 'staff',
    defaultChannels: { inApp: true, email: true, whatsapp: false },
    buildInApp: ({ task, oldStatus, newStatus }) => ({
      type: 'STATUS_CHANGED',
      title: 'Task status changed',
      message: `${task.category}: ${oldStatus} → ${newStatus}`,
      link: '/admin/tasks',
    }),
    sendEmail: ({ recipient, context }) =>
      sendStatusChangeEmail({
        recipientEmail: recipient.email,
        recipientName: recipient.name,
        task: context.task,
        oldStatus: context.oldStatus,
        newStatus: context.newStatus,
      }),
  },
  TASK_DEADLINE_REMINDER: {
    label: 'Task deadline approaching / overdue',
    module: 'Tasks',
    audience: 'staff',
    defaultChannels: { inApp: false, email: true, whatsapp: false },
    sendEmail: ({ recipient, context }) =>
      sendDeadlineReminderEmail({
        recipientEmail: recipient.email,
        recipientName: recipient.name,
        task: context.task,
        daysLeft: context.daysLeft,
      }),
  },
  DSC_EXPIRY_ALERT: {
    label: 'DSC expiring soon / expired',
    module: 'Tasks',
    audience: 'staff',
    defaultChannels: { inApp: true, email: true, whatsapp: false },
    buildInApp: ({ entry, daysLeft }) => {
      const client = entry?.client?.clientName || 'a client'
      const title = daysLeft <= 0 ? 'DSC expired' : `DSC expiring in ${daysLeft}d`
      const message = daysLeft <= 0
        ? `${client}'s DSC expired on ${entry?.validity ? new Date(entry.validity).toLocaleDateString('en-GB') : '—'}.`
        : `${client}'s DSC expires in ${daysLeft} day${daysLeft === 1 ? '' : 's'}.`
      return { type: 'DSC_EXPIRY', title, message, link: '/app/dsc' }
    },
    sendEmail: ({ recipient, context }) =>
      sendDscExpiryEmail({
        recipientEmail: recipient.email,
        recipientName: recipient.name,
        entries: context.entries || [context.entry],
        daysLeft: context.daysLeft,
      }),
  },
  INVOICE_CREATED: {
    label: 'Invoice created',
    module: 'Billing',
    audience: 'staff',
    defaultChannels: { inApp: true, email: false, whatsapp: false },
    buildInApp: ({ invoice }) => ({
      type: 'INVOICE_CREATED',
      title: 'New invoice created',
      message: `Invoice ${invoice.invoiceNumber} for ₹${invoice.grandTotal?.toLocaleString?.('en-IN') || invoice.grandTotal}`,
      link: `/admin/billing/${invoice.id}`,
    }),
  },
  INVOICE_SENT: {
    label: 'Invoice sent to client',
    module: 'Billing',
    audience: 'staff',
    defaultChannels: { inApp: true, email: false, whatsapp: false },
    buildInApp: ({ invoice }) => ({
      type: 'INVOICE_SENT',
      title: 'Invoice sent',
      message: `Invoice ${invoice.invoiceNumber} emailed to the client`,
      link: `/admin/billing/${invoice.id}`,
    }),
  },
  INVOICE_OVERDUE: {
    label: 'Invoice marked overdue',
    module: 'Billing',
    audience: 'staff',
    defaultChannels: { inApp: true, email: false, whatsapp: false },
    buildInApp: ({ invoice }) => ({
      type: 'INVOICE_OVERDUE',
      title: 'Invoice overdue',
      message: `Invoice ${invoice.invoiceNumber} (${invoice.client?.clientName || 'client'}) is now overdue`,
      link: `/admin/billing/${invoice.id}`,
    }),
  },
  PAYMENT_RECEIVED: {
    label: 'Payment recorded',
    module: 'Billing',
    audience: 'staff',
    defaultChannels: { inApp: true, email: false, whatsapp: false },
    buildInApp: ({ payment }) => ({
      type: 'PAYMENT_RECEIVED',
      title: 'Payment recorded',
      message: `₹${payment.amount?.toLocaleString?.('en-IN') || payment.amount} received`,
      link: '/admin/billing',
    }),
  },
  LEAVE_APPLIED: {
    label: 'Leave request submitted',
    module: 'HR',
    audience: 'staff',
    defaultChannels: { inApp: true, email: false, whatsapp: false },
    buildInApp: ({ request, applicant }) => ({
      type: 'LEAVE_APPLIED',
      title: 'New leave request',
      message: `${applicant?.name || 'A team member'} requested leave`,
      link: '/admin/leave-requests',
    }),
  },
  LEAVE_DECISION: {
    label: 'My leave request approved / rejected',
    module: 'HR',
    audience: 'staff',
    defaultChannels: { inApp: true, email: false, whatsapp: false },
    buildInApp: ({ request, decision }) => ({
      type: decision === 'APPROVED' ? 'LEAVE_APPROVED' : 'LEAVE_REJECTED',
      title: `Leave ${decision.toLowerCase()}`,
      message: `Your leave request was ${decision.toLowerCase()}`,
      link: '/admin/leave-requests',
    }),
  },
  WFH_APPLIED: {
    label: 'WFH request submitted',
    module: 'HR',
    audience: 'staff',
    defaultChannels: { inApp: true, email: false, whatsapp: false },
    buildInApp: ({ applicant }) => ({
      type: 'WFH_APPLIED',
      title: 'New WFH request',
      message: `${applicant?.name || 'A team member'} requested WFH`,
      link: '/admin/wfh-requests',
    }),
  },
  WFH_DECISION: {
    label: 'My WFH request approved / rejected',
    module: 'HR',
    audience: 'staff',
    defaultChannels: { inApp: true, email: false, whatsapp: false },
    buildInApp: ({ decision }) => ({
      type: decision === 'APPROVED' ? 'WFH_APPROVED' : 'WFH_REJECTED',
      title: `WFH ${decision.toLowerCase()}`,
      message: `Your WFH request was ${decision.toLowerCase()}`,
      link: '/admin/wfh-requests',
    }),
  },
  DAILY_REPORT: {
    label: 'Daily report activity (submitted / reviewed / commented)',
    module: 'HR',
    audience: 'staff',
    defaultChannels: { inApp: true, email: false, whatsapp: false },
    buildInApp: ({ title, message }) => ({
      type: 'DAILY_REPORT',
      title: title || 'Daily report',
      message: message || '',
      link: '/admin/reports',
    }),
  },
  PROFILE_REQUEST: {
    label: 'Profile change request',
    module: 'HR',
    audience: 'staff',
    defaultChannels: { inApp: true, email: true, whatsapp: false },
    buildInApp: ({ requester, changes }) => ({
      type: 'PROFILE_REQUEST',
      title: 'New profile change request',
      message: `${requester?.name || 'A user'} requested changes (${changes?.length || 0} items)`,
      link: '/admin/profile-requests',
    }),
    sendEmail: ({ recipient, context }) =>
      sendProfileRequestEmail({
        adminEmail: recipient.email,
        adminName: recipient.name,
        requesterName: context.requester?.name,
        changes: context.changes || [],
      }),
  },
}

// ─── CLIENT EVENTS ─────────────────────────────────────────

const CLIENT = {
  DOCUMENT_SHARED: {
    label: 'A document was shared with me',
    module: 'Documents',
    audience: 'client',
    defaultChannels: { inApp: true, email: true, whatsapp: false },
    sendEmail: ({ recipient, context }) =>
      sendPortalDocumentShared({
        to: recipient.email,
        clientName: context.clientName,
        fileName: context.fileName,
        firmName: context.firmName,
      }),
  },
  DOCUMENT_REQUESTED: {
    label: 'My accountant requested a document',
    module: 'Documents',
    audience: 'client',
    defaultChannels: { inApp: true, email: true, whatsapp: false },
    sendEmail: ({ recipient, context }) =>
      sendPortalDocumentRequested({
        to: recipient.email,
        clientName: context.clientName,
        title: context.title,
        dueDate: context.dueDate,
        firmName: context.firmName,
      }),
  },
  FILING_FILED: {
    label: 'A filing was completed',
    module: 'GST',
    audience: 'client',
    defaultChannels: { inApp: true, email: false, whatsapp: false },
  },
  FILING_OVERDUE: {
    label: 'A filing is overdue',
    module: 'GST',
    audience: 'client',
    defaultChannels: { inApp: true, email: false, whatsapp: false },
  },
  GST_DEADLINE: {
    label: 'GST deadline reminder',
    module: 'GST',
    audience: 'client',
    defaultChannels: { inApp: false, email: false, whatsapp: true },
  },
  PAYMENT_DUE: {
    label: 'Invoice payment due',
    module: 'Billing',
    audience: 'client',
    defaultChannels: { inApp: false, email: false, whatsapp: true },
  },
}

export const EVENTS = { ...STAFF, ...CLIENT }

export function eventsByAudience(audience) {
  return Object.fromEntries(Object.entries(EVENTS).filter(([, e]) => e.audience === audience))
}

export function eventsByModule(audience) {
  const out = {}
  for (const [key, e] of Object.entries(EVENTS)) {
    if (e.audience !== audience) continue
    if (!out[e.module]) out[e.module] = []
    out[e.module].push({ key, ...e })
  }
  return out
}
