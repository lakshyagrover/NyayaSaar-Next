import Link from 'next/link'
import { notFound } from 'next/navigation'
import { prisma } from '@/lib/prisma'
import { getUser, requireUser } from '@/lib/session'
import { formatDate, formatFileSize } from '@/lib/format'
import CitationGroups from '@/components/CitationGroups'
import ExtractCitationsButton from '@/components/ExtractCitationsButton'
import BookmarkButton from '@/components/BookmarkButton'
import CaseToolbar from './CaseToolbar'
import ReExtractButton from './ReExtractButton'

const STATUS_BADGE = {
  PENDING: 'badge-yellow',
  PROCESSING: 'badge-blue',
  COMPLETED: 'badge-green',
  FAILED: 'badge-red',
}

export const maxDuration = 60

export async function generateMetadata({ params }) {
  const { id } = await params
  const user = await getUser()
  const found = user
    ? await prisma.case.findFirst({ where: { id, userId: user.id }, select: { title: true } })
    : null
  return { title: found ? found.title : 'Case not found' }
}

export default async function CaseDetailsPage({ params }) {
  const { id } = await params
  const user = await requireUser()

  const caseData = await prisma.case.findFirst({
    where: { id, userId: user.id },
    include: {
      document: { select: { id: true, fileName: true, fileSize: true } },
      summary: { select: { id: true } },
      citations: { orderBy: { createdAt: 'asc' } },
      _count: { select: { hearings: true } },
    },
  })
  if (!caseData) notFound()

  const doc = caseData.document

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-sm text-gray-500">
          <Link href="/cases" className="hover:text-primary-700 hover:underline">All Cases</Link>
          <span>/</span>
          <span className="text-gray-900 font-medium font-mono text-xs">{caseData.caseNumber}</span>
        </div>
        <CaseToolbar caseData={caseData} />
      </div>

      <div className="card">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 pb-6 border-b border-gray-100">
          <div>
            <div className="flex items-center gap-2.5 mb-2 flex-wrap">
              <span className="font-mono text-xs px-2.5 py-1 bg-gray-100 text-gray-800 rounded font-semibold">
                {caseData.caseNumber}
              </span>
              <span className={STATUS_BADGE[caseData.status] || 'badge-gray'}>{caseData.status}</span>
              <span className="badge badge-gray">{caseData.caseType || 'General'}</span>
              {caseData.extractedText ? (
                <span className="status text-green-700">Text Extracted</span>
              ) : (
                <span className="status text-amber-600">OCR Pending</span>
              )}
              {caseData.summary && <span className="status text-primary-700">AI Summary Ready</span>}
            </div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold text-gray-900 font-serif">{caseData.title}</h1>
              <BookmarkButton caseId={id} bookmarked={!!caseData.bookmarked} className="text-2xl" />
            </div>
            <p className="text-sm text-gray-500 mt-1">{caseData.court || 'Court not specified'}</p>
          </div>

          <div className="flex gap-2 flex-wrap shrink-0">
            <Link href={`/cases/${id}/summary`} className="btn-primary">📜 View AI Summary</Link>
            <Link href={`/cases/${id}/similar`} className="btn-secondary">🔍 Similar Judgments</Link>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {[
            ['Judgment Date', caseData.judgmentDate ? formatDate(caseData.judgmentDate, { day: 'numeric', month: 'long', year: 'numeric' }) : 'Not Specified'],
            ['Court Jurisdiction', caseData.court || '—'],
            ['Case Category', caseData.caseType || 'General'],
            ['Added to System', formatDate(caseData.createdAt)],
          ].map(([label, value]) => (
            <div key={label} className="bg-gray-50 rounded-lg p-3.5">
              <p className="text-xs text-gray-500">{label}</p>
              <p className="font-semibold text-gray-900 mt-1 text-sm truncate">{value}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="card flex items-center gap-3">
          <span className="text-3xl">📄</span>
          <div>
            <p className="text-xs text-gray-500">Attached Documents</p>
            <p className="text-lg font-bold text-gray-900">{doc ? 1 : 0} files</p>
          </div>
        </div>
        <div className="card flex items-center gap-3">
          <span className="text-3xl">⚖️</span>
          <div>
            <p className="text-xs text-gray-500">Citations</p>
            <p className="text-lg font-bold text-gray-900">{caseData.citations.length} cited</p>
          </div>
        </div>
        <div className="card flex items-center gap-3">
          <span className="text-3xl">📅</span>
          <div>
            <p className="text-xs text-gray-500">Hearings</p>
            <p className="text-lg font-bold text-gray-900">{caseData._count.hearings} scheduled</p>
          </div>
        </div>
      </div>

      {doc ? (
        <div className="card flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-primary-50/30 border-primary-200">
          <div>
            <p className="text-sm font-semibold text-gray-900">{doc.fileName}</p>
            <p className="text-xs text-gray-500 mt-0.5">{formatFileSize(doc.fileSize)} • Stored in the database</p>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <ReExtractButton caseId={id} />
            <a href={`/api/documents/${doc.id}`} target="_blank" rel="noopener noreferrer" className="btn-secondary text-xs">
              📥 View / Download Stored PDF
            </a>
          </div>
        </div>
      ) : (
        <div className="card flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-amber-50/40 border-amber-200">
          <div>
            <p className="text-sm font-semibold text-amber-900">No PDF Document Attached</p>
            <p className="text-xs text-amber-700 mt-0.5">This case record was created without an attached PDF file.</p>
          </div>
          <Link href="/upload" className="btn-primary text-xs">📤 Upload Judgment PDF</Link>
        </div>
      )}

      <div className="card">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-semibold text-gray-900 text-base">Extracted Judgment Text</h2>
          {caseData.extractedText && (
            <span className="text-xs text-gray-500 font-mono">
              {caseData.extractedText.length.toLocaleString()} characters
            </span>
          )}
        </div>

        {caseData.extractedText ? (
          <div className="bg-gray-50 rounded-lg p-4 font-mono text-xs text-gray-800 max-h-96 overflow-y-auto whitespace-pre-wrap leading-relaxed border border-gray-200">
            {caseData.extractedText}
          </div>
        ) : (
          <div className="bg-amber-50/50 rounded-lg p-8 text-center text-amber-800 border border-amber-200">
            <p className="text-sm font-semibold">Digital text layer not detected (Scanned Document)</p>
            <p className="text-xs text-amber-700 mt-1 max-w-md mx-auto">
              This document consists of scanned images without a digital text layer. It has been marked as
              <strong> OCR Pending</strong>.
            </p>
          </div>
        )}
      </div>

      <div className="card">
        <div className="flex items-start justify-between flex-wrap gap-3 mb-4">
          <h2 className="font-semibold text-gray-900 text-base flex items-center gap-2">
            📚 Legal Citations
            <span className="text-sm font-normal text-gray-400">{caseData.citations.length}</span>
          </h2>
          <ExtractCitationsButton caseId={id} disabled={!caseData.extractedText} />
        </div>

        {caseData.citations.length > 0 ? (
          <CitationGroups citations={caseData.citations} />
        ) : (
          <p className="text-sm text-gray-500 py-3">
            {caseData.extractedText
              ? 'No citations found. Click "Extract Citations" to scan this judgment.'
              : 'Upload a digital PDF to enable citation extraction.'}
          </p>
        )}
      </div>
    </div>
  )
}
