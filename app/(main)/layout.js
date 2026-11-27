import { requireUser } from '@/lib/session'
import Sidebar from '@/components/Sidebar'

export default async function MainLayout({ children }) {
  const user = await requireUser()

  return (
    <div className="h-screen flex bg-court-cream overflow-hidden">
      <Sidebar user={user} />
      <main className="flex-1 h-screen overflow-y-auto">
        <div className="max-w-7xl mx-auto p-6">{children}</div>
      </main>
    </div>
  )
}
