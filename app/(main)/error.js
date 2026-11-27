'use client'

import { useEffect } from 'react'
import Link from 'next/link'

export default function Error({ error, reset }) {
  useEffect(() => {
    console.error('Page error:', error)
  }, [error])

  return (
    <div className="card text-center py-16 border-red-200 bg-red-50/50">
      <h2 className="text-lg font-bold text-red-800">Something went wrong</h2>
      <p className="text-sm text-red-600 mt-1">This page could not be loaded. Please try again.</p>
      <div className="mt-5 flex justify-center gap-2">
        <button onClick={() => reset()} className="btn-primary">Try again</button>
        <Link href="/dashboard" className="btn-secondary">Go to Dashboard</Link>
      </div>
    </div>
  )
}
