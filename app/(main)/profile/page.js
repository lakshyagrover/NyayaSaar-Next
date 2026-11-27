import { requireUser } from '@/lib/session'
import ProfileForms from './ProfileForms'

export const metadata = { title: 'Profile' }

export default async function ProfilePage() {
  const user = await requireUser()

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
          <span className="badge badge-blue mt-1">{user.role.replace('_', ' ')}</span>
        </div>
      </div>

      <ProfileForms user={user} />
    </div>
  )
}
