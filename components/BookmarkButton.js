'use client'

import { useState, useTransition } from 'react'
import { toggleCaseBookmark } from '@/app/actions/cases'

// Star toggle for a Case. Optimistic -- flips locally right away and lets
// the server action confirm/correct in the background, so clicking it
// never has a visible lag.
export default function BookmarkButton({ caseId, bookmarked, className = '' }) {
  const [optimistic, setOptimistic] = useState(bookmarked)
  const [pending, startTransition] = useTransition()

  const handleClick = (e) => {
    e.preventDefault()
    e.stopPropagation()
    const next = !optimistic
    setOptimistic(next)
    startTransition(async () => {
      const result = await toggleCaseBookmark(caseId)
      if (result?.error) setOptimistic(!next)
    })
  }

  return (
    <button
      onClick={handleClick}
      disabled={pending}
      title={optimistic ? 'Remove bookmark' : 'Bookmark this case'}
      aria-label={optimistic ? 'Remove bookmark' : 'Bookmark this case'}
      aria-pressed={optimistic}
      // No disabled:opacity-50 here -- the color already flips instantly
      // (optimistic state), so dimming while the request is in flight just
      // made it look like the color changed twice: once on click, then
      // again when it un-dims a moment later as the server call finishes.
      className={`text-lg leading-none transition-colors ${
        optimistic ? 'text-primary-700' : 'text-gray-300 hover:text-gray-400'
      } ${className}`}
    >
      {optimistic ? '★' : '☆'}
    </button>
  )
}
