'use client'

import { useState, useEffect, Suspense, useId } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { ArrowLeft, Search, Image, FileText, Plus, CheckCircle2 } from 'lucide-react'
import Link from 'next/link'
import { useToast } from '@/components/Toast'
import LineItemsEditor from '@/components/billing/LineItemsEditor'
import AddClientForm from '@/components/billing/AddClientForm'
import InvoiceAssetUpload from '@/components/billing/InvoiceAssetUpload'
import DateInput from '@/components/DateInput'
import { calcInvoiceTotals } from '@/lib/gst'

const INDIAN_STATES = [
  'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh',
  'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jharkhand', 'Karnataka',
  'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram',
  'Nagaland', 'Odisha', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu',
  'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal',
  'Delhi', 'Jammu and Kashmir', 'Ladakh', 'Puducherry', 'Chandigarh',
  'Andaman and Nicobar Islands', 'Dadra and Nagar Haveli and Daman and Diu', 'Lakshadweep',
]

const GST_TYPES = [
  { value: 'CGST_SGST', label: 'CGST + SGST (Intra-State)' },
  { value: 'IGST', label: 'IGST (Inter-State)' },
  { value: 'EXEMPT', label: 'Tax Exempt' },
]

const DOC_TYPE_CONFIG = {
  SALE_INVOICE: { label: 'Sale Invoice', numberLabel: 'Invoice Number' },
  ESTIMATE: { label: 'Estimate / Quotation', numberLabel: 'Reference Number' },
  PROFORMA: { label: 'Proforma Invoice', numberLabel: 'Proforma Number' },
  SALE_ORDER: { label: 'Sale Order', numberLabel: 'Order Number' },
  DELIVERY_CHALLAN: { label: 'Delivery Challan', numberLabel: 'Challan Number' },
  CREDIT_NOTE: { label: 'Credit Note', numberLabel: 'Credit Note Number' },
}

export default function NewInvoicePage() {
  return <Suspense fallback={<div className="flex items-center justify-center py-20"><div className="size-8 animate-spin rounded-full border-2 border-[var(--card-border)] border-t-[var(--foreground)]" /></div>}><NewInvoiceForm /></Suspense>
}

