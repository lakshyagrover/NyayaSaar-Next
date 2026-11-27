import { prisma } from '@/lib/prisma'
import { requireUser } from '@/lib/session'
import HearingCalendar from './HearingCalendar'

export const metadata = { title: 'Hearing Calendar' }

export default async function HearingsPage() {
  const user = await requireUser()

  const [hearings, cases] = await Promise.all([
    prisma.hearing.findMany({
      where: { userId: user.id },
      orderBy: { date: 'asc' },
      include: { case: { select: { id: true, title: true, caseNumber: true } } },
    }),
    prisma.case.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: 'desc' },
      select: { id: true, title: true, caseNumber: true },
    }),
  ])

  return <HearingCalendar hearings={hearings} cases={cases} />
}
