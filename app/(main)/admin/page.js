import { prisma } from '@/lib/prisma'
import { requireAdmin } from '@/lib/session'
import { formatDate } from '@/lib/format'

export const metadata = { title: 'Admin' }

export default async function AdminPage() {
  await requireAdmin()

  const users = await prisma.user.findMany({
    orderBy: { createdAt: 'desc' },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      createdAt: true,
      _count: { select: { cases: true, hearings: true } },
    },
  })

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-court-navy">Admin</h1>
        <p className="text-sm text-gray-500 mt-1">
          All registered users. Only accounts with the ADMIN role can open this page.
        </p>
      </div>

      <div className="card p-0 overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-primary-50 text-left text-xs text-primary-800">
            <tr>
              <th className="px-4 py-3 font-semibold">Name</th>
              <th className="px-4 py-3 font-semibold">Email</th>
              <th className="px-4 py-3 font-semibold">Role</th>
              <th className="px-4 py-3 font-semibold">Cases</th>
              <th className="px-4 py-3 font-semibold">Hearings</th>
              <th className="px-4 py-3 font-semibold">Joined</th>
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
                <td className="px-4 py-3">{u._count.cases}</td>
                <td className="px-4 py-3">{u._count.hearings}</td>
                <td className="px-4 py-3 text-gray-500">{formatDate(u.createdAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
