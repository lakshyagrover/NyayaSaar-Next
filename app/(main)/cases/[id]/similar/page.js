import Link from 'next/link'
import { notFound } from 'next/navigation'
import { prisma } from '@/lib/prisma'
import { requireUser } from '@/lib/session'
import { findSimilar } from '@/lib/similarity'
import { formatDate, CITATION_BOX, CITATION_LABEL } from '@/lib/format'
import ExtractCitationsButton from '@/components/ExtractCitationsButton'

export const metadata = { title: 'Similar Judgments' }

const caseFields = {
  id: true,
  title: true,
  caseNumber: true,
  court: true,
  judgmentDate: true,
  caseType: true,
  extractedText: true,
}

function scoreColour(pct) {
  if (pct >= 60) return 'text-green-700 bg-green-50 border-green-200'
  if (pct >= 30) return 'text-yellow-700 bg-yellow-50 border-yellow-200'
  return 'text-gray-600 bg-gray-50 border-gray-200'
}

export default async function SimilarPage({ params }) {
  const { id } = await params
  const user = await requireUser()

  const target = await prisma.case.findFirst({ where: { id, userId: user.id }, select: caseFields })
  if (!target) notFound()

  const [others, citations] = await Promise.all([
    prisma.case.findMany({
      where: { userId: user.id, id: { not: id }, extractedText: { not: null } },
      select: caseFields,
    }),
    prisma.citation.findMany({ where: { caseId: id }, orderBy: { createdAt: 'asc' } }),
  ])

  let similar = []
  let message = ''
  if (!target.extractedText?.trim()) {
    message = 'This case has no extracted text. Upload a digital PDF to enable similarity search.'
  } else if (others.length === 0) {
    message = 'No other cases with extracted text found. Upload more judgments to enable similarity comparison.'
  } else {
    similar = findSimilar(target, others)
    message = similar.length === 0
      ? 'No similar cases found among your uploaded judgments.'
      : `Found ${similar.length} similar judgment(s) based on textual analysis.`
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2 text-sm text-gray-500">
        <Link href="/cases" className="hover:text-primary-700 hover:underline">All Cases</Link>
        <span>/</span>
        <Link href={`/cases/${id}`} className="hover:text-primary-700 hover:underline">{target.caseNumber}</Link>
        <span>/</span>
        <span className="text-gray-800 font-medium">Similar Judgments & Citations</span>
      </div>

      <div className="card">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 flex-wrap mb-2">
              <span className="status text-primary-700">Similarity</span>
              <span className="text-xs text-gray-500">TF-IDF Cosine</span>
              <span className="text-xs text-gray-500 font-mono">{target.caseNumber}</span>
            </div>
            <h1 className="text-2xl font-bold text-gray-900">Similar Judgments</h1>
            <p className="text-sm text-gray-500 mt-1">Textual keyword-based similarity search across your uploaded cases.</p>
          </div>
          <Link href={`/cases/${id}`} className="text-xs text-primary-700 hover:underline shrink-0">← Back to Case Details</Link>
        </div>
      </div>

      <div className="rounded-lg bg-amber-50 border border-amber-200 px-4 py-3 text-xs text-amber-800">
        <strong>Note:</strong> Similarity scores indicate textual keyword overlap only. They do not imply legal
        equivalence, binding precedent, or judicial authority.
      </div>

      {similar.length > 0 ? (
        <div className="space-y-3">
          <p className="text-sm font-semibold text-gray-700">{message}</p>
          {similar.map((item) => (
            <div key={item.id} className="card hover:shadow-md transition-shadow flex flex-col sm:flex-row sm:items-start justify-between gap-4">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap mb-1">
                  <span className={`text-xs font-bold px-2 py-0.5 rounded border ${scoreColour(item.percent)}`}>
                    {item.percent}% similar
                  </span>
                  {item.caseType && <span className="text-xs text-gray-500">{item.caseType}</span>}
                </div>
                <h3 className="font-semibold text-gray-900 text-sm truncate">{item.title}</h3>
                <p className="text-xs text-gray-500 font-mono mt-0.5">{item.caseNumber}</p>
                {item.court && <p className="text-xs text-gray-500 mt-1">{item.court}</p>}
                {item.judgmentDate && <p className="text-xs text-gray-500">{formatDate(item.judgmentDate)}</p>}
                {item.matchingTopics.length > 0 && (
                  <p className="text-xs text-gray-600 mt-2">
                    <span className="font-medium">Matching topics:</span>{' '}
                    {item.matchingTopics.map((t) => (
                      <span key={t} className="inline-block bg-primary-50 text-primary-700 rounded px-1 mr-1">{t}</span>
                    ))}
                  </p>
                )}
              </div>
              <Link href={`/cases/${item.id}`} className="btn-secondary text-xs shrink-0 self-start">View Case →</Link>
            </div>
          ))}
        </div>
      ) : (
        <div className="card flex items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-court-navy">No Similar Cases Found</h2>
            <p className="text-xs text-gray-500 mt-1">{message}</p>
          </div>
          <Link href="/upload" className="btn-secondary text-xs shrink-0">⬆️ Upload Judgment</Link>
        </div>
      )}

      <div className="card">
        <div className="flex items-start justify-between flex-wrap gap-3 mb-4">
          <h2 className="font-semibold text-gray-900 text-base flex items-center gap-2">
            📚 Legal Citations Extracted
            <span className="text-sm font-normal text-gray-400">{citations.length}</span>
          </h2>
          <ExtractCitationsButton caseId={id} disabled={!target.extractedText} />
        </div>

        {citations.length > 0 ? (
          <div className="divide-y divide-gray-100">
            {citations.map((c) => (
              <div key={c.id} className="py-3 flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-gray-900 font-mono break-words">{c.citation}</p>
                  {c.context && <p className="text-xs text-gray-500 mt-0.5 italic leading-relaxed">{c.context}</p>}
                </div>
                <span className={`${CITATION_BOX[c.type] || 'badge-gray'} shrink-0`}>{CITATION_LABEL[c.type] || 'Citation'}</span>
              </div>
            ))}
          </div>
        ) : (
          <div className="py-3">
            <p className="text-sm font-medium text-gray-800">No citations extracted yet</p>
            <p className="text-xs text-gray-500 mt-1">Click &quot;Extract Citations&quot; above to scan this judgment for legal references.</p>
          </div>
        )}
      </div>
    </div>
  )
}
