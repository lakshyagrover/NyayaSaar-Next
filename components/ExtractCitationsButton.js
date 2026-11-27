'use client'

import { useState, useTransition } from 'react'
import { extractCitations } from '@/app/actions/cases'

export default function ExtractCitationsButton({ caseId, disabled }) {
  const [pending, startTransition] = useTransition()
  const [message, setMessage] = useState(null)

  const handleClick = () => {
    setMessage(null)
    startTransition(async () => {
      const result = await extractCitations(caseId)
      setMessage(result.error ? { type: 'error', text: result.error } : { type: 'success', text: result.message })
    })
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <button
        onClick={handleClick}
        disabled={pending || disabled}
        title={disabled ? 'Upload a digital PDF first to extract citations' : ''}
        className="btn-secondary text-xs flex items-center gap-1"
      >
        {pending ? (
          <>
            <span className="w-3 h-3 border-2 border-gray-400 border-t-transparent rounded-full animate-spin" />
            Extracting...
          </>
        ) : '🔄 Extract Citations'}
      </button>
      {message && (
        <p className={`text-xs ${message.type === 'error' ? 'text-red-600' : 'text-green-700'}`}>{message.text}</p>
      )}
    </div>
  )
}
