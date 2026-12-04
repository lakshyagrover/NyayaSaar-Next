'use client'

import { useActionState, useEffect, useState } from 'react'
import Link from 'next/link'
import { login } from '@/app/actions/auth'

export default function LoginForm({ token = '', prefillEmail = '' }) {
  const [state, formAction, pending] = useActionState(login, { email: prefillEmail })
  const [showLinkToast, setShowLinkToast] = useState(false)
  const [showErrorToast, setShowErrorToast] = useState(false)

  // Same corner-toast treatment as the register page -- a verified-link
  // notice shouldn't push the form down or change the panel's height, so
  // it floats in a corner and fades out on its own instead of sitting
  // inline above the fields.
  useEffect(() => {
    if (!token || state.error) return
    setShowLinkToast(true)
    const timer = setTimeout(() => setShowLinkToast(false), 3000)
    return () => clearTimeout(timer)
  }, [token, state.error])

  // Login errors (wrong password, not registered, not verified) used to sit
  // in an inline red box above the form. That also becomes a corner toast
  // for the same reason, and auto-dismisses after 3s like every other
  // toast on the site; the close button still lets it be dismissed sooner.
  // Depends on the whole `state` object, not state.error -- useActionState
  // hands back a brand-new object on every submit even when the error text
  // is identical twice in a row (e.g. wrong password both times), but
  // depending on the string itself means React sees "no change" and skips
  // the effect, so a second identical error never re-shows the toast.
  useEffect(() => {
    if (!state.error) return
    setShowErrorToast(true)
    const timer = setTimeout(() => setShowErrorToast(false), 3000)
    return () => clearTimeout(timer)
  }, [state])

  return (
    <div>
      {showLinkToast && (
        <div className="fixed top-6 right-6 z-50 max-w-xs p-4 rounded-lg shadow-lg bg-white border border-primary-200 text-sm animate-toast-in">
          <p className="font-semibold text-primary-800 mb-1">Link verified ✓</p>
          <p className="text-gray-600">Enter your password below to activate your account and sign in.</p>
        </div>
      )}

      {showErrorToast && state.error && (
        <div className="fixed top-6 right-6 z-50 max-w-xs p-4 rounded-lg shadow-lg bg-white border border-red-200 text-sm animate-toast-in">
          <div className="flex items-start justify-between gap-2">
            <p className="font-semibold text-red-700">{state.error}</p>
            <button
              type="button"
              onClick={() => setShowErrorToast(false)}
              aria-label="Dismiss"
              className="text-gray-400 hover:text-gray-600 leading-none text-base"
            >
              ×
            </button>
          </div>
          {state.notRegistered && (
            <div className="mt-2">
              <Link href="/register" className="font-semibold text-primary-700 underline">Create an account →</Link>
            </div>
          )}
          {state.notVerified && (
            <div className="mt-2">
              <Link href="/register" className="font-semibold text-primary-700 underline">Resend verification link →</Link>
            </div>
          )}
        </div>
      )}

      <h2 className="text-2xl font-bold text-court-navy mb-6">Sign in to your account</h2>

      <form action={formAction} className="space-y-4">
        <input type="hidden" name="token" value={token} />

        <div>
          <label htmlFor="email" className="form-label">Email address</label>
          <input
            id="email" name="email" type="email" required autoComplete="email"
            defaultValue={state.email ?? prefillEmail} className="form-input" placeholder="judge@districtcourt.gov.in"
          />
        </div>

        <div>
          <label htmlFor="password" className="form-label">Password</label>
          <input
            id="password" name="password" type="password" required autoComplete="current-password"
            className="form-input" placeholder="••••••••"
          />
        </div>

        <button type="submit" disabled={pending} className="btn-primary w-full mt-2">
          {pending ? 'Signing in...' : token ? 'Activate & sign in' : 'Sign in'}
        </button>
      </form>

      <p className="mt-5 text-center text-sm text-gray-500">
        Don&apos;t have an account?{' '}
        <Link href="/register" className="font-medium text-primary-700 hover:underline">Register</Link>
      </p>
    </div>
  )
}
