// Sprint 5 hardening: lifted out of the two /api/gst-notice route files
// (they had identical inline copies that drifted twice already during the
// SaaS phases). Import from here on either side so adding a new action
// touches one place.
//
// The string values must match the GstNoticeAction enum in schema.prisma.
export const ALLOWED_NOTICE_ACTIONS = [
  'SUBMITTED',
  'REPLY',
  'IS_DEPARTMENT',
  'NOTICE',
  'HEARING',
  'DROP',
  'OTHER',
]
