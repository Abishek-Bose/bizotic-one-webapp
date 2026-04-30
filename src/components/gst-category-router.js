'use client'

// Shared routing for GST-related task categories. Used by every role's
// tasks page so the same /tasks?category=... URLs render the same UI.

import GstFilingsTable from '@/components/gst-filings/GstFilingsTable'
import GstSuspendTable from '@/components/gst-suspend/GstSuspendTable'
import GstNoticeTable from '@/components/gst-notice/GstNoticeTable'
import GstWorkflowTable from '@/components/gst-workflow/GstWorkflowTable'

// Map our internal filing-type enum → the category label the user clicks in
// the sidebar. Admin uses these to decide whether to render the dedicated
// GstFilingsTable instead of the generic Tasks list.
export const GST_FILING_CATEGORY_MAP = {
  'GSTR1 Filling':           'GSTR1',
  'GSTR1(QRMP)':             'GSTR1_QRMP',
  'GSTR3B Filling':          'GSTR3B',
  'GSTR3B(QRMP)':            'GSTR3B_QRMP',
  'GST Composition Filling': 'GST_COMPOSITION',
  'GSTR 9':                  'GSTR9',
  'GSTR 9C':                 'GSTR9C',
  'TDS-GST':                 'TDS_GST',
}

export const GST_SUSPEND_CATEGORY      = 'GST Suspend'
export const GST_NOTICE_CATEGORY       = 'GST Notice'
export const GST_REGISTRATION_CATEGORY = 'GST Registration'
export const GST_CANCEL_CATEGORY       = 'GST Cancel'
export const FORM_10_CATEGORY          = 'Form 10'

export const GST_REGISTRATION_CONFIG = {
  title: 'GST Registration',
  breadcrumb: ['Home', 'GST', 'Registration'],
  apiBase: '/api/gst-registrations',
  statuses: ['PENDING', 'ARN_GENERATED', 'APPROVED', 'REJECTED', 'CLARIFICATION_SOUGHT'],
  columns: [
    { key: 'clientName', label: 'Client Name', cellClassName: 'font-medium text-[var(--foreground)]' },
    { key: 'firmName', label: 'Firm Name' },
    { key: 'arn', label: 'ARN', cellClassName: 'text-[var(--gray-500)] font-mono text-xs' },
    { key: 'gstNo', label: 'GSTIN', cellClassName: 'text-[var(--gray-500)] font-mono text-xs' },
    { key: 'mobileNo', label: 'Mobile' },
    { key: 'businessType', label: 'Business Type' },
    { key: 'applicationDate', label: 'Applied On', type: 'date' },
    { key: 'approvalDate', label: 'Approved On', type: 'date' },
    { key: 'status', label: 'Status', type: 'status' },
  ],
  fields: [
    { name: 'clientName', label: 'Client Name', required: true, placeholder: 'e.g. Acme Traders' },
    { name: 'firmName', label: 'Firm Name' },
    { name: 'mobileNo', label: 'Mobile No.' },
    { name: 'email', label: 'Email' },
    { name: 'arn', label: 'ARN', mono: true, placeholder: 'AA0000…' },
    { name: 'gstNo', label: 'GSTIN (once approved)', mono: true },
    { name: 'businessType', label: 'Business Type', placeholder: 'Proprietorship / Partnership / Pvt Ltd …' },
    { name: 'state', label: 'State' },
    { name: 'principalPlace', label: 'Principal Place of Business', fullWidth: true },
    { name: 'applicationDate', label: 'Application Date', type: 'date', required: true },
    { name: 'approvalDate', label: 'Approval Date', type: 'date' },
    { name: 'rejectionDate', label: 'Rejection Date', type: 'date' },
    { name: 'status', label: 'Status', type: 'select', required: true,
      options: ['PENDING', 'ARN_GENERATED', 'APPROVED', 'REJECTED', 'CLARIFICATION_SOUGHT'] },
    { name: 'notes', label: 'Notes', type: 'textarea', fullWidth: true },
  ],
}

