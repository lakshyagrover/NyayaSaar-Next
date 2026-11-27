'use client'

import { useState, useTransition } from 'react'
import { reExtractText } from '@/app/actions/cases'

export default function ReExtractButton({ caseId }) {
  const [pending, startTransition] = useTransition()
  const [message, setMessage] = useState(null)

  const handleClick = () => {
    setMessage(null)
    startTransition(async () => {
      const result = await reExtractText(caseId)
      setMessage(result.error ? { type: 'error', text: result.error } : { type: 'success', text: result.message })
    })
  }

  return (
    <>
      <button onClick={handleClick} disabled={pending} className="btn-secondary text-xs">
        {pending ? 'Extracting...' : '🔄 Re-extract Digital Text'}
      </button>
      {message && (
        <span className={`text-xs ${message.type === 'error' ? 'text-red-600' : 'text-green-700'}`}>{message.text}</span>
      )}
    </>
  )
}
