'use client'

import { useActionState, useEffect, useState } from 'react'
import Link from 'next/link'
import { register } from '@/app/actions/auth'
import { ROLES, roleMeta } from '@/lib/roles'

export default function RegisterForm() {
  const [state, formAction, pending] = useActionState(register, {})
  const values = state.values || {}
  const [showToast, setShowToast] = useState(false)

  // The form stays visible on success so the panel never swaps out to a
  // full "check your email" screen -- just a small corner notice that
  // fades on its own, same spirit as the rest of the site's quiet styling.
  useEffect(() => {
    if (!state.ok) return
    setShowToast(true)
    const timer = setTimeout(() => setShowToast(false), 3000)
    return () => clearTimeout(timer)
  }, [state.ok, state.message])

  return (
    <div>
      {showToast && (
        <div className="fixed top-6 right-6 z-50 max-w-xs p-4 rounded-lg shadow-lg bg-white border border-primary-200 text-sm animate-toast-in">
          <p className="font-semibold text-primary-800 mb-1">Verification link sent ✉️</p>
          <p className="text-gray-600">{state.message}</p>
        </div>
      )}

      <h2 className="text-2xl font-bold text-court-navy mb-6">Register</h2>

      {state.error && (
        <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
          {state.error}
        </div>
      )}

      <form action={formAction} className="space-y-4">
        <div>
          <label htmlFor="name" className="form-label">Full Name</label>
          <input id="name" name="name" type="text" required defaultValue={values.name}
            className="form-input" placeholder="Advocate John Doe" />
        </div>

        <div>
          <label htmlFor="email" className="form-label">Email address</label>
          <input id="email" name="email" type="email" required defaultValue={values.email}
            className="form-input" placeholder="john@bar.com" />
          <p className="text-xs text-gray-400 mt-1">We'll send a verification link here.</p>
        </div>

        <div>
          <label htmlFor="password" className="form-label">Password</label>
          <input id="password" name="password" type="password" required minLength={8}
            autoComplete="new-password" className="form-input" placeholder="Min. 8 characters" />
        </div>

        <div>
          <label htmlFor="role" className="form-label">Role</label>
          <select id="role" name="role" defaultValue={values.role || 'ADVOCATE'} className="form-input">
            {ROLES.map((value) => (
              <option key={value} value={value}>{roleMeta(value).label}</option>
            ))}
          </select>
        </div>

        <button type="submit" disabled={pending} className="btn-primary w-full mt-2">
          {pending ? 'Creating account...' : 'Create account'}
        </button>
      </form>

      <p className="mt-5 text-center text-sm text-gray-500">
        Already have an account?{' '}
        <Link href="/login" className="font-medium text-primary-700 hover:underline">Sign in</Link>
      </p>
    </div>
  )
}
