import { requireUser } from '@/lib/session'
import { roleMeta, PROFILE_FIELD_META } from '@/lib/roles'
import ProfileForms from './ProfileForms'

export const metadata = { title: 'Profile' }

export default async function ProfilePage() {
  const user = await requireUser()
  const meta = roleMeta(user.role)

  const filledFields = meta.profileFields.filter((field) => {
    const value = user[field]
    return value !== null && value !== undefined && String(value).trim() !== ''
  })

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Profile</h1>
        <p className="text-sm text-gray-500 mt-1">Manage your account information.</p>
      </div>

      <div className="card flex items-center gap-5">
        <div className="w-16 h-16 rounded-full bg-primary-100 flex items-center justify-center text-2xl font-bold text-primary-700">
          {user.name[0]?.toUpperCase() || '?'}
        </div>
        <div>
          <p className="font-semibold text-gray-800">{user.name}</p>
          <p className="text-sm text-gray-500">{user.email}</p>
          <div className="flex items-center gap-2 mt-1.5">
            <span className="badge badge-blue">{meta.label}</span>
            <span className="badge badge-green">✓ Email verified</span>
          </div>
        </div>
      </div>

      {filledFields.length > 0 && (
        <div className="card">
          <h2 className="font-semibold text-gray-800 mb-4">Professional Details</h2>
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            {filledFields.map((field) => (
              <div key={field} className={field === 'bio' ? 'sm:col-span-2' : ''}>
                <dt className="text-xs text-gray-500">{PROFILE_FIELD_META[field]?.label}</dt>
                <dd className="font-medium text-gray-900 mt-0.5 whitespace-pre-wrap">{user[field]}</dd>
              </div>
            ))}
          </dl>
        </div>
      )}

      <ProfileForms user={user} roleFields={meta.profileFields} />
    </div>
  )
}
