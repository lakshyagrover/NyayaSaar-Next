'use client'

import { useActionState } from 'react'
import Link from 'next/link'
import { login } from '@/app/actions/auth'

export default function LoginForm() {
  const [state, formAction, pending] = useActionState(login, {})

  return (
    <div>
      <h2 className="text-2xl font-bold text-court-navy mb-6">Sign in to your account</h2>

      {state.error && (
        <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
          {state.error}
          {state.notRegistered && (
            <div className="mt-2">
              <Link href="/register" className="font-semibold underline">Create an account →</Link>
            </div>
          )}
        </div>
      )}

      <form action={formAction} className="space-y-4">
        <div>
          <label htmlFor="email" className="form-label">Email address</label>
          <input
            id="email" name="email" type="email" required autoComplete="email"
            defaultValue={state.email} className="form-input" placeholder="judge@districtcourt.gov.in"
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
          {pending ? 'Signing in...' : 'Sign in'}
        </button>
      </form>

      <p className="mt-5 text-center text-sm text-gray-500">
        Don&apos;t have an account?{' '}
        <Link href="/register" className="font-medium text-primary-700 hover:underline">Register</Link>
      </p>
    </div>
  )
}
