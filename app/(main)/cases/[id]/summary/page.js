import Link from 'next/link'
import { notFound } from 'next/navigation'
import { prisma } from '@/lib/prisma'
import { requireUser } from '@/lib/session'
import { formatDate } from '@/lib/format'
import SummaryView from './SummaryView'

export const metadata = { title: 'AI Summary' }

export default async function SummaryPage({ params }) {
  const { id } = await params
  const user = await requireUser()

  const caseData = await prisma.case.findFirst({
    where: { id, userId: user.id },
    select: {
      id: true,
      title: true,
      caseNumber: true,
      court: true,
      judgmentDate: true,
      extractedText: true,
      summary: true,
      citations: { orderBy: { createdAt: 'asc' } },
    },
  })
  if (!caseData) notFound()

  const hasText = Boolean(caseData.extractedText?.trim())

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-sm text-gray-500">
          <Link href="/cases" className="hover:text-primary-700 hover:underline">All Cases</Link>
          <span>/</span>
          <Link href={`/cases/${id}`} className="hover:text-primary-700 hover:underline font-mono text-xs">
            {caseData.caseNumber}
          </Link>
          <span>/</span>
          <span className="text-gray-900 font-medium">AI Summary</span>
        </div>
        <Link href={`/cases/${id}`} className="text-xs text-primary-700 hover:underline">← Back to Case Details</Link>
      </div>

      <SummaryView
        caseId={id}
        hasText={hasText}
        summary={caseData.summary}
        citations={caseData.citations}
        heading={{
          title: caseData.title,
          caseNumber: caseData.caseNumber,
          court: caseData.court || 'District Court',
          date: caseData.judgmentDate
            ? formatDate(caseData.judgmentDate, { day: 'numeric', month: 'long', year: 'numeric' })
            : 'Not specified',
        }}
      />
    </div>
  )
}
