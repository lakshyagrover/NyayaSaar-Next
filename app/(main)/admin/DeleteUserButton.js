'use client'

import { useState, useTransition } from 'react'
import { deleteUser } from '@/app/actions/admin'

export default function DeleteUserButton({ userId, email }) {
  const [pending, startTransition] = useTransition()
  const [error, setError] = useState('')

  const handleDelete = () => {
    if (!window.confirm(`Delete account "${email}"? This removes all of their cases, summaries and hearings too.`)) {
      return
    }
    setError('')
    startTransition(async () => {
      const result = await deleteUser(userId)
      if (result?.error) setError(result.error)
    })
  }

  return (
    <div className="flex items-center gap-2">
      <button onClick={handleDelete} disabled={pending} className="text-xs text-red-600 hover:underline disabled:opacity-50">
        {pending ? 'Deleting...' : 'Delete'}
      </button>
      {error && <span className="text-xs text-red-600">{error}</span>}
    </div>
  )
}
