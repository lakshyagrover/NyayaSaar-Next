import { prisma } from '@/lib/prisma'
import { requireUser } from '@/lib/session'
import CasesList from './CasesList'

export const metadata = { title: 'All Cases' }

export default async function CasesPage() {
  const user = await requireUser()

  const cases = await prisma.case.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: 'desc' },
    select: {
      id: true,
      title: true,
      caseNumber: true,
      court: true,
      caseType: true,
      bookmarked: true,
      judgmentDate: true,
      summary: { select: { id: true } },
      _count: { select: { citations: true, hearings: true } },
    },
  })

  return <CasesList cases={cases} />
}
