'use client'

// Structured form fields for MCA sub-category tasks. Same layout (Company,
// CIN, Form dropdown, Status, Filed Date, SRN) across all MCA categories —
// only the Form dropdown options differ per sub-category. The dispatcher
// (`MCA_FORMS_BY_CATEGORY`) picks the right list based on `categoryParam`.
//
// Values flow through `onChange`; the parent reads `values` back and ships
// each field as its own Task column (mcaForm, companyName, cin, mcaStatus,
// mcaSrn). The `mcaFiledAt` date is set server-side when status flips to
// FILLED.

import Select from '@/components/Select'

export const COMPANY_INCORPORATION_FORMS = [
  'SPICe+ (INC-32) – Company registration',
  'eMoA (INC-33) – Electronic Memorandum of Association',
  'eAoA (INC-34) – Electronic Articles of Association',
  'AGILE-PRO-S (INC-35) – GST, EPFO, ESIC, Bank Account, etc.',
  'DIR-3 – DIN application for directors',
]

export const DIRECTOR_KYC_FORMS = [
  'DIR-3 KYC – Director KYC update',
  'DIR-12 – Appointment/Resignation of Director',
  'MBP-1 – Director interest disclosure',
  'ADT-1 – Auditor appointment',
]

export const ANNUAL_FILING_FORMS = [
  'AOC-4 – Financial statement filing',
  'MGT-7 / MGT-7A – Annual return filing',
  'DPT-3 – Deposit/loan return',
  'MSME-1 – Outstanding MSME payments',
  'BEN-2 – Beneficial ownership return',
]

export const CHARGE_LOAN_FORMS = [
  'CHG-1 – Creation/modification of charge',
  'CHG-4 – Satisfaction of charge',
]

export const SHARE_CAPITAL_FORMS = [
  'PAS-3 – Allotment of shares',
  'SH-7 – Change in authorized capital',
  'MGT-14 – Board/shareholder resolution filing',
]

export const LLP_FORMS = [
  'FiLLiP – LLP incorporation',
  'LLP Form 3 – LLP agreement',
  'LLP Form 8 – Statement of accounts & solvency',
  'LLP Form 11 – Annual return',
  'LLP Form 4 – Partner changes',
]

export const CLOSURE_STRIKE_OFF_FORMS = [
  'STK-2 – Company strike off',
  'INC-20A – Commencement of business',
]

export const EVENT_BASED_FORMS = [
  'INC-22 – Change of registered office',
  'INC-24 – Change of company name',
  'ADT-3 – Auditor resignation',
  'CRA-2 – Cost auditor appointment',
]

// Map of MCA sub-categories that use this shared form layout to their
// allowed Form dropdown options. Add an entry here to wire up another
// sub-category — all four task pages pick it up automatically.
export const MCA_FORMS_BY_CATEGORY = {
  'Company Incorporation Forms': COMPANY_INCORPORATION_FORMS,
  'Director & KYC Forms': DIRECTOR_KYC_FORMS,
  'Annual Filing Forms': ANNUAL_FILING_FORMS,
  'Charge & Loan Related': CHARGE_LOAN_FORMS,
  'Share & Capital Related': SHARE_CAPITAL_FORMS,
  'LLP Forms': LLP_FORMS,
  'Closure / Strike Off': CLOSURE_STRIKE_OFF_FORMS,
  'Event Based Forms': EVENT_BASED_FORMS,
}

export function isMcaCategory(categoryParam) {
  return !!categoryParam && categoryParam in MCA_FORMS_BY_CATEGORY
}

export function getMcaForms(categoryParam) {
  return MCA_FORMS_BY_CATEGORY[categoryParam] || []
}

export const MCA_STATUS_OPTIONS = [
  { value: 'PENDING', label: 'Pending' },
  { value: 'FILLED', label: 'Filled' },
]

// Used by the parent to build the payload. Keeps callers honest about which
// keys actually exist (instead of spreading `values` blindly).
export function mcaPayloadFrom(values) {
  if (!values) return {}
  return {
    mcaForm: values.mcaForm || null,
    companyName: values.companyName || null,
    cin: values.cin || null,
    mcaStatus: values.mcaStatus || 'PENDING',
    mcaSrn: values.mcaSrn || null,
  }
}

function formatFiledDate(d) {
  if (!d) return ''
  return new Date(d).toLocaleDateString('en-GB', { timeZone: 'Asia/Kolkata' })
}

export default function CompanyIncorporationFields({ values, onChange, categoryParam }) {
  const {
    companyName = '',
    cin = '',
    mcaForm = '',
    mcaStatus = 'PENDING',
    mcaSrn = '',
    mcaFiledAt = null,
  } = values || {}

  const update = (patch) => onChange({ ...(values || {}), ...patch })
  const formOptions = getMcaForms(categoryParam)

  return (
    <>
      <input
        placeholder="Company Name"
        value={companyName}
        onChange={e => update({ companyName: e.target.value })}
        className="form-input placeholder-[var(--gray-500)] dark:placeholder-[var(--gray-500)]"
      />
      <input
        placeholder="CIN (e.g. U72200KA2020PTC123456)"
        value={cin}
        onChange={e => update({ cin: e.target.value })}
        className="form-input placeholder-[var(--gray-500)] dark:placeholder-[var(--gray-500)]"
      />
      <Select
        value={mcaForm}
        onChange={e => update({ mcaForm: e.target.value })}
        className="form-input sm:col-span-2"
      >
        <option value="">Select Form</option>
        {formOptions.map(f => (
          <option key={f} value={f}>{f}</option>
        ))}
      </Select>
      <Select
        value={mcaStatus}
        onChange={e => update({ mcaStatus: e.target.value })}
        className="form-input"
      >
        {MCA_STATUS_OPTIONS.map(o => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </Select>
      <input
        readOnly
        placeholder="Filing date (auto-set when marked Filled)"
        value={mcaStatus === 'FILLED' ? (formatFiledDate(mcaFiledAt) || 'Will be set on save') : ''}
        className="form-input bg-[var(--background)] text-[var(--gray-500)]"
      />
      <input
        placeholder="SRN No."
        value={mcaSrn}
        onChange={e => update({ mcaSrn: e.target.value })}
        className="form-input placeholder-[var(--gray-500)] dark:placeholder-[var(--gray-500)] sm:col-span-2"
      />
    </>
  )
}
