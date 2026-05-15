// Canonical list of Task.category strings used across the CRM.
// Mirrors the sidebar links — these are the exact values stored in Task.category
// and matched against Item.taskCategory for auto-invoice generation.

export const TASK_CATEGORY_GROUPS = [
  {
    label: 'GST',
    options: [
      'GST Registration',
      'GSTR1 Filling',
      'GSTR1(QRMP)',
      'GSTR3B Filling',
      'GSTR3B(QRMP)',
      'GST Composition Filling',
      'GST Suspend',
      'GST Cancel',
      'Form 10',
      'GSTR 9',
      'GSTR 9C',
      'TDS-GST',
      'GST Notice',
    ],
  },
  {
    label: 'Income Tax',
    options: ['ITR1', 'ITR2', 'ITR3', 'ITR4', 'ITR5', 'ITR6', 'ITR7', 'TDS Filling', 'IT Notice', 'IT Other'],
  },
  {
    label: 'MCA',
    options: [
      'Company Incorporation Forms',
      'Annual Filing Forms',
      'LLP Forms',
      'Director & KYC Forms',
      'Event Based Forms',
      'Charge & Loan Related',
      'Share & Capital Related',
      'Closure / Strike Off',
      'DSC',
    ],
  },
  {
    label: 'CA Certificate',
    options: ['NetWorth', 'UDIN', 'Liquidity Certificate', 'Valuation Certificate', 'CA Other'],
  },
  {
    label: 'Audit',
    options: [
      'Statutory Audit',
      'Tax Audit',
      'GST Audit',
      'Internal Audit',
      'Concurrent Audit',
      'Bank Audit',
      'Stock Audit',
      'Audit Other',
    ],
  },
  {
    label: 'Balance Sheet',
    options: [
      'Balance Sheet',
      '1 Year Balance',
      '2 Year Balance',
      '3 Year Balance',
      '4 Year Balance',
      '5 Year Balance',
      '6 Year Balance',
      '7 Year Balance',
      'Balance Sheet Estimated & Projected',
      'CMA Report',
      'Project Report',
      'BS Other',
    ],
  },
  {
    label: 'Other',
    options: ['Other'],
  },
]

export const TASK_CATEGORIES = TASK_CATEGORY_GROUPS.flatMap(g => g.options)
