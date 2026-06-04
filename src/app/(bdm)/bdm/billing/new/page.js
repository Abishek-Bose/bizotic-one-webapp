'use client'

import { useState, useEffect, Suspense, useId } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { ArrowLeft, Search, Image, Plus, CheckCircle2 } from 'lucide-react'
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
]

const GST_TYPES = [
  { value: 'CGST_SGST', label: 'CGST + SGST' },
  { value: 'IGST', label: 'IGST' },
  { value: 'EXEMPT', label: 'Exempt' },
]

const DOC_TYPE_CONFIG = {
  SALE_INVOICE: { label: 'Sale Invoice', numberLabel: 'Invoice Number' },
  ESTIMATE: { label: 'Estimate', numberLabel: 'Reference Number' },
  PROFORMA: { label: 'Proforma Invoice', numberLabel: 'Proforma Number' },
  SALE_ORDER: { label: 'Sale Order', numberLabel: 'Order Number' },
  DELIVERY_CHALLAN: { label: 'Delivery Challan', numberLabel: 'Challan Number' },
  CREDIT_NOTE: { label: 'Credit Note', numberLabel: 'Credit Note Number' },
}

export default function BdmNewInvoicePage() {
  return <Suspense fallback={<div className="flex items-center justify-center py-20"><div className="size-8 animate-spin rounded-full border-2 border-[var(--card-border)] border-t-[var(--foreground)]" /></div>}><BdmNewInvoiceForm /></Suspense>
}

