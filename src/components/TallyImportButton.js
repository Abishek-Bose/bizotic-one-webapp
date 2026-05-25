'use client'

import { useRef, useState } from 'react'
import { FileUp } from 'lucide-react'
import { useToast } from '@/components/Toast'

// Uploads a Tally XML export to the server-side importer and reports the result.
// Server parses the XML (src/lib/tally.js) and upserts party ledgers as clients.
export default function TallyImportButton({ onImported }) {
  const inputRef = useRef(null)
  const [busy, setBusy] = useState(false)
  const toast = useToast()

  async function handleFile(e) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setBusy(true)
    try {
      const fd = new FormData()
      fd.append('file', file)
      const res = await fetch('/api/clients/import/tally', { method: 'POST', body: fd })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Import failed')
      toast.success(`Imported ${data.created} parties (${data.skipped} skipped${data.errors?.length ? `, ${data.errors.length} errors` : ''})`)
      onImported?.()
    } catch (err) {
      toast.error(err.message || 'Tally import failed')
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <input ref={inputRef} type="file" accept=".xml,text/xml,application/xml" onChange={handleFile} className="hidden" />
      <button onClick={() => inputRef.current?.click()} disabled={busy} className="btn btn-outline btn-sm">
        <FileUp size={14} className={busy ? 'animate-bounce' : ''} />
        {busy ? 'Importing…' : 'Import from Tally'}
      </button>
    </>
  )
}
