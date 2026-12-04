'use client'

import { useEffect, useState } from 'react'
import { useRouter, useSearchParams, usePathname } from 'next/navigation'
import Sidebar from './Sidebar'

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
  const [showWelcomeToast, setShowWelcomeToast] = useState(false)
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  // A fresh sign-in redirects here with ?welcome=1. Same corner-toast
  // treatment as the auth pages. Stripping the query param right away
  // (so refreshing never re-triggers it) makes searchParams change again,
  // which would re-run an effect depending on it -- so the dismiss timer
  // lives in its own effect below, keyed only on showWelcomeToast, so
  // that URL change can't cancel it before it fires.
  useEffect(() => {
    if (searchParams.get('welcome') !== '1') return
    setShowWelcomeToast(true)
    router.replace(pathname, { scroll: false })
  }, [searchParams, pathname, router])

  useEffect(() => {
    if (!showWelcomeToast) return
    const timer = setTimeout(() => setShowWelcomeToast(false), 3000)
    return () => clearTimeout(timer)
  }, [showWelcomeToast])

  return (
    <div className="h-screen flex bg-court-cream overflow-hidden">
      {showWelcomeToast && (
        <div className="fixed top-6 right-6 z-50 max-w-xs p-4 rounded-lg shadow-lg bg-white border border-primary-200 text-sm animate-toast-in">
          <p className="font-semibold text-primary-800 mb-1">Welcome back, {user.name.split(' ')[0]} 👋</p>
          <p className="text-gray-600">You've successfully signed in.</p>
        </div>
      )}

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
