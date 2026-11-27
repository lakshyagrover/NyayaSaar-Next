'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { uploadJudgment } from '@/app/actions/cases'
import { formatFileSize } from '@/lib/format'

const MAX_SIZE_MB = 20
const MAX_BYTES = MAX_SIZE_MB * 1024 * 1024

export default function UploadForm() {
  const router = useRouter()
  const [file, setFile] = useState(null)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState(null)
  const [result, setResult] = useState(null)

  useEffect(() => {
    if (!result?.caseId) return
    const timer = setTimeout(() => router.push(`/cases/${result.caseId}`), 2200)
    return () => clearTimeout(timer)
  }, [result, router])

  const handleFileChange = (e) => {
    setError(null)
    const selected = e.target.files?.[0]
    if (!selected) return

    if (!selected.name.toLowerCase().endsWith('.pdf') || (selected.type && selected.type !== 'application/pdf')) {
      setFile(null)
      setError('Only PDF files are supported. Please select a valid .pdf judgment file.')
      return
    }
    if (selected.size === 0) {
      setFile(null)
      setError('The selected file is empty (0 bytes).')
      return
    }
    if (selected.size > MAX_BYTES) {
      setFile(null)
      setError(`File size (${(selected.size / (1024 * 1024)).toFixed(1)} MB) exceeds the maximum allowed limit of ${MAX_SIZE_MB} MB.`)
      return
    }
    setFile(selected)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError(null)
    setResult(null)

    const formData = new FormData(e.currentTarget)
    if (!file) {
      setError('Please select a PDF judgment file to upload.')
      return
    }
    if (!String(formData.get('title')).trim() || !String(formData.get('caseNumber')).trim()) {
      setError('Case Title and Case Number are required.')
      return
    }
    formData.set('file', file)

    setUploading(true)
    const res = await uploadJudgment(formData)
    if (res.error) {
      setError(res.error)
      setUploading(false)
      return
    }
    setResult(res)
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <Link href="/cases" className="text-xs text-primary-700 hover:underline">← All Cases</Link>
        <h1 className="text-3xl font-bold text-court-navy mt-2">Upload Judgment</h1>
        <p className="mt-1 text-sm text-gray-500">Add a judgment PDF. We extract the text so you can generate an AI summary.</p>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm flex items-start gap-3">
          <div className="flex-1">
            <p className="font-semibold">Upload failed</p>
            <p className="mt-0.5">{error}</p>
          </div>
          <button type="button" onClick={() => setError(null)} className="text-red-500 hover:text-red-700 font-bold">✕</button>
        </div>
      )}

      {result && (
        <div className="p-4 rounded-xl bg-green-50 border border-green-200 text-green-800 text-sm">
          <div className="flex items-center justify-between gap-3">
            <p className="font-semibold">Uploaded successfully</p>
            <Link href={`/cases/${result.caseId}`} className="btn-primary text-xs py-1.5 px-3">Go to Case →</Link>
          </div>
          <p className="mt-2 text-xs">
            {result.textLength > 0
              ? `${result.textLength.toLocaleString()} characters extracted from ${result.pages} page(s).`
              : 'Scanned PDF detected (no text layer found).'}
          </p>
          <p className="text-xs text-green-700 mt-1 animate-pulse">Completed! Redirecting to Case Details...</p>
        </div>
      )}

      <form onSubmit={handleSubmit} className="card p-0 overflow-hidden">
        <div className="p-6 border-b border-gray-100">
          <h2 className="text-base font-semibold text-court-navy">1. Judgment PDF</h2>
          <p className="text-xs text-gray-500 mb-4">PDF only, up to {MAX_SIZE_MB} MB.</p>

          <label
            className={`flex flex-col items-center justify-center w-full h-44 border-2 border-dashed rounded-xl cursor-pointer transition-colors ${
              file ? 'border-primary-400 bg-primary-50' : 'border-gray-200 bg-gray-50 hover:border-primary-300 hover:bg-primary-50'
            } ${uploading ? 'opacity-50 pointer-events-none' : ''}`}
          >
            <div className="w-12 h-12 rounded-full bg-white border border-primary-100 flex items-center justify-center text-xs font-bold tracking-wide text-primary-700 mb-2">
              PDF
            </div>
            {file ? (
              <>
                <p className="text-sm font-semibold text-primary-800 px-4 text-center break-all">{file.name}</p>
                <p className="text-xs text-gray-500 mt-1">{formatFileSize(file.size)} · Click to change</p>
              </>
            ) : (
              <>
                <p className="text-sm font-medium text-gray-700">Click to choose a PDF</p>
                <p className="text-xs text-gray-400 mt-1">or drag and drop it here</p>
              </>
            )}
            <input type="file" accept=".pdf,application/pdf" className="hidden" disabled={uploading} onChange={handleFileChange} />
          </label>
        </div>

        <div className="p-6 space-y-4">
          <div>
            <h2 className="text-base font-semibold text-court-navy">2. Case Details</h2>
            <p className="text-xs text-gray-500">Fields marked * are required.</p>
          </div>

          <div>
            <label htmlFor="title" className="form-label">Case Title / Parties *</label>
            <input id="title" name="title" type="text" required disabled={uploading}
              placeholder="e.g. State of Delhi vs. Ramesh Kumar" className="form-input" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="caseNumber" className="form-label">Case Number *</label>
              <input id="caseNumber" name="caseNumber" type="text" required disabled={uploading}
                placeholder="e.g. CRL-2024-0042" className="form-input" />
            </div>
            <div>
              <label htmlFor="caseType" className="form-label">Category</label>
              <select id="caseType" name="caseType" defaultValue="Criminal" disabled={uploading} className="form-input">
                <option value="Criminal">Criminal</option>
                <option value="Civil">Civil</option>
                <option value="Constitutional">Constitutional</option>
                <option value="Commercial">Commercial</option>
                <option value="Family">Family</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="court" className="form-label">Court</label>
              <input id="court" name="court" type="text" disabled={uploading}
                placeholder="e.g. Tis Hazari District Court" className="form-input" />
            </div>
            <div>
              <label htmlFor="date" className="form-label">Judgment Date</label>
              <input id="date" name="date" type="date" min="1950-01-01" max="2100-12-31" disabled={uploading} className="form-input" />
            </div>
          </div>
        </div>

        <div className="px-6 py-4 bg-gray-50 border-t border-gray-100 flex items-center justify-end gap-2">
          <Link href="/cases" className="btn-secondary">Cancel</Link>
          <button type="submit" disabled={uploading || !file} className="btn-primary">
            {uploading ? 'Uploading and extracting text...' : '⬆️ Upload Judgment'}
          </button>
        </div>
      </form>
    </div>
  )
}
