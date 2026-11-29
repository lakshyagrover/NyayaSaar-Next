import { requireUser } from '@/lib/session'
import MainShell from '@/components/MainShell'

export default async function MainLayout({ children }) {
  const user = await requireUser()

  return <MainShell user={user}>{children}</MainShell>
}
