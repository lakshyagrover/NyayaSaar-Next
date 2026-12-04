'use client'

import { useState, useTransition } from 'react'
import { toggleCitationBookmark } from '@/app/actions/cases'

// Same optimistic star pattern as BookmarkButton, but for a single
// Citation row inside CitationGroups.
export default function CitationBookmarkButton({ citationId, bookmarked }) {
  const [optimistic, setOptimistic] = useState(bookmarked)
  const [pending, startTransition] = useTransition()

  const handleClick = () => {
    const next = !optimistic
    setOptimistic(next)
    startTransition(async () => {
      const result = await toggleCitationBookmark(citationId)
      if (result?.error) setOptimistic(!next)
    })
  }

  return (
    <button
      onClick={handleClick}
      disabled={pending}
      title={optimistic ? 'Remove bookmark' : 'Bookmark this citation'}
      aria-label={optimistic ? 'Remove bookmark' : 'Bookmark this citation'}
      aria-pressed={optimistic}
      // No disabled:opacity-50 -- same reason as BookmarkButton: the color
      // already flips instantly, so dimming during the request just made
      // it look like it changed color twice.
      className={`text-sm leading-none shrink-0 transition-colors ${
        optimistic ? 'text-primary-700' : 'text-gray-300 hover:text-gray-400'
      }`}
    >
      {optimistic ? '★' : '☆'}
    </button>
  )
}
