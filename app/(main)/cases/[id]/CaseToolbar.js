'use client'

import { useState, useTransition } from 'react'
import dynamic from 'next/dynamic'
import { deleteCase } from '@/app/actions/cases'

const EditCaseModal = dynamic(() => import('./EditCaseModal'), {
  loading: () => <p className="text-xs text-gray-500">Loading...</p>,
})

export default function CaseToolbar({ caseData }) {
  const [showEdit, setShowEdit] = useState(false)
  const [pending, startTransition] = useTransition()
  const [error, setError] = useState('')

  const handleDelete = () => {
    if (!window.confirm(`Are you sure you want to delete case "${caseData.caseNumber}"? All linked records will be permanently removed.`)) {
      return
    }
    startTransition(async () => {
      const result = await deleteCase(caseData.id)
      if (result?.error) setError(result.error)
    })
  }

  return (
    <div className="flex items-center gap-2">
      {error && <span className="text-xs text-red-600">{error}</span>}
      <button onClick={() => setShowEdit(true)} className="btn-secondary text-xs">✏️ Edit Case</button>
      <button onClick={handleDelete} disabled={pending} className="btn-danger text-xs">
        {pending ? 'Deleting...' : '🗑️ Delete'}
      </button>
      {showEdit && <EditCaseModal caseData={caseData} onClose={() => setShowEdit(false)} />}
    </div>
  )
}
