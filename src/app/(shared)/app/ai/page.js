'use client'

import { useState } from 'react'
import { Sparkles, ScanSearch, FileBarChart, AlertTriangle } from 'lucide-react'
import PageHeader from '@/components/PageHeader'
import AiAssistModal from '@/components/ai/AiAssistModal'

// Advisory AI tools: filing-anomaly scan and CMA draft generator. The GST
// notice summary lives inline on the GST Log table. Every result is clearly
// labelled AI-generated and requires human review.
export default function AiAssistPage() {
  const [showAnomalies, setShowAnomalies] = useState(false)
  const [showCma, setShowCma] = useState(false)
  const [cmaInputs, setCmaInputs] = useState('')
  const [cmaPayload, setCmaPayload] = useState(null)

  function runCma() {
    setCmaPayload({ inputs: cmaInputs })
    setShowCma(true)
  }

  return (
    <div className="space-y-6">
      <PageHeader breadcrumb={['Home', 'Accounting', 'AI Assist']} title="AI Assist" />

      <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-200">
        <AlertTriangle size={16} className="mt-0.5 flex-none" />
        <span>
          AI features are <strong>advisory only</strong>. Every output is a draft you must review and verify
          before use — nothing is filed, sent, or saved to a compliance record automatically.
        </span>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        {/* Anomaly scan */}
        <div className="card p-5">
          <div className="mb-2 flex items-center gap-2">
            <ScanSearch size={18} className="text-[var(--primary)]" />
            <h2 className="text-base font-bold text-[var(--foreground)]">Filing anomaly scan</h2>
          </div>
          <p className="mb-4 text-sm text-[var(--gray-500)]">
            Runs deterministic rule checks over your GST filings (GSTR-1 filed without a matching GSTR-3B,
            overdue returns) and uses AI only to explain and prioritize what the rules found.
          </p>
          <button onClick={() => setShowAnomalies(true)} className="btn btn-primary flex items-center gap-2">
            <Sparkles size={15} /> Scan filings
          </button>
        </div>

        {/* CMA draft */}
        <div className="card p-5">
          <div className="mb-2 flex items-center gap-2">
            <FileBarChart size={18} className="text-[var(--primary)]" />
            <h2 className="text-base font-bold text-[var(--foreground)]">CMA draft generator</h2>
          </div>
          <p className="mb-3 text-sm text-[var(--gray-500)]">
            Paste the client’s financial figures (sales, expenses, balance-sheet items). Returns an editable
            CMA-style draft. Missing figures are left as placeholders — nothing is estimated.
          </p>
          <textarea
            value={cmaInputs}
            onChange={(e) => setCmaInputs(e.target.value)}
            rows={6}
            placeholder={'e.g.\nNet sales FY24: 1,20,00,000\nFY25 (projected): 1,50,00,000\nCost of sales FY24: 90,00,000\nCurrent assets: 45,00,000\nCurrent liabilities: 30,00,000'}
            className="form-input mb-3 w-full text-xs"
          />
          <button onClick={runCma} disabled={!cmaInputs.trim()} className="btn btn-primary flex items-center gap-2">
            <Sparkles size={15} /> Generate draft
          </button>
        </div>
      </div>

      <AiAssistModal
        open={showAnomalies}
        onClose={() => setShowAnomalies(false)}
        title="Filing anomaly scan"
        endpoint="/api/ai/anomalies"
        payload={{}}
        feature="anomalies"
      />

      <AiAssistModal
        open={showCma}
        onClose={() => setShowCma(false)}
        title="CMA draft"
        endpoint="/api/ai/cma-draft"
        payload={cmaPayload || {}}
        feature="cma-draft"
        saveEntity={{ entityType: 'cma', entityId: null }}
      />
    </div>
  )
}
