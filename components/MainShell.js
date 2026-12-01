'use client'

import { useState } from 'react'
import Sidebar from './Sidebar'

// Tried a few watermark/texture treatments for the main content area
// (corner motifs, a repeating emblem tile, a fine grid texture) -- none
// landed right, so this area is back to the plain court-cream background
// with no added pattern.

function MenuIcon({ className = 'w-6 h-6' }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}
      strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 6h16M4 12h16M4 18h16" />
    </svg>
  )
}

export default function MainShell({ user, children }) {
  const [mobileOpen, setMobileOpen] = useState(false)

  return (
    <div className="h-screen flex bg-court-cream overflow-hidden">
      {mobileOpen && (
        <div
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 z-40 bg-black/50 md:hidden"
        />
      )}

      <Sidebar user={user} mobileOpen={mobileOpen} onNavigate={() => setMobileOpen(false)} />

      <main className="flex-1 h-screen overflow-y-auto min-w-0">
        <div className="md:hidden flex items-center gap-3 h-16 px-4 border-b border-gray-200 bg-white sticky top-0 z-30">
          <button
            onClick={() => setMobileOpen(true)}
            className="p-2 rounded-lg hover:bg-gray-100 text-court-navy"
            aria-label="Open menu"
          >
            <MenuIcon />
          </button>
          <span className="font-serif text-base font-bold text-court-navy">NyayaSaar</span>
        </div>
        <div className="max-w-7xl mx-auto p-4 sm:p-6">{children}</div>
      </main>
    </div>
  )
}