export const GST_CANCEL_CONFIG = {
  title: 'GST Cancel',
  breadcrumb: ['Home', 'GST', 'Cancel'],
  apiBase: '/api/gst-cancels',
  statuses: ['REQUESTED', 'ARN_GENERATED', 'CANCELLED', 'REJECTED', 'REVOKED'],
  columns: [
    { key: 'clientName', label: 'Client Name', cellClassName: 'font-medium text-[var(--foreground)]' },
    { key: 'firmName', label: 'Firm Name' },
    { key: 'gstNo', label: 'GSTIN', cellClassName: 'text-[var(--gray-500)] font-mono text-xs' },
    { key: 'arn', label: 'Cancel ARN', cellClassName: 'text-[var(--gray-500)] font-mono text-xs' },
    { key: 'requestDate', label: 'Requested On', type: 'date' },
    { key: 'effectiveDate', label: 'Effective On', type: 'date' },
    { key: 'revokedDate', label: 'Revoked On', type: 'date' },
    { key: 'status', label: 'Status', type: 'status' },
  ],
  fields: [
    { name: 'clientName', label: 'Client Name', required: true },
    { name: 'firmName', label: 'Firm Name' },
    { name: 'gstNo', label: 'GSTIN', mono: true, required: false },
    { name: 'mobileNo', label: 'Mobile No.' },
    { name: 'arn', label: 'Cancel ARN', mono: true },
    { name: 'requestDate', label: 'Request Date', type: 'date', required: true },
    { name: 'effectiveDate', label: 'Effective Date', type: 'date' },
    { name: 'revokedDate', label: 'Revoked Date', type: 'date' },
    { name: 'reason', label: 'Reason', fullWidth: true,
      placeholder: 'e.g. Business closed, Voluntary, Non-compliance, …' },
    { name: 'status', label: 'Status', type: 'select', required: true,
      options: ['REQUESTED', 'ARN_GENERATED', 'CANCELLED', 'REJECTED', 'REVOKED'] },
    { name: 'notes', label: 'Notes', type: 'textarea', fullWidth: true },
  ],
}

export const FORM_10_CONFIG = {
  title: 'GST Form 10',
  breadcrumb: ['Home', 'GST', 'Form 10'],
  apiBase: '/api/form10',
  statuses: ['PENDING', 'FILED', 'APPROVED', 'REJECTED'],
  columns: [
    { key: 'clientName', label: 'Client Name', cellClassName: 'font-medium text-[var(--foreground)]' },
    { key: 'firmName', label: 'Firm Name' },
    { key: 'gstNo', label: 'GSTIN', cellClassName: 'text-[var(--gray-500)] font-mono text-xs' },
    { key: 'cancelledOn', label: 'Cancelled On', type: 'date' },
    { key: 'dueDate', label: 'Due Date', type: 'date' },
    { key: 'filedDate', label: 'Filed Date', type: 'date' },
    { key: 'arn', label: 'ARN', cellClassName: 'text-[var(--gray-500)] font-mono text-xs' },
    { key: 'status', label: 'Status', type: 'status' },
  ],
  fields: [
    { name: 'clientName', label: 'Client Name', required: true },
    { name: 'firmName', label: 'Firm Name' },
    { name: 'gstNo', label: 'GSTIN', mono: true },
    { name: 'mobileNo', label: 'Mobile No.' },
    { name: 'cancelledOn', label: 'Cancelled On', type: 'date', required: true },
    { name: 'dueDate', label: 'Due Date', type: 'date', required: true,
      placeholder: '3 months after cancellation' },
    { name: 'filedDate', label: 'Filed Date', type: 'date' },
    { name: 'arn', label: 'ARN', mono: true },
    { name: 'status', label: 'Status', type: 'select', required: true,
      options: ['PENDING', 'FILED', 'APPROVED', 'REJECTED'] },
    { name: 'notes', label: 'Notes', type: 'textarea', fullWidth: true },
  ],
}

export function isGstCategory(category) {
  if (!category) return false
  if (GST_FILING_CATEGORY_MAP[category]) return true
  return [
    GST_SUSPEND_CATEGORY,
    GST_NOTICE_CATEGORY,
    GST_REGISTRATION_CATEGORY,
    GST_CANCEL_CATEGORY,
    FORM_10_CATEGORY,
  ].includes(category)
}

// Renders the right GST table for the given category, or null if the category
// isn't a GST category. Pass readOnly=true for non-admin roles so write
// actions are hidden in the UI (the API still RBAC-gates them).
export default function GstCategoryView({ category, readOnly = false }) {
  const filingType = GST_FILING_CATEGORY_MAP[category]
  if (filingType) {
    return <GstFilingsTable filingType={filingType} title={`${category} Tasks`} readOnly={readOnly} />
  }
  if (category === GST_SUSPEND_CATEGORY) {
    return <GstSuspendTable title="GST Suspend" readOnly={readOnly} />
  }
  if (category === GST_NOTICE_CATEGORY) {
    return <GstNoticeTable title="GST Notice" readOnly={readOnly} />
  }
  if (category === GST_REGISTRATION_CATEGORY) {
    return <GstWorkflowTable config={GST_REGISTRATION_CONFIG} readOnly={readOnly} />
  }
  if (category === GST_CANCEL_CATEGORY) {
    return <GstWorkflowTable config={GST_CANCEL_CONFIG} readOnly={readOnly} />
  }
  if (category === FORM_10_CATEGORY) {
    return <GstWorkflowTable config={FORM_10_CONFIG} readOnly={readOnly} />
  }
  return null
}