function BdmNewInvoiceForm() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const toast = useToast()
  const documentType = searchParams.get('type') || 'SALE_INVOICE'
  const config = DOC_TYPE_CONFIG[documentType] || DOC_TYPE_CONFIG.SALE_INVOICE

  const [form, setForm] = useState({
    paymentMode: 'credit', clientId: '', clientSearch: '', gstType: 'CGST_SGST',
    stateOfSupply: '', invoiceDate: new Date().toISOString().split('T')[0],
    dueDate: '', notes: '', imageUrl: '', logoUrl: '', signatureUrl: '', upiQrUrl: '',
    bankName: '', bankAccountNo: '', bankIfsc: '', bankBranch: '', termsAndConditions: '',
    roundOff: false, received: '',
  })
  const [invoiceNumber, setInvoiceNumber] = useState('Loading...')
  const fieldId = useId()
  const [calculatedItems, setCalculatedItems] = useState([])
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

  useEffect(() => {
    fetch(`/api/invoices/next-number?type=${documentType}`).then(r => r.json()).then(d => setInvoiceNumber(d.number || 'N/A')).catch(() => {})
    fetch('/api/items/units').then(r => r.json()).then(d => setUnits(d.units || [])).catch(() => {})
    fetch('/api/clients?limit=6&picker=true').then(r => r.json()).then(d => setRecentClients(d.clients || [])).catch(() => {})
    fetch('/api/company-settings').then(r => r.json()).then(data => {
      const profs = data.profiles || []
      setCompanyProfiles(profs)
      const def = profs.find(p => p.isDefault) || profs[0]
      if (def) {
        setSelectedProfileId(def.id)
        applyProfile(def)
      }
    }).catch(() => {})
  }, [documentType])

  const applyProfile = (cs) => {
    setForm(prev => ({
      ...prev,
      logoUrl: cs.logoUrl || '', signatureUrl: cs.signatureUrl || '', upiQrUrl: cs.upiQrUrl || '',
      bankName: cs.bankName || '', bankAccountNo: cs.bankAccountNo || '',
      bankIfsc: cs.bankIfsc || '', bankBranch: cs.bankBranch || '',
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
    if (term.length < 2) { setClients([]); setShowClients(false); return }
    const res = await fetch(`/api/clients?search=${encodeURIComponent(term)}&limit=8&picker=true`)
    const data = await res.json()
    setClients(data.clients || [])
    setShowClients(true)
  }

  const selectClient = (client) => {
    setForm(prev => ({ ...prev, clientId: client.id, clientSearch: client.clientName, stateOfSupply: client.state || prev.stateOfSupply }))
    setSelectedClient(client)
    setShowClients(false)
    setErrors(prev => ({ ...prev, client: '' }))
  }

  const totals = (() => {
    if (calculatedItems.length === 0) return { subtotal: 0, totalGst: 0, grandTotal: 0, roundOff: 0, totalCgst: 0, totalSgst: 0, totalIgst: 0 }
    return calcInvoiceTotals(calculatedItems.map(i => ({ rate: parseFloat(i.rate) || 0, qty: parseFloat(i.qty) || 0, taxPercent: parseFloat(i.taxPercent) || 0, priceWithTax: i.priceWithTax || false })), form.gstType, form.roundOff)
  })()

  const handleSubmit = async (status = 'DRAFT') => {
    const errs = {}
    if (!form.clientId) errs.client = 'Select a party'
    if (calculatedItems.length === 0 || calculatedItems.every(i => !i.description && !i.rate)) errs.items = 'Add line items'
    setErrors(errs)
    if (Object.keys(errs).length > 0) return

    setSaving(true)
    const receivedAmt = form.received !== '' ? parseFloat(form.received) || 0 : 0
    try {
      const res = await fetch('/api/invoices', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          clientId: form.clientId, documentType, status, gstType: form.gstType,
          paymentMode: form.paymentMode, stateOfSupply: form.stateOfSupply || null,
          invoiceDate: form.invoiceDate, dueDate: form.dueDate || null,
          notes: form.notes || null, imageUrl: form.imageUrl || null,
          logoUrl: form.logoUrl || null, signatureUrl: form.signatureUrl || null,
          upiQrUrl: form.upiQrUrl || null,
          bankName: form.bankName || null, bankAccountNo: form.bankAccountNo || null,
          bankIfsc: form.bankIfsc || null, bankBranch: form.bankBranch || null,
          termsAndConditions: form.termsAndConditions || null,
          roundOff: form.roundOff,
          receivedAmount: receivedAmt > 0 ? receivedAmt : undefined,
          items: calculatedItems.map(i => ({
            itemId: i.itemId || null, description: i.description, hsnCode: i.hsnCode || null,
            qty: parseFloat(i.qty) || 0, unit: i.unit || null, rate: parseFloat(i.rate) || 0,
            priceWithTax: i.priceWithTax || false, taxPercent: parseFloat(i.taxPercent) || 0, name: i.description,
          })),
        }),
      })
      const data = await res.json()
      if (!res.ok) { toast.error(data.error || 'Failed'); return }
      toast.success(`${config.label} created`)
      router.push(`/bdm/billing/${data.invoice.id}`)
    } catch { toast.error('Network error') } finally { setSaving(false) }
  }

  const inputCls = 'w-full rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] px-3 py-2 text-sm text-[var(--foreground)] outline-none focus:border-[var(--primary)] dark:focus:border-[var(--primary)]'

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Link href="/bdm/billing" className="rounded-lg p-2 text-[var(--gray-500)] hover:text-[var(--foreground)] dark:hover:text-[var(--foreground)] hover:bg-[var(--primary-light)]"><ArrowLeft size={18} /></Link>
        <h1 className="text-lg font-semibold text-[var(--foreground)]">Create {config.label}</h1>
      </div>

      <div className="flex gap-1 rounded-lg bg-[var(--background)] p-1 w-fit">
        {['credit', 'cash'].map(t => (
          <button key={t} type="button" onClick={() => setForm(prev => ({ ...prev, paymentMode: t }))} className={`rounded-md px-4 py-1.5 text-sm font-medium transition-colors ${form.paymentMode === t ? 'bg-white dark:bg-[var(--background)] text-[var(--foreground)] shadow-sm' : 'text-[var(--gray-500)]'}`}>{t.charAt(0).toUpperCase() + t.slice(1)}</button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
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
            <div className="space-y-3">
              <div className="relative">
                <label className="block text-sm font-medium text-[var(--foreground)] mb-1.5">Party Name *</label>
                <div className="relative">
                  <input value={form.clientSearch} onChange={e => searchClients(e.target.value)} placeholder="Search party" className={`${inputCls} pl-8`} />
                  <Search size={14} className="absolute left-2.5 top-2.5 text-[var(--gray-500)]" />
                </div>
                {errors.client && <p className="text-xs text-red-500 mt-1">{errors.client}</p>}
                {showClients && (
                  <div className="absolute z-20 top-full mt-1 w-full rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] shadow-lg max-h-48 overflow-y-auto">
                    {clients.map(c => (<button key={c.id} type="button" onClick={() => selectClient(c)} className="cursor-pointer w-full text-left px-3 py-2 text-sm hover:bg-[var(--primary-light)] text-[var(--foreground)]">{c.clientName}</button>))}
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
              </div>
            </div>
          )}
        </div>

        <div className="card p-5 space-y-4">
          <h2 className="text-sm font-semibold text-[var(--foreground)]">Invoice Details</h2>
          <div className="grid grid-cols-2 gap-4">
            <div><label htmlFor={`${fieldId}-invoiceNumber`} className="block text-sm font-medium text-[var(--foreground)] mb-1.5">{config.numberLabel}</label><input id={`${fieldId}-invoiceNumber`} value={invoiceNumber} readOnly className={`${inputCls} bg-[var(--background)] text-[var(--gray-500)]`} /></div>
            <div><label htmlFor={`${fieldId}-invoiceDate`} className="block text-sm font-medium text-[var(--foreground)] mb-1.5">Date</label><DateInput id={`${fieldId}-invoiceDate`} value={form.invoiceDate} onChange={e => setForm(prev => ({ ...prev, invoiceDate: e.target.value }))} className={inputCls} /></div>
            <div><label htmlFor={`${fieldId}-stateOfSupply`} className="block text-sm font-medium text-[var(--foreground)] mb-1.5">State of Supply</label><select id={`${fieldId}-stateOfSupply`} value={form.stateOfSupply} onChange={e => setForm(prev => ({ ...prev, stateOfSupply: e.target.value }))} className={inputCls}><option value="">Select</option>{INDIAN_STATES.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
            <div><label htmlFor={`${fieldId}-gstType`} className="block text-sm font-medium text-[var(--foreground)] mb-1.5">GST Type</label><select id={`${fieldId}-gstType`} value={form.gstType} onChange={e => setForm(prev => ({ ...prev, gstType: e.target.value }))} className={inputCls}>{GST_TYPES.map(g => <option key={g.value} value={g.value}>{g.label}</option>)}</select></div>
          </div>
        </div>
      </div>

      <div className="card p-5">
        <h2 className="text-sm font-semibold text-[var(--foreground)] mb-4">Line Items</h2>
        {errors.items && <p className="text-xs text-red-500 mb-3">{errors.items}</p>}
        <LineItemsEditor items={[]} onChange={setCalculatedItems} gstType={form.gstType} units={units} />
      </div>

      {/* Company Profile & Branding */}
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

        <h2 className="text-sm font-semibold text-[var(--foreground)]">Branding</h2>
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
      </div>

      <div className="card p-5">
        <div className="max-w-xs ml-auto space-y-2">
          <div className="flex justify-between text-sm"><span className="text-[var(--gray-500)]">Subtotal</span><span className="text-[var(--foreground)]">₹{totals.subtotal.toFixed(2)}</span></div>
          <div className="flex justify-between text-sm"><span className="text-[var(--gray-500)]">GST</span><span className="text-[var(--foreground)]">₹{totals.totalGst.toFixed(2)}</span></div>
          <div className="flex items-center justify-between border-t border-[var(--card-border)] pt-2">
            <label className="flex items-center gap-2"><input type="checkbox" checked={form.roundOff} onChange={e => setForm(prev => ({ ...prev, roundOff: e.target.checked }))} className="rounded border-[var(--card-border)]" /><span className="text-sm text-[var(--gray-500)]">Round Off</span></label>
            {form.roundOff && <span className="text-sm text-[var(--gray-500)]">₹{totals.roundOff.toFixed(2)}</span>}
          </div>
          <div className="flex justify-between border-t border-[var(--card-border)] pt-2"><span className="text-base font-semibold text-[var(--foreground)]">Total</span><span className="text-base font-semibold text-[var(--foreground)]">₹{totals.grandTotal.toFixed(2)}</span></div>

          {/* Received */}
          <div className="flex items-center justify-between border-t border-[var(--card-border)] pt-2">
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={form.received !== ''} onChange={e => setForm(prev => ({ ...prev, received: e.target.checked ? String(totals.grandTotal || 0) : '' }))} className="rounded border-[var(--card-border)]" />
              <span className="text-sm text-[var(--gray-500)]">Received</span>
            </label>
            {form.received !== '' && (
              <input type="number" step="0.01" min="0" max={totals.grandTotal} value={form.received} onChange={e => setForm(prev => ({ ...prev, received: e.target.value }))}
                className="w-32 text-right rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] px-3 py-1.5 text-sm text-[var(--foreground)] outline-none focus:border-[var(--primary)] dark:focus:border-[var(--primary)]" />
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

      <div className="flex justify-end gap-3 pb-6">
        <Link href="/bdm/billing" className="rounded-lg bg-[var(--background)] px-5 py-2.5 text-sm font-medium text-[var(--gray-500)]">Cancel</Link>
        <button onClick={() => handleSubmit('DRAFT')} disabled={saving} className="rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] px-5 py-2.5 text-sm font-medium text-[var(--foreground)] disabled:opacity-50">{saving ? 'Saving...' : 'Save as Draft'}</button>
        <button onClick={() => handleSubmit('SENT')} disabled={saving} className="rounded-lg bg-[var(--primary)] px-5 py-2.5 text-sm font-medium text-white dark:text-[var(--foreground)] disabled:opacity-50">{saving ? 'Saving...' : 'Save & Send'}</button>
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
