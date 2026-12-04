'use client'

import { useState, useTransition } from 'react'
import { deleteUser } from '@/app/actions/admin'
import ConfirmDialog from '@/components/ConfirmDialog'

export default function DeleteUserButton({ userId, email }) {
  const [pending, startTransition] = useTransition()
  const [error, setError] = useState('')
  const [confirmOpen, setConfirmOpen] = useState(false)

  const handleConfirm = () => {
    setError('')
    startTransition(async () => {
      const result = await deleteUser(userId)
      if (result?.error) setError(result.error)
      setConfirmOpen(false)
    })
  }

  return (
    <div className="flex items-center gap-2">
      <button onClick={() => setConfirmOpen(true)} disabled={pending} className="text-xs text-red-600 hover:underline disabled:opacity-50">
        {pending ? 'Deleting...' : 'Delete'}
      </button>
      {error && <span className="text-xs text-red-600">{error}</span>}

      <ConfirmDialog
        open={confirmOpen}
        title="Delete account?"
        message={`Delete account "${email}"? This removes all of their cases, summaries and hearings too.`}
        confirmLabel="Delete"
        pending={pending}
        onConfirm={handleConfirm}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  )
}
