'use client'

import { useActionState } from 'react'
import { updateProfile, changePassword } from '@/app/actions/profile'
import { PROFILE_FIELD_META } from '@/lib/roles'

function Message({ state }) {
  if (!state.error && !state.message) return null
  return (
    <div
      className={`mb-4 p-3 rounded-lg text-sm ${
        state.error ? 'bg-red-50 text-red-700 border border-red-200' : 'bg-green-50 text-green-700 border border-green-200'
      }`}
    >
      {state.error || state.message}
    </div>
  )
}

export default function ProfileForms({ user, roleFields }) {
  const [profileState, profileAction, profilePending] = useActionState(updateProfile, {})
  const [pwState, pwAction, pwPending] = useActionState(changePassword, {})

  return (
    <>
      <div className="card">
        <h2 className="font-semibold text-gray-800 mb-5">Edit Profile</h2>
        <Message state={profileState} />

        <form action={profileAction} className="space-y-4">
          <div>
            <label htmlFor="name" className="form-label">Full Name</label>
            <input id="name" name="name" required defaultValue={user.name} className="form-input" />
          </div>
          <div>
            <label htmlFor="email" className="form-label">Email</label>
            <input id="email" name="email" type="email" required defaultValue={user.email} className="form-input" />
          </div>

          {roleFields.length > 0 && (
            <div className="pt-2 border-t border-gray-100">
              <p className="text-xs font-medium text-gray-500 mb-3">Professional Details</p>
              <div className="space-y-4">
                {roleFields.map((field) => {
                  const meta = PROFILE_FIELD_META[field]
                  if (meta.multiline) {
                    return (
                      <div key={field}>
                        <label htmlFor={field} className="form-label">{meta.label}</label>
                        <textarea
                          id={field}
                          name={field}
                          rows={3}
                          defaultValue={user[field] ?? ''}
                          placeholder={meta.placeholder}
                          className="form-input resize-none"
                        />
                      </div>
                    )
                  }
                  return (
                    <div key={field}>
                      <label htmlFor={field} className="form-label">{meta.label}</label>
                      <input
                        id={field}
                        name={field}
                        type={field === 'enrollmentYear' ? 'number' : 'text'}
                        defaultValue={user[field] ?? ''}
                        placeholder={meta.placeholder}
                        className="form-input"
                      />
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          <button type="submit" disabled={profilePending} className="btn-primary">
            {profilePending ? 'Saving...' : 'Save Changes'}
          </button>
        </form>
      </div>

      <div className="card">
        <h2 className="font-semibold text-gray-800 mb-5">Change Password</h2>
        <Message state={pwState} />

        <form action={pwAction} className="space-y-4">
          <div>
            <label htmlFor="currentPassword" className="form-label">Current Password</label>
            <input id="currentPassword" name="currentPassword" type="password" required autoComplete="current-password" className="form-input" />
          </div>
          <div>
            <label htmlFor="newPassword" className="form-label">New Password</label>
            <input id="newPassword" name="newPassword" type="password" minLength={8} required autoComplete="new-password" className="form-input" />
            <p className="text-xs text-gray-400 mt-1">At least 8 characters.</p>
          </div>
          <div>
            <label htmlFor="confirmPassword" className="form-label">Confirm New Password</label>
            <input id="confirmPassword" name="confirmPassword" type="password" required autoComplete="new-password" className="form-input" />
          </div>
          <button type="submit" disabled={pwPending} className="btn-primary">
            {pwPending ? 'Changing...' : 'Change Password'}
          </button>
        </form>
      </div>
    </>
  )
}
