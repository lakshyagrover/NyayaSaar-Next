'use client'

import { useEffect } from 'react'

export default function Error({ error, reset }) {
  useEffect(() => {
    console.error('Page error:', error)
  }, [error])

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 p-6">
      <div className="card max-w-md text-center">
        <h1 className="text-xl font-bold text-red-800">Something went wrong</h1>
        <p className="text-sm text-gray-600 mt-2">Please try again. If it keeps happening, reload the page.</p>
        <button onClick={() => reset()} className="btn-primary mt-5">Try again</button>
      </div>
    </div>
  )
}
