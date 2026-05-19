'use client'

import { useEffect, useState, useId } from 'react'
import { MapPin, Crosshair, Plus, Trash2 } from 'lucide-react'
import { useToast } from '@/components/Toast'

export default function OfficeLocationPage() {
  const [form, setForm] = useState({ lat: '', lng: '', radiusMeters: 150 })
  const fieldId = useId()
  const [ipList, setIpList] = useState([])
  const [newIp, setNewIp] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [geoBusy, setGeoBusy] = useState(false)
  const toast = useToast()

  useEffect(() => {
    fetch('/api/office-location')
      .then(r => r.json())
      .then(d => {
        if (d.location) {
          setForm({
            lat: String(d.location.lat),
            lng: String(d.location.lng),
            radiusMeters: d.location.radiusMeters,
          })
          setIpList(d.location.ipAllowlist || [])
        }
      })
      .finally(() => setLoading(false))
  }, [])

  function useCurrentLocation() {
    if (!navigator.geolocation) {
      toast.error('Geolocation not supported by this browser')
      return
    }
    setGeoBusy(true)
    navigator.geolocation.getCurrentPosition(
      pos => {
        setForm(f => ({ ...f, lat: pos.coords.latitude.toFixed(6), lng: pos.coords.longitude.toFixed(6) }))
        setGeoBusy(false)
        toast.success('Coordinates captured')
      },
      err => {
        setGeoBusy(false)
        toast.error(err.message || 'Failed to get location')
      },
      { timeout: 8000, enableHighAccuracy: true }
    )
  }

  function addIp() {
    const ip = newIp.trim()
    if (!ip) return
    if (ipList.includes(ip)) { toast.error('Already in list'); return }
    setIpList(prev => [...prev, ip])
    setNewIp('')
  }

  function removeIp(ip) {
    setIpList(prev => prev.filter(x => x !== ip))
  }

  async function handleSave(e) {
    e.preventDefault()
    setSaving(true)
    try {
      const res = await fetch('/api/office-location', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          lat: parseFloat(form.lat),
          lng: parseFloat(form.lng),
          radiusMeters: parseInt(form.radiusMeters, 10),
          ipAllowlist: ipList,
        }),
      })
      const data = await res.json()
      if (!res.ok) {
        toast.error(data.error || 'Failed to save')
        return
      }
      toast.success('Office location saved')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return <div className="p-6 text-sm text-[var(--gray-500)]">Loading…</div>
  }

  const mapsUrl = form.lat && form.lng
    ? `https://www.google.com/maps?q=${form.lat},${form.lng}`
    : null

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-[var(--foreground)]">Office Location</h1>
        <p className="mt-1 text-sm text-[var(--gray-500)]">
          Employees must log in from an IP in the allowlist <strong>or</strong> within the geofence —
          otherwise they need an approved WFH request.
        </p>
      </div>

      <form onSubmit={handleSave} className="card space-y-5 p-5">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-[var(--foreground)]">
            <MapPin size={16} /> Geofence
          </h2>
          <button
            type="button"
            onClick={useCurrentLocation}
            disabled={geoBusy}
            className="flex items-center gap-2 rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] px-3 py-1.5 text-xs font-medium text-[var(--foreground)] hover:bg-[var(--primary-light)] hover:text-[var(--primary)] disabled:opacity-50"
          >
            <Crosshair size={14} /> {geoBusy ? 'Getting…' : 'Use my current location'}
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor={`${fieldId}-lat`} className="mb-1 block text-xs font-medium text-[var(--gray-500)]">Latitude *</label>
            <input id={`${fieldId}-lat`}
              required
              type="number"
              step="any"
              value={form.lat}
              onChange={e => setForm({ ...form, lat: e.target.value })}
              placeholder="e.g. 12.971599"
              className="form-input w-full"
            />
          </div>
          <div>
            <label htmlFor={`${fieldId}-lng`} className="mb-1 block text-xs font-medium text-[var(--gray-500)]">Longitude *</label>
            <input id={`${fieldId}-lng`}
              required
              type="number"
              step="any"
              value={form.lng}
              onChange={e => setForm({ ...form, lng: e.target.value })}
              placeholder="e.g. 77.594566"
              className="form-input w-full"
            />
          </div>
          <div>
            <label htmlFor={`${fieldId}-radiusMeters`} className="mb-1 block text-xs font-medium text-[var(--gray-500)]">Radius (metres) *</label>
            <input id={`${fieldId}-radiusMeters`}
              required
              type="number"
              min={10}
              max={50000}
              value={form.radiusMeters}
              onChange={e => setForm({ ...form, radiusMeters: e.target.value })}
              className="form-input w-full"
            />
          </div>
        </div>

        {mapsUrl && (
          <a href={mapsUrl} target="_blank" rel="noreferrer" className="text-xs text-[var(--primary)] hover:underline">
            View on Google Maps →
          </a>
        )}

        <div className="border-t border-[var(--card-border)] pt-5">
          <h2 className="mb-1 text-sm font-semibold text-[var(--foreground)]">IP Allowlist</h2>
          <p className="mb-3 text-xs text-[var(--gray-500)]">
            Add the public IP address(es) of the office network. Supports individual IPs and CIDR ranges (e.g. <code>203.0.113.42</code> or <code>203.0.113.0/24</code>).
          </p>

          <div className="flex items-center gap-2">
            <input
              value={newIp}
              onChange={e => setNewIp(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addIp() } }}
              placeholder="203.0.113.42 or 203.0.113.0/24"
              className="form-input flex-1"
            />
            <button type="button" onClick={addIp} className="flex items-center gap-1 btn btn-primary">
              <Plus size={16} /> Add
            </button>
          </div>

          {ipList.length > 0 && (
            <ul className="mt-3 space-y-1">
              {ipList.map(ip => (
                <li
                  key={ip}
                  className="flex items-center justify-between rounded border border-[var(--card-border)] bg-[var(--background)] px-3 py-1.5 text-sm font-mono text-[var(--foreground)]"
                >
                  {ip}
                  <button type="button" onClick={() => removeIp(ip)} className="text-[var(--gray-500)] hover:text-red-600">
                    <Trash2 size={15} />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="flex justify-end border-t border-[var(--card-border)] pt-4">
          <button type="submit" disabled={saving} className="btn btn-primary disabled:opacity-50">
            {saving ? 'Saving…' : 'Save'}
          </button>
        </div>
      </form>
    </div>
  )
}
