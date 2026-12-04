'use client'

import { useState, useTransition } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import CitationGroups from '@/components/CitationGroups'
import { toggleSummaryReviewed } from '@/app/actions/cases'

const SECTIONS = [
  ['caseOverview', '1. Case Overview'],
  ['importantFacts', '2. Important Material Facts'],
  ['legalIssues', '3. Legal Issues & Questions of Law Framed'],
  ['petitionerArguments', '4. Arguments of the Petitioner / Appellant'],
  ['respondentArguments', '5. Arguments of the Respondent / Defendant'],
  ['courtReasoning', '6. Court’s Findings & Legal Reasoning'],
  ['finalDecision', '7. Final Judgment & Operative Order'],
  ['legalPrinciples', '8. Important Legal Principles & Ratio Decidendi'],
]

const DISCLAIMER =
  'This summary is an AI-generated study aid designed for legal research and educational reference. It does not constitute formal legal advice.'

export default function SummaryView({ caseId, hasText, summary, citations, heading }) {
  const router = useRouter()
  const [generating, setGenerating] = useState(false)
  const [error, setError] = useState(null)
  const [successMsg, setSuccessMsg] = useState(null)
  const [reviewed, setReviewed] = useState(!!summary?.reviewed)
  const [reviewPending, startReviewTransition] = useTransition()

  const handleToggleReviewed = () => {
    const next = !reviewed
    setReviewed(next)
    startReviewTransition(async () => {
      const result = await toggleSummaryReviewed(caseId)
      if (result?.error) setReviewed(!next)
    })
  }

  const handleGenerate = async () => {
    setGenerating(true)
    setError(null)
    setSuccessMsg(null)

    try {
      const res = await fetch('/api/summarize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ caseId }),
      })
      const data = await res.json().catch(() => ({}))

      if (!res.ok) {
        setError({ code: data.code, message: data.message || 'Failed to generate summary. Please try again.' })
      } else {
        setSuccessMsg(data.message)
        router.refresh()
      }
    } catch {
      setError({ message: 'Could not reach the server. Please check your connection.' })
    } finally {
      setGenerating(false)
    }
  }

  const handleDownload = () => {
    if (!summary) return
    const lines = [
      heading.title || 'Judgment Summary', heading.caseNumber || '', '',
      '1. Case Overview', summary.caseOverview, '',
      '2. Important Material Facts', summary.importantFacts, '',
      '3. Legal Issues', summary.legalIssues, '',
      "4. Petitioner's Arguments", summary.petitionerArguments, '',
      "5. Respondent's Arguments", summary.respondentArguments, '',
      "6. Court's Reasoning", summary.courtReasoning, '',
      '7. Final Judgment & Operative Order', summary.finalDecision, '',
      '8. Legal Principles / Ratio Decidendi', summary.legalPrinciples, '',
      DISCLAIMER,
    ]
    const blob = new Blob([lines.join('\n')], { type: 'text/plain' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${heading.caseNumber || 'case'}-summary.txt`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <>
      <div className="card">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-2 flex-wrap">
              <span className="text-xs text-gray-500">{heading.caseNumber}</span>
              {hasText ? (
                <span className="status text-green-700">Extracted Text Available</span>
              ) : (
                <span className="status text-amber-600">OCR Pending</span>
              )}
              {summary && <span className="status text-primary-700">Summary Active</span>}
            </div>
            <h1 className="text-2xl font-bold text-gray-900 font-serif">{heading.title}</h1>
            <p className="text-sm text-gray-500 mt-1">{heading.court} • Judgment Date: {heading.date}</p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={handleGenerate}
              disabled={generating || !hasText}
              className={`${summary ? 'btn-secondary' : 'btn-primary'} text-xs`}
            >
              {generating
                ? summary ? 'Regenerating...' : 'Analyzing Judgment...'
                : summary ? '🔄 Regenerate Summary' : '⚡ Generate AI Summary'}
            </button>
            {summary && (
              <button onClick={handleDownload} className="btn-secondary text-xs">
                ⬇️ Download Summary
              </button>
            )}
          </div>
        </div>
      </div>

      {successMsg && (
        <div className="p-4 rounded-xl text-sm bg-green-50 text-green-800 border border-green-200 flex items-center justify-between">
          <span>✓ {successMsg}</span>
          <button onClick={() => setSuccessMsg(null)} className="font-bold ml-4 hover:opacity-75">✕</button>
        </div>
      )}

      {error && (
        <div
          className={`p-5 rounded-xl text-sm border ${
            error.code === 'NO_EXTRACTED_TEXT'
              ? 'bg-amber-50 border-amber-300 text-amber-900'
              : error.code === 'API_KEY_NOT_CONFIGURED'
              ? 'bg-purple-50 border-purple-300 text-purple-900'
              : 'bg-red-50 border-red-300 text-red-900'
          }`}
        >
          <div className="flex items-start gap-3">
            <div className="flex-1">
              <h3 className="font-bold text-sm">
                {error.code === 'NO_EXTRACTED_TEXT'
                  ? 'Digital Text Layer Missing (Scanned PDF)'
                  : error.code === 'API_KEY_NOT_CONFIGURED'
                  ? 'AI Summary Unavailable'
                  : 'AI Summarization Notice'}
              </h3>
              <p className="mt-1 text-xs leading-relaxed">{error.message}</p>
              {error.code === 'NO_EXTRACTED_TEXT' && (
                <Link href={`/cases/${caseId}`} className="inline-block mt-3 text-xs font-semibold underline">
                  Go to Case Details to inspect or enter judgment text →
                </Link>
              )}
            </div>
            <button onClick={() => setError(null)} className="text-gray-500 hover:text-gray-700 font-bold ml-2">✕</button>
          </div>
        </div>
      )}

      {generating && (
        <div className="card text-center py-12 border-primary-200 bg-primary-50/20">
          <div className="w-10 h-10 border-4 border-primary-600 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          <h2 className="text-lg font-bold text-gray-900">Analyzing Judgment with AI</h2>
          <p className="text-xs text-gray-600 mt-1 max-w-md mx-auto">
            Extracting facts, legal issues, arguments, ratio decidendi, and operative orders... Long judgments can take a few minutes. Please keep this page open.
          </p>
        </div>
      )}

      {summary && !generating && (
        <div className="space-y-6">
          <div className="bg-primary-50 border border-primary-100 rounded-xl p-4 text-xs text-primary-900">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-semibold">Legal Study Aid & Research Disclaimer</p>
                <p className="mt-0.5 text-primary-800 leading-relaxed">{DISCLAIMER}</p>
                <p className="text-[11px] text-primary-700 mt-1">
                  Generated on: {new Date(summary.generatedAt).toLocaleString('en-IN')}
                </p>
              </div>
              <button
                onClick={handleToggleReviewed}
                disabled={reviewPending}
                className={`shrink-0 text-xs font-semibold px-3 py-1.5 rounded-lg border transition-colors disabled:opacity-50 ${
                  reviewed
                    ? 'bg-green-100 text-green-800 border-green-300'
                    : 'bg-white text-primary-800 border-primary-300 hover:bg-primary-100'
                }`}
              >
                {reviewed ? '✓ Reviewed' : 'Mark as Reviewed'}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-5">
            {SECTIONS.map(([field, title]) => (
              <div key={field} className="card border-l-4 border-l-primary-700">
                <h2 className="font-semibold text-court-navy mb-2 text-base">{title}</h2>
                <div
                  className={`text-sm leading-relaxed whitespace-pre-wrap ${
                    field === 'finalDecision' ? 'text-gray-900 font-medium' : 'text-gray-800'
                  }`}
                >
                  {summary[field]}
                </div>
              </div>
            ))}
          </div>

          <div className="card">
            <h2 className="font-semibold text-gray-900 mb-3 flex items-center gap-2 text-base">
              📚 Legal Citations
              <span className="text-sm font-normal text-gray-400">{citations.length}</span>
            </h2>
            {citations.length > 0 ? (
              <CitationGroups citations={citations} />
            ) : (
              <p className="text-xs text-gray-500 italic">
                No external precedent citations or statutory citations were flagged in this judgment text.
              </p>
            )}
          </div>
        </div>
      )}

      {!summary && !generating && (
        <div className="card flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-court-navy">No Summary Generated Yet</h2>
            <p className="text-xs text-gray-500 mt-1 max-w-md">
              Generate a structured case brief highlighting facts, issues, arguments, reasoning, and final decisions using AI.
            </p>
          </div>
          {hasText ? (
            <button onClick={handleGenerate} className="btn-primary text-sm shrink-0">⚡ Generate AI Summary Now</button>
          ) : (
            <div className="p-3 rounded-lg bg-amber-50 text-amber-800 text-xs border border-amber-200 shrink-0">
              Judgment text is not available (OCR Pending). Please upload a digital PDF or edit the case text.
            </div>
          )}
        </div>
      )}
    </>
  )
}