function NewInvoiceForm() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const toast = useToast()

  const editId = searchParams.get('edit')
  const isEdit = !!editId
  const documentType = searchParams.get('type') || 'SALE_INVOICE'
  const config = DOC_TYPE_CONFIG[documentType] || DOC_TYPE_CONFIG.SALE_INVOICE

  const [form, setForm] = useState({
    paymentMode: 'credit',
    clientId: '',
    clientSearch: '',
    gstType: 'CGST_SGST',
    template: 'modern',
    language: 'en',
    stateOfSupply: '',
    invoiceDate: new Date().toISOString().split('T')[0],
    dueDate: '',
    notes: '',
    imageUrl: '',
    logoUrl: '',
    signatureUrl: '',
    upiQrUrl: '',
    companyName: '',
    companyAddress: '',
    companyGstin: '',
    companyEmail: '',
    companyPhone: '',
    companyState: '',
    companyPan: '',
    bankName: '',
    bankAccountNo: '',
    bankIfsc: '',
    bankBranch: '',
    termsAndConditions: '',
    roundOff: false,
    received: '',
  })

  const [invoiceNumber, setInvoiceNumber] = useState('Loading...')
  const [lineItems, setLineItems] = useState([])
  const [calculatedItems, setCalculatedItems] = useState([])
  // In edit mode we have to load the existing invoice BEFORE mounting the
  // LineItemsEditor — the editor only reads its `items` prop on mount, so
  // mounting it with an empty array and updating later would leave the
  // editor with nothing in it.
  const [loadingEdit, setLoadingEdit] = useState(isEdit)

  const fieldId = useId()
  const [clients, setClients] = useState([])
  const [showClients, setShowClients] = useState(false)
  const [selectedClient, setSelectedClient] = useState(null)
  const [units, setUnits] = useState([])
  const [saving, setSaving] = useState(false)
  const [errors, setErrors] = useState({})
  const [showAddParty, setShowAddParty] = useState(false)
  const [bdms, setBdms] = useState([])
  const [recentClients, setRecentClients] = useState([])
  const [companyProfiles, setCompanyProfiles] = useState([])
  const [selectedProfileId, setSelectedProfileId] = useState('')

  // Fetch invoice number, units, and company settings on mount
  useEffect(() => {
    if (isEdit) {
      // In edit mode the invoice's existing number is the one to show
      // (not a freshly-allocated one), so skip the next-number fetch.
      setInvoiceNumber('Loading...')
    } else {
      fetch(`/api/invoices/next-number?type=${documentType}`)
        .then(r => r.json())
        .then(d => setInvoiceNumber(d.number || 'N/A'))
        .catch(() => setInvoiceNumber('N/A'))
    }

    fetch('/api/items/units')
      .then(r => r.json())
      .then(d => setUnits(d.units || []))
      .catch(() => {})

    fetch('/api/clients?limit=6&picker=true')
      .then(r => r.json())
      .then(d => setRecentClients(d.clients || []))
      .catch(() => {})

    // Skip applying the default company profile in edit mode — the invoice
    // already has its own company snapshot, which we'll populate below.
    fetch('/api/company-settings')
      .then(r => r.json())
      .then(data => {
        const profs = data.profiles || []
        setCompanyProfiles(profs)
        if (!isEdit) {
          const def = profs.find(p => p.isDefault) || profs[0]
          if (def) {
            setSelectedProfileId(def.id)
            applyProfile(def)
          }
        }
      })
      .catch(() => {})
  }, [documentType, isEdit])

  // Edit-mode: fetch the existing invoice and populate the form.
  useEffect(() => {
    if (!isEdit) return
    let cancelled = false
    fetch(`/api/invoices/${editId}`)
      .then(r => {
        if (!r.ok) throw new Error('not ok')
        return r.json()
      })
      .then(({ invoice }) => {
        if (cancelled || !invoice) return
        setInvoiceNumber(invoice.invoiceNumber || 'N/A')
        setSelectedClient(invoice.client || null)
        const isoDate = (d) => d ? new Date(d).toISOString().split('T')[0] : ''
        setForm(prev => ({
          ...prev,
          paymentMode: invoice.paymentMode || 'credit',
          clientId: invoice.clientId || '',
          clientSearch: invoice.client?.clientName || '',
          gstType: invoice.gstType || 'CGST_SGST',
          template: invoice.template || 'modern',
          language: invoice.language || 'en',
          stateOfSupply: invoice.stateOfSupply || '',
          invoiceDate: isoDate(invoice.invoiceDate),
          dueDate: isoDate(invoice.dueDate),
          notes: invoice.notes || '',
          imageUrl: invoice.imageUrl || '',
          logoUrl: invoice.logoUrl || '',
          signatureUrl: invoice.signatureUrl || '',
          upiQrUrl: invoice.upiQrUrl || '',
          companyName: invoice.companyName || '',
          companyAddress: invoice.companyAddress || '',
          companyGstin: invoice.companyGstin || '',
          companyEmail: invoice.companyEmail || '',
          companyPhone: invoice.companyPhone || '',
          companyState: invoice.companyState || '',
          companyPan: invoice.companyPan || '',
          bankName: invoice.bankName || '',
          bankAccountNo: invoice.bankAccountNo || '',
          bankIfsc: invoice.bankIfsc || '',
          bankBranch: invoice.bankBranch || '',
          termsAndConditions: invoice.termsAndConditions || '',
          roundOff: !!invoice.roundOff,
          received: '',
        }))
        // Shape items for LineItemsEditor — it spreads onto an empty row
        // template so missing fields fall back to sensible defaults.
        const rows = (invoice.items || []).map(it => ({
          itemId: it.itemId || null,
          description: it.description || it.item?.name || '',
          hsnCode: it.hsnCode || it.item?.hsnCode || '',
          qty: it.qty,
          unit: it.unit || '',
          rate: it.rate,
          priceWithTax: !!it.priceWithTax,
          discountPercent: it.discountPercent || 0,
          discountAmount: it.discountAmount || 0,
          taxPercent: it.taxPercent || 0,
        }))
        setLineItems(rows)
        setLoadingEdit(false)
      })
      .catch(() => {
        if (cancelled) return
        toast.error('Could not load invoice for editing')
        setLoadingEdit(false)
      })
    return () => { cancelled = true }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editId, isEdit])

  const applyProfile = (cs) => {
    setForm(prev => ({
      ...prev,
      logoUrl: cs.logoUrl || '',
      signatureUrl: cs.signatureUrl || '',
      upiQrUrl: cs.upiQrUrl || '',
      companyName: cs.companyName || '',
      companyAddress: cs.companyAddress || '',
      companyGstin: cs.companyGstin || '',
      companyEmail: cs.companyEmail || '',
      companyPhone: cs.companyPhone || '',
      companyState: cs.companyState || '',
      companyPan: cs.companyPan || '',
      bankName: cs.bankName || '',
      bankAccountNo: cs.bankAccountNo || '',
      bankIfsc: cs.bankIfsc || '',
      bankBranch: cs.bankBranch || '',
      termsAndConditions: cs.termsAndConditions || '',
    }))
  }

  const handleProfileChange = (profileId) => {
    setSelectedProfileId(profileId)
    const p = companyProfiles.find(pr => pr.id === profileId)
    if (p) applyProfile(p)
  }

  const openAddParty = async () => {
    setShowClients(false)
    if (bdms.length === 0) {
      try {
        const res = await fetch('/api/users?role=bdm')
        const data = await res.json()
        setBdms(data.users || [])
      } catch {}
    }
    setShowAddParty(true)
  }

  const handlePartySaved = (client) => {
    selectClient(client)
    setShowAddParty(false)
  }

  const searchClients = async (term) => {
    setForm(prev => ({ ...prev, clientSearch: term, clientId: '' }))
    setSelectedClient(null)
    if (term.length < 2) {
      setClients([])
      setShowClients(false)
      return
    }
    try {
      const res = await fetch(`/api/clients?search=${encodeURIComponent(term)}&limit=8&picker=true`)
      const data = await res.json()
      setClients(data.clients || [])
      setShowClients(true)
    } catch {
      setClients([])
    }
  }

  // Auto-detect IGST vs CGST_SGST by comparing place of supply with company state.
  // Same state → CGST_SGST (intra-state), different → IGST (inter-state).
  const detectGstType = (placeOfSupply, companyState) => {
    if (!placeOfSupply || !companyState) return 'CGST_SGST'
    return placeOfSupply.trim().toLowerCase() === companyState.trim().toLowerCase() ? 'CGST_SGST' : 'IGST'
  }

  const selectClient = (client) => {
    setForm(prev => {
      const stateOfSupply = client.state || prev.stateOfSupply
      return {
        ...prev,
        clientId: client.id,
        clientSearch: client.clientName,
        stateOfSupply,
        gstType: detectGstType(stateOfSupply, prev.companyState),
      }
    })
    setSelectedClient(client)
    setShowClients(false)
    setErrors(prev => ({ ...prev, client: '' }))
  }

  // Calculate totals from line items
  const totals = (() => {
    if (calculatedItems.length === 0) return { subtotal: 0, totalGst: 0, discountTotal: 0, grandTotal: 0, roundOff: 0 }
    const items = calculatedItems.map(i => ({
      rate: parseFloat(i.rate) || 0,
      qty: parseFloat(i.qty) || 0,
      taxPercent: parseFloat(i.taxPercent) || 0,
      priceWithTax: i.priceWithTax || false,
      discountPercent: parseFloat(i.discountPercent) || 0,
      discountAmount: parseFloat(i.discountAmount) || 0,
    }))
    return calcInvoiceTotals(items, form.gstType, form.roundOff)
  })()

  const validate = () => {
    const errs = {}
    if (!form.clientId) errs.client = 'Please select a party'
    if (calculatedItems.length === 0 || calculatedItems.every(i => !i.description && !i.rate)) {
      errs.items = 'Add at least one line item'
    }
    setErrors(errs)
    return Object.keys(errs).length === 0
  }

  const handleSubmit = async (status = 'DRAFT') => {
    if (!validate()) return
    setSaving(true)

    try {
      const receivedAmount = form.received !== '' ? parseFloat(form.received) || 0 : 0

      const body = {
        clientId: form.clientId,
        documentType,
        status,
        gstType: form.gstType,
        template: form.template,
        language: form.language,
        paymentMode: form.paymentMode,
        stateOfSupply: form.stateOfSupply || null,
        invoiceDate: form.invoiceDate,
        dueDate: form.dueDate || null,
        notes: form.notes || null,
        imageUrl: form.imageUrl || null,
        logoUrl: form.logoUrl || null,
        signatureUrl: form.signatureUrl || null,
        upiQrUrl: form.upiQrUrl || null,
        companyName: form.companyName || null,
        companyAddress: form.companyAddress || null,
        companyGstin: form.companyGstin || null,
        companyEmail: form.companyEmail || null,
        companyPhone: form.companyPhone || null,
        companyState: form.companyState || null,
        companyPan: form.companyPan || null,
        bankName: form.bankName || null,
        bankAccountNo: form.bankAccountNo || null,
        bankIfsc: form.bankIfsc || null,
        bankBranch: form.bankBranch || null,
        termsAndConditions: form.termsAndConditions || null,
        roundOff: form.roundOff,
        receivedAmount: receivedAmount > 0 ? receivedAmount : undefined,
        items: calculatedItems.map(i => ({
          itemId: i.itemId || null,
          description: i.description,
          hsnCode: i.hsnCode || null,
          qty: parseFloat(i.qty) || 0,
          unit: i.unit || null,
          rate: parseFloat(i.rate) || 0,
          priceWithTax: i.priceWithTax || false,
          taxPercent: parseFloat(i.taxPercent) || 0,
          name: i.description,
        })),
      }

      // In edit mode use PUT against the existing invoice. We strip
      // receivedAmount — payments are managed via the detail page's
      // Record Payment flow, not by editing the invoice itself.
      const url = isEdit ? `/api/invoices/${editId}` : '/api/invoices'
      const method = isEdit ? 'PUT' : 'POST'
      const payload = isEdit ? (() => { const { receivedAmount, ...rest } = body; return rest })() : body
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })

      const data = await res.json()
      if (!res.ok) {
        toast.error(data.error || (isEdit ? 'Failed to update invoice' : 'Failed to create invoice'))
        return
      }

      toast.success(`${config.label} ${isEdit ? 'updated' : 'created'}`)
      router.push(`/admin/billing/${data.invoice.id}`)
    } catch {
      toast.error('Network error')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link
            href="/admin/billing"
            className="rounded-lg p-2 text-[var(--gray-500)] hover:text-[var(--foreground)] dark:hover:text-[var(--foreground)] hover:bg-[var(--primary-light)]"
          >
            <ArrowLeft size={18} />
          </Link>
          <h1 className="text-lg font-semibold text-[var(--foreground)]">
            {isEdit ? 'Edit' : 'Create'} {config.label}
          </h1>
        </div>
      </div>

      {/* Credit / Cash Toggle */}
      <div className="flex gap-1 rounded-lg bg-[var(--background)] p-1 w-fit">
        {['credit', 'cash'].map(t => (
          <button
            key={t}
            type="button"
            onClick={() => setForm(prev => ({ ...prev, paymentMode: t }))}
            className={`rounded-md px-4 py-1.5 text-sm font-medium transition-colors ${
              form.paymentMode === t
                ? 'bg-white dark:bg-[var(--background)] text-[var(--foreground)] shadow-sm'
                : 'text-[var(--gray-500)] hover:text-[var(--foreground)] dark:hover:text-[var(--foreground)]'
            }`}
          >
            {t.charAt(0).toUpperCase() + t.slice(1)}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left Column — Party Details */}
        <div className={`rounded-xl border p-5 space-y-4 ${selectedClient ? 'border-green-300 dark:border-green-800 bg-[var(--card-bg)]' : 'border-[var(--card-border)] bg-[var(--card-bg)]'}`}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-semibold text-[var(--foreground)]">Party Details</h2>
              {selectedClient && <CheckCircle2 size={16} className="text-green-500" />}
            </div>
            {selectedClient && (
              <button
                type="button"
                onClick={() => { setSelectedClient(null); setForm(prev => ({ ...prev, clientId: '', clientSearch: '' })) }}
                className="cursor-pointer text-xs font-medium text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 transition-colors"
              >
                Change Party
              </button>
            )}
          </div>

          {!selectedClient ? (
            /* Party Search */
            <div className="space-y-3">
              <div className="relative">
                <label className="block text-sm font-medium text-[var(--foreground)] mb-1.5">
                  Party Name <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <input
                    value={form.clientSearch}
                    onChange={e => searchClients(e.target.value)}
                    placeholder="Search party by name or phone"
                    className="w-full rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] pl-8 pr-3 py-2 text-sm text-[var(--foreground)] placeholder-[var(--gray-500)] outline-none focus:border-[var(--primary)] dark:focus:border-[var(--primary)]"
                  />
                  <Search size={14} className="absolute left-2.5 top-2.5 text-[var(--gray-500)]" />
                </div>
                {errors.client && <p className="text-xs text-red-500 mt-1">{errors.client}</p>}

                {showClients && (
                  <div className="absolute z-20 top-full mt-1 w-full rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] shadow-lg max-h-48 overflow-y-auto">
                    {clients.map(c => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => selectClient(c)}
                        className="cursor-pointer w-full text-left px-3 py-2 text-sm hover:bg-[var(--primary-light)]"
                      >
                        <span className="text-[var(--foreground)]">{c.clientName}</span>
                        {c.phone && <span className="text-[var(--gray-500)] text-xs ml-2">{c.phone}</span>}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {recentClients.length > 0 && !form.clientSearch && (
                <div>
                  <p className="text-xs text-[var(--gray-500)] mb-2">Recent Parties</p>
                  <div className="flex flex-wrap gap-2">
                    {recentClients.map(c => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => selectClient(c)}
                        className="cursor-pointer rounded-lg border border-[var(--card-border)] bg-[var(--background)] px-3 py-1.5 text-xs font-medium text-[var(--foreground)] hover:bg-[var(--background)] dark:hover:bg-[var(--primary-light)] hover:border-[var(--card-border)] dark:hover:border-[var(--card-border)] transition-colors"
                      >
                        {c.clientName} <span className="text-[var(--gray-500)] font-mono">{c.clientShortCode}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={openAddParty}
                className="cursor-pointer w-full flex items-center justify-center gap-1.5 rounded-lg border border-dashed border-[var(--card-border)] py-2 text-sm font-medium text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950 hover:border-blue-300 dark:hover:border-blue-700 transition-colors"
              >
                <Plus size={16} /> Add New Party
              </button>
            </div>
          ) : (
            /* Selected Party Full Details */
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <h3 className="text-base font-semibold text-[var(--foreground)]">{selectedClient.clientName}</h3>
                {selectedClient.clientShortCode && <span className="text-xs text-[var(--gray-500)] bg-[var(--background)] px-2 py-0.5 rounded font-mono">{selectedClient.clientShortCode}</span>}
              </div>
              <div className="grid grid-cols-2 gap-x-6 gap-y-2.5 text-sm">
                <div>
                  <p className="text-xs text-[var(--gray-500)]">GSTIN</p>
                  <p className="text-[var(--foreground)]">{selectedClient.gstin || '—'}</p>
                </div>
                <div>
                  <p className="text-xs text-[var(--gray-500)]">Phone</p>
                  <p className="text-[var(--foreground)]">{selectedClient.phone || '—'}</p>
                </div>
                <div>
                  <p className="text-xs text-[var(--gray-500)]">Email</p>
                  <p className="text-[var(--foreground)]">{selectedClient.email || '—'}</p>
                </div>
                <div>
                  <p className="text-xs text-[var(--gray-500)]">State</p>
                  <p className="text-[var(--foreground)]">{selectedClient.state || '—'}</p>
                </div>
                <div className="col-span-2">
                  <p className="text-xs text-[var(--gray-500)]">Billing Address</p>
                  <p className="text-[var(--foreground)]">{selectedClient.billingAddress || '—'}</p>
                </div>
                {selectedClient.bdm && (
                  <div>
                    <p className="text-xs text-[var(--gray-500)]">BDM</p>
                    <p className="text-[var(--foreground)]">{selectedClient.bdm.name}</p>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Right Column — Invoice Details */}
        <div className="card p-5 space-y-4">
          <h2 className="text-sm font-semibold text-[var(--foreground)]">Invoice Details</h2>

          <div className="grid grid-cols-2 gap-4">
            {/* Invoice Number */}
            <div>
              <label htmlFor={`${fieldId}-invoiceNumber`} className="block text-sm font-medium text-[var(--foreground)] mb-1.5">{config.numberLabel}</label>
              <input id={`${fieldId}-invoiceNumber`}
                value={invoiceNumber}
                readOnly
                className="w-full rounded-lg border border-[var(--card-border)] bg-[var(--background)] px-3 py-2 text-sm text-[var(--gray-500)] outline-none"
              />
            </div>

            {/* Invoice Date */}
            <div>
              <label htmlFor={`${fieldId}-invoiceDate`} className="block text-sm font-medium text-[var(--foreground)] mb-1.5">Date</label>
              <DateInput id={`${fieldId}-invoiceDate`}
                value={form.invoiceDate}
                onChange={e => setForm(prev => ({ ...prev, invoiceDate: e.target.value }))}
                className="w-full rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] px-3 py-2 text-sm text-[var(--foreground)] outline-none focus:border-[var(--primary)] dark:focus:border-[var(--primary)]"
              />
            </div>

            {/* State of Supply */}
            <div>
              <label htmlFor={`${fieldId}-stateOfSupply`} className="block text-sm font-medium text-[var(--foreground)] mb-1.5">State of Supply</label>
              <select id={`${fieldId}-stateOfSupply`}
                value={form.stateOfSupply}
                onChange={e => {
                  const stateOfSupply = e.target.value
                  setForm(prev => ({
                    ...prev,
                    stateOfSupply,
                    gstType: detectGstType(stateOfSupply, prev.companyState),
                  }))
                }}
                className="w-full rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] px-3 py-2 text-sm text-[var(--foreground)] outline-none focus:border-[var(--primary)] dark:focus:border-[var(--primary)]"
              >
                <option value="">Select State</option>
                {INDIAN_STATES.map(s => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
              {form.stateOfSupply && form.companyState && (
                <p className="text-[10px] mt-1" style={{ color: 'var(--gray-500)' }}>
                  {form.stateOfSupply.toLowerCase() === form.companyState.toLowerCase()
                    ? `Intra-state → CGST + SGST auto-applied`
                    : `Inter-state (company in ${form.companyState}) → IGST auto-applied`}
                </p>
              )}
            </div>

            {/* GST Type */}
            <div>
              <label htmlFor={`${fieldId}-gstType`} className="block text-sm font-medium text-[var(--foreground)] mb-1.5">GST Type</label>
              <select id={`${fieldId}-gstType`}
                value={form.gstType}
                onChange={e => setForm(prev => ({ ...prev, gstType: e.target.value }))}
                className="w-full rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] px-3 py-2 text-sm text-[var(--foreground)] outline-none focus:border-[var(--primary)] dark:focus:border-[var(--primary)]"
              >
                {GST_TYPES.map(g => (
                  <option key={g.value} value={g.value}>{g.label}</option>
                ))}
              </select>
            </div>

            {/* PDF Template */}
            <div>
              <label htmlFor={`${fieldId}-template`} className="block text-sm font-medium text-[var(--foreground)] mb-1.5">PDF Template</label>
              <select id={`${fieldId}-template`}
                value={form.template}
                onChange={e => setForm(prev => ({ ...prev, template: e.target.value }))}
                className="w-full rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] px-3 py-2 text-sm text-[var(--foreground)] outline-none focus:border-[var(--primary)] dark:focus:border-[var(--primary)]"
              >
                <option value="modern">Modern (A4)</option>
                <option value="classic">Classic Bordered (A4)</option>
                <option value="thermal">Thermal 80mm (POS)</option>
              </select>
            </div>

            {/* Invoice Language */}
            <div>
              <label htmlFor={`${fieldId}-language`} className="block text-sm font-medium text-[var(--foreground)] mb-1.5">Invoice Language</label>
              <select id={`${fieldId}-language`}
                value={form.language}
                onChange={e => setForm(prev => ({ ...prev, language: e.target.value }))}
                className="w-full rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] px-3 py-2 text-sm text-[var(--foreground)] outline-none focus:border-[var(--primary)] dark:focus:border-[var(--primary)]"
              >
                <option value="en">English</option>
                <option value="hi">हिंदी (Hindi)</option>
                <option value="bn">বাংলা (Bengali)</option>
                <option value="ta">தமிழ் (Tamil)</option>
                <option value="gu">ગુજરાતી (Gujarati)</option>
                <option value="mr">मराठी (Marathi)</option>
              </select>
            </div>

            {/* Due Date */}
            {documentType === 'SALE_INVOICE' && (
              <div>
                <label htmlFor={`${fieldId}-dueDate`} className="block text-sm font-medium text-[var(--foreground)] mb-1.5">Due Date</label>
                <DateInput id={`${fieldId}-dueDate`}
                  value={form.dueDate}
                  onChange={e => setForm(prev => ({ ...prev, dueDate: e.target.value }))}
                  className="w-full rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] px-3 py-2 text-sm text-[var(--foreground)] outline-none focus:border-[var(--primary)] dark:focus:border-[var(--primary)]"
                />
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Line Items */}
      <div className="card p-5">
        <h2 className="text-sm font-semibold text-[var(--foreground)] mb-4">Line Items</h2>
        {errors.items && <p className="text-xs text-red-500 mb-3">{errors.items}</p>}
        {loadingEdit ? (
          <div className="flex items-center justify-center py-10 text-sm text-[var(--gray-500)]">
            Loading invoice…
          </div>
        ) : (
          <LineItemsEditor
            items={lineItems}
            onChange={setCalculatedItems}
            gstType={form.gstType}
            units={units}
          />
        )}
      </div>

      {/* Totals & Options */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left — Description & Image */}
        <div className="card p-5 space-y-4">
          {/* Company Profile Selector */}
          {companyProfiles.length > 0 && (
            <div>
              <label htmlFor={`${fieldId}-selectedProfileId`} className="block text-sm font-medium text-[var(--foreground)] mb-1.5">Company Profile</label>
              <select id={`${fieldId}-selectedProfileId`}
                value={selectedProfileId}
                onChange={e => handleProfileChange(e.target.value)}
                className="w-full rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] px-3 py-2 text-sm text-[var(--foreground)] outline-none focus:border-[var(--primary)] dark:focus:border-[var(--primary)]"
              >
                {companyProfiles.map(p => (
                  <option key={p.id} value={p.id}>
                    {p.profileName || p.companyName || 'Unnamed'}{p.isDefault ? ' (Default)' : ''}
                  </option>
                ))}
              </select>
              {selectedProfileId && (() => {
                const sp = companyProfiles.find(p => p.id === selectedProfileId)
                return sp ? (
                  <div className="mt-2 rounded-lg bg-[var(--background)] px-3 py-2 text-xs text-[var(--gray-500)] space-y-0.5">
                    {sp.companyName && <p><span className="font-medium text-[var(--foreground)]">{sp.companyName}</span></p>}
                    {sp.companyGstin && <p>GSTIN: {sp.companyGstin}</p>}
                    {sp.bankName && <p>Bank: {sp.bankName}{sp.bankBranch ? `, ${sp.bankBranch}` : ''}</p>}
                  </div>
                ) : null
              })()}
            </div>
          )}

          <div>
            <label htmlFor={`${fieldId}-notes`} className="block text-sm font-medium text-[var(--foreground)] mb-1.5">Description / Notes</label>
            <textarea id={`${fieldId}-notes`}
              value={form.notes}
              onChange={e => setForm(prev => ({ ...prev, notes: e.target.value }))}
              rows={3}
              placeholder="Add notes..."
              className="w-full rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] px-3 py-2 text-sm text-[var(--foreground)] placeholder-[var(--gray-500)] outline-none resize-none focus:border-[var(--primary)] dark:focus:border-[var(--primary)]"
            />
          </div>
          <div className="grid grid-cols-3 gap-4">
            <InvoiceAssetUpload
              label="Company Logo"
              value={form.logoUrl}
              onChange={url => setForm(prev => ({ ...prev, logoUrl: url }))}
              assetType="logo"
            />
            <InvoiceAssetUpload
              label="Signature"
              value={form.signatureUrl}
              onChange={url => setForm(prev => ({ ...prev, signatureUrl: url }))}
              assetType="signature"
            />
            <InvoiceAssetUpload
              label="UPI QR Code"
              value={form.upiQrUrl}
              onChange={url => setForm(prev => ({ ...prev, upiQrUrl: url }))}
              assetType="qr"
            />
          </div>

          {/* Bank Details (collapsible) */}
          <details className="group">
            <summary className="cursor-pointer text-sm font-medium text-[var(--foreground)] hover:text-[var(--foreground)]">
              Bank Details & Terms
            </summary>
            <div className="mt-3 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor={`${fieldId}-bankName`} className="block text-xs font-medium text-[var(--gray-500)] mb-1">Bank Name</label>
                  <input id={`${fieldId}-bankName`}
                    value={form.bankName}
                    onChange={e => setForm(prev => ({ ...prev, bankName: e.target.value }))}
                    className="w-full rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] px-3 py-1.5 text-sm text-[var(--foreground)] outline-none focus:border-[var(--primary)] dark:focus:border-[var(--primary)]"
                  />
                </div>
                <div>
                  <label htmlFor={`${fieldId}-bankBranch`} className="block text-xs font-medium text-[var(--gray-500)] mb-1">Branch</label>
                  <input id={`${fieldId}-bankBranch`}
                    value={form.bankBranch}
                    onChange={e => setForm(prev => ({ ...prev, bankBranch: e.target.value }))}
                    className="w-full rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] px-3 py-1.5 text-sm text-[var(--foreground)] outline-none focus:border-[var(--primary)] dark:focus:border-[var(--primary)]"
                  />
                </div>
                <div>
                  <label htmlFor={`${fieldId}-bankAccountNo`} className="block text-xs font-medium text-[var(--gray-500)] mb-1">Account No.</label>
                  <input id={`${fieldId}-bankAccountNo`}
                    value={form.bankAccountNo}
                    onChange={e => setForm(prev => ({ ...prev, bankAccountNo: e.target.value }))}
                    className="w-full rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] px-3 py-1.5 text-sm text-[var(--foreground)] outline-none focus:border-[var(--primary)] dark:focus:border-[var(--primary)]"
                  />
                </div>
                <div>
                  <label htmlFor={`${fieldId}-bankIfsc`} className="block text-xs font-medium text-[var(--gray-500)] mb-1">IFSC Code</label>
                  <input id={`${fieldId}-bankIfsc`}
                    value={form.bankIfsc}
                    onChange={e => setForm(prev => ({ ...prev, bankIfsc: e.target.value }))}
                    className="w-full rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] px-3 py-1.5 text-sm text-[var(--foreground)] outline-none focus:border-[var(--primary)] dark:focus:border-[var(--primary)]"
                  />
                </div>
              </div>
              <div>
                <label htmlFor={`${fieldId}-termsAndConditions`} className="block text-xs font-medium text-[var(--gray-500)] mb-1">Terms & Conditions</label>
                <textarea id={`${fieldId}-termsAndConditions`}
                  value={form.termsAndConditions}
                  onChange={e => setForm(prev => ({ ...prev, termsAndConditions: e.target.value }))}
                  rows={2}
                  className="w-full rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] px-3 py-1.5 text-sm text-[var(--foreground)] outline-none resize-none focus:border-[var(--primary)] dark:focus:border-[var(--primary)]"
                />
              </div>
            </div>
          </details>
        </div>

        {/* Right — Totals */}
        <div className="card p-5">
          <div className="space-y-3">
            <div className="flex justify-between text-sm">
              <span className="text-[var(--gray-500)]">Subtotal</span>
              <span className="text-[var(--foreground)] font-medium">₹{totals.subtotal.toFixed(2)}</span>
            </div>
            {form.gstType === 'CGST_SGST' && (
              <>
                <div className="flex justify-between text-sm">
                  <span className="text-[var(--gray-500)]">CGST</span>
                  <span className="text-[var(--foreground)]">₹{(totals.totalCgst || 0).toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-[var(--gray-500)]">SGST</span>
                  <span className="text-[var(--foreground)]">₹{(totals.totalSgst || 0).toFixed(2)}</span>
                </div>
              </>
            )}
            {form.gstType === 'IGST' && (
              <div className="flex justify-between text-sm">
                <span className="text-[var(--gray-500)]">IGST</span>
                <span className="text-[var(--foreground)]">₹{(totals.totalIgst || 0).toFixed(2)}</span>
              </div>
            )}
            <div className="flex justify-between text-sm">
              <span className="text-[var(--gray-500)]">Total GST</span>
              <span className="text-[var(--foreground)]">₹{totals.totalGst.toFixed(2)}</span>
            </div>

            {/* Round Off */}
            <div className="flex items-center justify-between border-t border-[var(--card-border)] pt-3">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={form.roundOff}
                  onChange={e => setForm(prev => ({ ...prev, roundOff: e.target.checked }))}
                  className="rounded border-[var(--card-border)] dark:border-[var(--card-border)]"
                />
                <span className="text-sm text-[var(--gray-500)]">Round Off</span>
              </label>
              {form.roundOff && (
                <span className="text-sm text-[var(--gray-500)]">₹{totals.roundOff.toFixed(2)}</span>
              )}
            </div>

            <div className="flex justify-between border-t border-[var(--card-border)] pt-3">
              <span className="text-base font-semibold text-[var(--foreground)]">Total</span>
              <span className="text-base font-semibold text-[var(--foreground)]">₹{totals.grandTotal.toFixed(2)}</span>
            </div>

            {/* Received */}
            <div className="flex items-center justify-between border-t border-[var(--card-border)] pt-3">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={form.received !== ''}
                  onChange={e => setForm(prev => ({
                    ...prev,
                    received: e.target.checked ? String(totals.grandTotal || 0) : '',
                  }))}
                  className="rounded border-[var(--card-border)] dark:border-[var(--card-border)]"
                />
                <span className="text-sm text-[var(--gray-500)]">Received</span>
              </label>
              {form.received !== '' && (
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  max={totals.grandTotal}
                  value={form.received}
                  onChange={e => setForm(prev => ({ ...prev, received: e.target.value }))}
                  className="w-32 text-right rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] px-3 py-1.5 text-sm text-[var(--foreground)] outline-none focus:border-[var(--primary)] dark:focus:border-[var(--primary)]"
                />
              )}
            </div>

            {/* Balance */}
            {form.received !== '' && (
              <div className="flex justify-between pt-1">
                <span className="text-base font-semibold text-[var(--foreground)]">Balance</span>
                <span className={`text-base font-bold ${(totals.grandTotal - (parseFloat(form.received) || 0)) > 0 ? 'text-red-600 dark:text-red-400' : 'text-green-600 dark:text-green-400'}`}>
                  ₹{(totals.grandTotal - (parseFloat(form.received) || 0)).toFixed(2)}
                </span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex justify-end gap-3 pb-6">
        <Link
          href="/admin/billing"
          className="rounded-lg bg-[var(--background)] px-5 py-2.5 text-sm font-medium text-[var(--gray-500)] hover:bg-[var(--gray-100)] dark:hover:bg-[var(--primary-light)]"
        >
          Cancel
        </Link>
        <button
          onClick={() => handleSubmit('DRAFT')}
          disabled={saving}
          className="rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] px-5 py-2.5 text-sm font-medium text-[var(--foreground)] hover:bg-[var(--background)] dark:hover:bg-[var(--primary-light)] disabled:opacity-50"
        >
          {saving ? 'Saving...' : 'Save as Draft'}
        </button>
        <button
          onClick={() => handleSubmit('SENT')}
          disabled={saving}
          className="rounded-lg bg-[var(--primary)] px-5 py-2.5 text-sm font-medium text-white hover:bg-[var(--primary-hover)] disabled:opacity-50"
        >
          {saving ? 'Saving...' : 'Save & Send'}
        </button>
      </div>

      {showAddParty && (
        <AddClientForm
          onClose={() => setShowAddParty(false)}
          onSaved={handlePartySaved}
        />
      )}
    </div>
  )
}
