import { prisma } from '@/lib/prisma'
import { requireAdmin } from '@/lib/session'
import { formatDate } from '@/lib/format'
import DeleteUserButton from './DeleteUserButton'

export const metadata = { title: 'Admin' }

export default async function AdminPage() {
  const admin = await requireAdmin()

  const [users, caseCount, summaryCount] = await Promise.all([
    prisma.user.findMany({
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        emailVerified: true,
        createdAt: true,
        _count: { select: { cases: true, hearings: true } },
      },
    }),
    prisma.case.count(),
    prisma.summary.count(),
  ])

  const pendingCount = users.filter((u) => !u.emailVerified).length

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-court-navy">Admin</h1>
        <p className="text-sm text-gray-500 mt-1">
          All registered users. Only accounts with the ADMIN role can open this page.
        </p>
      </div>

      <div className="grid grid-cols-4 gap-4">
        <div className="card text-center">
          <p className="text-2xl font-bold text-court-navy">{users.length}</p>
          <p className="text-xs text-gray-500 mt-1">Registered Users</p>
        </div>
        <div className="card text-center">
          <p className="text-2xl font-bold text-amber-600">{pendingCount}</p>
          <p className="text-xs text-gray-500 mt-1">Pending Verification</p>
        </div>
        <div className="card text-center">
          <p className="text-2xl font-bold text-court-navy">{caseCount}</p>
          <p className="text-xs text-gray-500 mt-1">Cases Uploaded</p>
        </div>
        <div className="card text-center">
          <p className="text-2xl font-bold text-court-navy">{summaryCount}</p>
          <p className="text-xs text-gray-500 mt-1">Summaries Generated</p>
        </div>
      </div>

      <div className="card p-0 overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-primary-50 text-left text-xs text-primary-800">
            <tr>
              <th className="px-4 py-3 font-semibold">Name</th>
              <th className="px-4 py-3 font-semibold">Email</th>
              <th className="px-4 py-3 font-semibold">Role</th>
              <th className="px-4 py-3 font-semibold">Status</th>
              <th className="px-4 py-3 font-semibold">Cases</th>
              <th className="px-4 py-3 font-semibold">Hearings</th>
              <th className="px-4 py-3 font-semibold">Joined</th>
              <th className="px-4 py-3 font-semibold"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {users.map((u) => (
              <tr key={u.id}>
                <td className="px-4 py-3 font-medium text-gray-900">{u.name}</td>
                <td className="px-4 py-3 text-gray-600">{u.email}</td>
                <td className="px-4 py-3">
                  <span className={u.role === 'ADMIN' ? 'badge-case' : 'badge-gray'}>{u.role.replace('_', ' ')}</span>
                </td>
                <td className="px-4 py-3">
                  {u.emailVerified ? (
                    <span className="badge badge-green">Verified</span>
                  ) : (
                    <span className="badge bg-amber-100 text-amber-800">Pending</span>
                  )}
                </td>
                <td className="px-4 py-3">{u._count.cases}</td>
                <td className="px-4 py-3">{u._count.hearings}</td>
                <td className="px-4 py-3 text-gray-500">{formatDate(u.createdAt)}</td>
                <td className="px-4 py-3">
                  {u.id !== admin.id && <DeleteUserButton userId={u.id} email={u.email} />}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
