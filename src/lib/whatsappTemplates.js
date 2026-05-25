// Reusable WhatsApp message templates, stored per-org as a JSON map on
// WhatsAppSetting.templates. Placeholders ({name}, {form}, {period}, {due},
// {invoice}, {amount}, {firm}) are filled at send time. Per the design, true
// DLT/template approval is provider-side — we store content only.

export const DEFAULT_TEMPLATES = {
  gst_deadline: 'Hi {name}, this is a reminder that your {form} for {period} is due on {due}. — {firm}',
  payment_due: 'Hi {name}, invoice {invoice} for {amount} is overdue. Please arrange payment at your earliest. — {firm}',
}

// Fill {placeholder} tokens from a values map. Unknown tokens are left intact.
export function fillTemplate(template, values = {}) {
  return String(template || '').replace(/\{(\w+)\}/g, (m, key) =>
    values[key] != null ? String(values[key]) : m
  )
}
