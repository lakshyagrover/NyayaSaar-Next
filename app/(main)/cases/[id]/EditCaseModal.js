'use client'

import { useState } from 'react'
import { updateCase } from '@/app/actions/cases'

export default function EditCaseModal({ caseData, onClose }) {
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [form, setForm] = useState({
    title: caseData.title,
    caseNumber: caseData.caseNumber,
    court: caseData.court || '',
    judgmentDate: caseData.judgmentDate ? new Date(caseData.judgmentDate).toISOString().slice(0, 10) : '',
    caseType: caseData.caseType || 'Civil',
    status: caseData.status,
    extractedText: caseData.extractedText || '',
  })

  const setField = (e) => setForm({ ...form, [e.target.name]: e.target.value })

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSaving(true)
    setError('')
    const result = await updateCase(caseData.id, form)
    setSaving(false)
    if (result.error) {
      setError(result.error)
      return
    }
    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="bg-white rounded-xl shadow-xl max-w-xl w-full p-6 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between pb-3 border-b border-gray-200">
          <h2 className="text-lg font-bold text-gray-900">Edit Case Details</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-xl font-bold" aria-label="Close">✕</button>
        </div>

        {error && (
          <div className="mt-4 p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">{error}</div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label htmlFor="edit-title" className="form-label">Case Title *</label>
            <input id="edit-title" name="title" required value={form.title} onChange={setField} className="form-input" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="edit-number" className="form-label">Case Number *</label>
              <input id="edit-number" name="caseNumber" required value={form.caseNumber} onChange={setField}
                className="form-input font-mono text-xs" />
            </div>
            <div>
              <label htmlFor="edit-type" className="form-label">Case Type</label>
              <input id="edit-type" name="caseType" value={form.caseType} onChange={setField} className="form-input" />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="edit-court" className="form-label">Court</label>
              <input id="edit-court" name="court" value={form.court} onChange={setField} className="form-input" />
            </div>
            <div>
              <label htmlFor="edit-date" className="form-label">Judgment Date</label>
              <input id="edit-date" name="judgmentDate" type="date" min="1950-01-01" max="2100-12-31"
                value={form.judgmentDate} onChange={setField} className="form-input" />
            </div>
          </div>

          <div>
            <label htmlFor="edit-status" className="form-label">Status</label>
            <select id="edit-status" name="status" value={form.status} onChange={setField} className="form-input">
              <option value="PENDING">Pending</option>
              <option value="PROCESSING">Processing</option>
              <option value="COMPLETED">Completed</option>
              <option value="FAILED">Failed</option>
            </select>
          </div>

          <div>
            <label htmlFor="edit-text" className="form-label">Extracted Judgment Text</label>
            <textarea id="edit-text" name="extractedText" rows={6} value={form.extractedText} onChange={setField}
              placeholder="Paste legal judgment or order text here..." className="form-input font-mono text-xs" />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-gray-100">
            <button type="button" onClick={onClose} className="btn-secondary" disabled={saving}>Cancel</button>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? 'Saving Changes...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
