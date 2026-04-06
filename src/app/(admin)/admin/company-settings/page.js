'use client'

import { useState, useEffect } from 'react'
import { ArrowLeft, Save, Loader2, Plus, Trash2, Star, Building2 } from 'lucide-react'
import Link from 'next/link'
import { useToast } from '@/components/Toast'
import InvoiceAssetUpload from '@/components/billing/InvoiceAssetUpload'

const INDIAN_STATES = [
  'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh',
  'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jharkhand', 'Karnataka',
  'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram',
  'Nagaland', 'Odisha', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu',
  'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal',
  'Delhi', 'Jammu and Kashmir', 'Ladakh', 'Puducherry', 'Chandigarh',
  'Andaman and Nicobar Islands', 'Dadra and Nagar Haveli and Daman and Diu', 'Lakshadweep',
]

const emptyForm = {
  profileName: '',
  isDefault: false,
  companyName: '',
  companyAddress: '',
  companyGstin: '',
  companyEmail: '',
  companyPhone: '',
  companyState: '',
  companyPan: '',
  logoUrl: '',
  signatureUrl: '',
  upiQrUrl: '',
  bankName: '',
  bankAccountNo: '',
  bankIfsc: '',
  bankBranch: '',
  termsAndConditions: 'Thanks for doing business with us!',
}

function profileToForm(p) {
  return {
    profileName: p.profileName || '',
    isDefault: p.isDefault || false,
    companyName: p.companyName || '',
    companyAddress: p.companyAddress || '',
    companyGstin: p.companyGstin || '',
    companyEmail: p.companyEmail || '',
    companyPhone: p.companyPhone || '',
    companyState: p.companyState || '',
    companyPan: p.companyPan || '',
    logoUrl: p.logoUrl || '',
    signatureUrl: p.signatureUrl || '',
    upiQrUrl: p.upiQrUrl || '',
    bankName: p.bankName || '',
    bankAccountNo: p.bankAccountNo || '',
    bankIfsc: p.bankIfsc || '',
    bankBranch: p.bankBranch || '',
    termsAndConditions: p.termsAndConditions || 'Thanks for doing business with us!',
  }
}

export default function CompanySettingsPage() {
  const toast = useToast()
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [profiles, setProfiles] = useState([])
  const [selectedId, setSelectedId] = useState(null)
  const [isNew, setIsNew] = useState(false)
  const [form, setForm] = useState(emptyForm)
  const [deleting, setDeleting] = useState(null)

  const fetchProfiles = async () => {
    try {
      const res = await fetch('/api/company-settings')
      const data = await res.json()
      setProfiles(data.profiles || [])
      return data.profiles || []
    } catch {
      toast.error('Failed to load profiles')
      return []
    }
  }

  useEffect(() => {
    fetchProfiles().then(profs => {
      if (profs.length > 0) {
        const def = profs.find(p => p.isDefault) || profs[0]
        setSelectedId(def.id)
        setForm(profileToForm(def))
        setIsNew(false)
      } else {
        setIsNew(true)
        setForm({ ...emptyForm, profileName: 'Default', isDefault: true })
      }
      setLoading(false)
    })
  }, [])

  const selectProfile = (id) => {
    const p = profiles.find(pr => pr.id === id)
    if (p) {
      setSelectedId(id)
      setForm(profileToForm(p))
      setIsNew(false)
    }
  }

  const handleNew = () => {
    setSelectedId(null)
    setIsNew(true)
    setForm({ ...emptyForm, profileName: '' })
  }

  const handleSave = async () => {
    if (!form.profileName.trim()) {
      toast.error('Profile name is required')
      return
    }
    setSaving(true)
    try {
      if (isNew) {
        const res = await fetch('/api/company-settings', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(form),
        })
        if (res.ok) {
          const data = await res.json()
          toast.success('Profile created')
          const profs = await fetchProfiles()
          setSelectedId(data.profile.id)
          setForm(profileToForm(data.profile))
          setIsNew(false)
        } else {
          toast.error('Failed to create profile')
        }
      } else {
        const res = await fetch(`/api/company-settings/${selectedId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(form),
        })
        if (res.ok) {
          toast.success('Profile saved')
          await fetchProfiles()
        } else {
          toast.error('Failed to save')
        }
      }
    } catch {
      toast.error('Network error')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id) => {
    setDeleting(id)
    try {
      const res = await fetch(`/api/company-settings/${id}`, { method: 'DELETE' })
      if (res.ok) {
        toast.success('Profile deleted')
        const profs = await fetchProfiles()
        if (selectedId === id) {
          if (profs.length > 0) {
            setSelectedId(profs[0].id)
            setForm(profileToForm(profs[0]))
            setIsNew(false)
          } else {
            handleNew()
          }
        }
      } else {
        toast.error('Failed to delete')
      }
    } catch {
      toast.error('Network error')
    } finally {
      setDeleting(null)
    }
  }

  const update = (field, value) => setForm(prev => ({ ...prev, [field]: value }))

  const inputCls = 'w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 py-2 text-sm text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 outline-none focus:border-zinc-900 dark:focus:border-zinc-400'

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 size={24} className="animate-spin text-zinc-400" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link
            href="/admin/billing"
            className="rounded-lg p-2 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800"
          >
            <ArrowLeft size={18} />
          </Link>
          <h1 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">
            Company Profiles
          </h1>
        </div>
        <button
          onClick={handleSave}
          disabled={saving}
          className="flex items-center gap-2 rounded-lg bg-zinc-900 dark:bg-zinc-100 px-4 py-2 text-sm font-medium text-white dark:text-zinc-900 hover:bg-zinc-800 dark:hover:bg-zinc-200 disabled:opacity-50"
        >
          {saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
          {isNew ? 'Create Profile' : 'Save Changes'}
        </button>
      </div>

      {/* Profile Tabs */}
      <div className="flex items-center gap-2 flex-wrap">
        {profiles.map(p => (
          <button
            key={p.id}
            onClick={() => selectProfile(p.id)}
            className={`group relative flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-medium transition-colors ${
              selectedId === p.id && !isNew
                ? 'border-zinc-900 dark:border-zinc-100 bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900'
                : 'border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 hover:border-zinc-400 dark:hover:border-zinc-500'
            }`}
          >
            {p.isDefault && <Star size={14} className={selectedId === p.id && !isNew ? 'text-yellow-300' : 'text-yellow-500'} />}
            <Building2 size={14} />
            {p.profileName || p.companyName || 'Unnamed'}
            {profiles.length > 1 && (
              <button
                onClick={(e) => { e.stopPropagation(); handleDelete(p.id) }}
                disabled={deleting === p.id}
                className={`ml-1 rounded p-0.5 opacity-0 group-hover:opacity-100 transition-opacity ${
                  selectedId === p.id && !isNew
                    ? 'hover:bg-zinc-700 dark:hover:bg-zinc-300 text-zinc-300 dark:text-zinc-600'
                    : 'hover:bg-red-100 dark:hover:bg-red-900/30 text-zinc-400 hover:text-red-500'
                }`}
              >
                {deleting === p.id ? <Loader2 size={12} className="animate-spin" /> : <Trash2 size={12} />}
              </button>
            )}
          </button>
        ))}
        <button
          onClick={handleNew}
          className={`flex items-center gap-1.5 rounded-lg border border-dashed px-4 py-2 text-sm font-medium transition-colors ${
            isNew
              ? 'border-zinc-900 dark:border-zinc-100 bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900'
              : 'border-zinc-300 dark:border-zinc-700 text-zinc-500 dark:text-zinc-400 hover:border-zinc-400 dark:hover:border-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300'
          }`}
        >
          <Plus size={14} />
          New Profile
        </button>
      </div>

      {/* Profile Name & Default */}
      <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5">
        <div className="flex items-end gap-4">
          <div className="flex-1">
            <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">Profile Name</label>
            <input
              value={form.profileName}
              onChange={e => update('profileName', e.target.value)}
              placeholder="e.g. Shiv Enterprises, Main Company"
              className={inputCls}
            />
          </div>
          <label className="flex items-center gap-2 rounded-lg border border-zinc-200 dark:border-zinc-700 px-4 py-2 cursor-pointer hover:bg-zinc-50 dark:hover:bg-zinc-800">
            <input
              type="checkbox"
              checked={form.isDefault}
              onChange={e => update('isDefault', e.target.checked)}
              className="rounded border-zinc-300 dark:border-zinc-600"
            />
            <span className="text-sm text-zinc-700 dark:text-zinc-300 whitespace-nowrap">Default Profile</span>
          </label>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Company Details */}
        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 space-y-4">
          <h2 className="text-sm font-semibold text-zinc-700 dark:text-zinc-300">Company Details</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">Company Name</label>
              <input value={form.companyName} onChange={e => update('companyName', e.target.value)} placeholder="e.g. SHIV ENTERPRISES" className={inputCls} />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">Address</label>
              <textarea value={form.companyAddress} onChange={e => update('companyAddress', e.target.value)} rows={2} placeholder="Company address" className={`${inputCls} resize-none`} />
            </div>
            <div>
              <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">GSTIN</label>
              <input value={form.companyGstin} onChange={e => update('companyGstin', e.target.value)} placeholder="e.g. 10KVXPK4305J1Z9" className={inputCls} />
            </div>
            <div>
              <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">PAN</label>
              <input value={form.companyPan} onChange={e => update('companyPan', e.target.value)} placeholder="e.g. ABCDE1234F" className={inputCls} />
            </div>
            <div>
              <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">Email</label>
              <input value={form.companyEmail} onChange={e => update('companyEmail', e.target.value)} placeholder="company@example.com" className={inputCls} />
            </div>
            <div>
              <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">Phone</label>
              <input value={form.companyPhone} onChange={e => update('companyPhone', e.target.value)} placeholder="+91 9876543210" className={inputCls} />
            </div>
            <div>
              <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">State</label>
              <select value={form.companyState} onChange={e => update('companyState', e.target.value)} className={inputCls}>
                <option value="">Select State</option>
                {INDIAN_STATES.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
          </div>
        </div>

        {/* Bank Details */}
        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 space-y-4">
          <h2 className="text-sm font-semibold text-zinc-700 dark:text-zinc-300">Bank Details</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">Bank Name</label>
              <input value={form.bankName} onChange={e => update('bankName', e.target.value)} placeholder="e.g. IDBI BANK" className={inputCls} />
            </div>
            <div>
              <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">Account No.</label>
              <input value={form.bankAccountNo} onChange={e => update('bankAccountNo', e.target.value)} placeholder="e.g. 1961102000008884" className={inputCls} />
            </div>
            <div>
              <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">IFSC Code</label>
              <input value={form.bankIfsc} onChange={e => update('bankIfsc', e.target.value)} placeholder="e.g. IBKL0001961" className={inputCls} />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">Branch</label>
              <input value={form.bankBranch} onChange={e => update('bankBranch', e.target.value)} placeholder="e.g. MAHNAR BAZAR" className={inputCls} />
            </div>
          </div>
        </div>

        {/* Logo, Signature & UPI QR */}
        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 space-y-4">
          <h2 className="text-sm font-semibold text-zinc-700 dark:text-zinc-300">Logo, Signature & UPI QR</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <InvoiceAssetUpload label="Company Logo" value={form.logoUrl} onChange={url => update('logoUrl', url)} assetType="logo" />
            <InvoiceAssetUpload label="Signature" value={form.signatureUrl} onChange={url => update('signatureUrl', url)} assetType="signature" />
            <InvoiceAssetUpload label="UPI QR Code" value={form.upiQrUrl} onChange={url => update('upiQrUrl', url)} assetType="qr" />
          </div>
        </div>

        {/* Terms & Conditions */}
        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 space-y-4">
          <h2 className="text-sm font-semibold text-zinc-700 dark:text-zinc-300">Terms & Conditions</h2>
          <textarea value={form.termsAndConditions} onChange={e => update('termsAndConditions', e.target.value)} rows={4} placeholder="Terms and conditions..." className={`${inputCls} resize-none`} />
        </div>
      </div>

      {/* Save at bottom */}
      <div className="flex justify-end pb-6">
        <button
          onClick={handleSave}
          disabled={saving}
          className="flex items-center gap-2 rounded-lg bg-zinc-900 dark:bg-zinc-100 px-5 py-2.5 text-sm font-medium text-white dark:text-zinc-900 hover:bg-zinc-800 dark:hover:bg-zinc-200 disabled:opacity-50"
        >
          {saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
          {isNew ? 'Create Profile' : 'Save Changes'}
        </button>
      </div>
    </div>
  )
}
