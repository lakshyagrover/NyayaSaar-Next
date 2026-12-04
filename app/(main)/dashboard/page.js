import Link from 'next/link'
import { prisma } from '@/lib/prisma'
import { requireUser } from '@/lib/session'
import { formatDate, daysUntil, greeting } from '@/lib/format'
import { roleMeta } from '@/lib/roles'

export const metadata = { title: 'Dashboard' }

const CITATION_TYPE_LABELS = {
  case_law: 'Case Law',
  statute: 'Acts / Statutes',
  section: 'Sections / Articles',
  case_name: 'Case Names (AI-found)',
}

export default async function DashboardPage() {
  const user = await requireUser()
  const meta = roleMeta(user.role)

  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const weekFromNow = new Date(today)
  weekFromNow.setDate(weekFromNow.getDate() + 7)

  const [cases, hearings, pendingSummaries, citationsByType] = await Promise.all([
    prisma.case.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        title: true,
        caseNumber: true,
        court: true,
        caseType: true,
        extractedText: true,
        summary: { select: { id: true } },
        document: { select: { id: true } },
        _count: { select: { citations: true } },
      },
    }),
    prisma.hearing.findMany({
      where: { userId: user.id, date: { gte: today } },
      orderBy: { date: 'asc' },
      include: { case: { select: { id: true, title: true } } },
    }),
    prisma.case.findMany({
      where: { userId: user.id, summary: { is: null }, extractedText: { not: null } },
      select: { id: true, title: true },
      take: 3,
    }),
    // Only the Researcher dashboard breaks citations down by type -- everyone
    // else just sees a single running total, so skip this extra query for them.
    user.role === 'RESEARCHER'
      ? prisma.citation.groupBy({
          by: ['type'],
          where: { case: { userId: user.id } },
          _count: { _all: true },
          orderBy: { _count: { type: 'desc' } },
        })
      : Promise.resolve([]),
  ])

  const summaries = cases.filter((c) => c.summary).length
  const citations = cases.reduce((sum, c) => sum + c._count.citations, 0)
  const summaryPercent = cases.length ? Math.round((summaries / cases.length) * 100) : 0
  // "OCR pending" only means something for a case that has an uploaded PDF
  // but no extracted text yet. Checking extractedText directly (not status)
  // because editing a case to paste in text by hand updates extractedText
  // without touching status, so status alone could say PENDING when the
  // text is actually already there.
  const ocrPending = cases.filter((c) => c.document && !c.extractedText).length
  const withDocument = cases.filter((c) => c.document).length
  const hearingsThisWeek = hearings.filter((h) => h.date < weekFromNow).length

  const byType = {}
  cases.forEach((c) => {
    const t = c.caseType || 'Other'
    byType[t] = (byType[t] || 0) + 1
  })
  const typeList = Object.entries(byType).sort((a, b) => b[1] - a[1])

  const nextHearing = hearings[0]

  // Each role sees stat tiles built from the numbers that role actually
  // cares about -- not the same four tiles relabeled.
  let stats
  if (user.role === 'JUDGE') {
    stats = [
      { label: 'Matters Before Me', value: cases.length, icon: '📁', link: '/cases', note: 'Cases on your docket' },
      { label: 'Case Types on Docket', value: typeList.length, icon: '⚖️', link: '/cases', note: 'Distinct matter types' },
      { label: 'Hearings This Week', value: hearingsThisWeek, icon: '📅', link: '/hearings', note: nextHearing ? `Next in ${daysUntil(nextHearing.date)} day(s)` : 'None scheduled' },
      { label: 'Citations Referenced', value: citations, icon: '📚', link: '/cases', note: 'Across all matters' },
    ]
  } else if (user.role === 'COURT_STAFF') {
    stats = [
      { label: 'Case Records', value: cases.length, icon: '📁', link: '/cases', note: 'Total records on file' },
      { label: 'OCR / Extraction Pending', value: ocrPending, icon: '🔍', link: '/cases', note: 'Scanned PDFs awaiting text' },
      { label: 'Hearings This Week', value: hearingsThisWeek, icon: '📅', link: '/hearings', note: nextHearing ? `Next in ${daysUntil(nextHearing.date)} day(s)` : 'None scheduled' },
      { label: 'Documents on File', value: withDocument, icon: '📄', link: '/cases', note: `of ${cases.length} case record(s)` },
    ]
  } else if (user.role === 'RESEARCHER') {
    stats = [
      { label: 'Case Library Size', value: cases.length, icon: '📁', link: '/cases', note: 'Judgments available' },
      { label: 'Citations Found', value: citations, icon: '📚', link: '/cases', note: 'Cases, Acts & Sections' },
      { label: 'Case Types Covered', value: typeList.length, icon: '🏷️', link: '/cases', note: 'Distinct categories' },
      { label: 'AI Summaries Ready', value: summaries, icon: '📜', link: '/cases', note: `${summaryPercent}% of library summarized` },
    ]
  } else {
    stats = [
      { label: 'Total Cases', value: cases.length, icon: '📁', link: '/cases', note: 'Judgments uploaded' },
      { label: 'AI Summaries', value: summaries, icon: '📜', link: '/cases', note: `${summaryPercent}% of cases summarized` },
      { label: 'Upcoming Hearings', value: hearings.length, icon: '📅', link: '/hearings', note: nextHearing ? `Next in ${daysUntil(nextHearing.date)} day(s)` : 'None scheduled' },
      { label: 'Citations Found', value: citations, icon: '⚖️', link: '/cases', note: 'Cases, Acts & Sections' },
    ]
  }

  return (
    <div className="space-y-6">
      <div className="relative overflow-hidden rounded-2xl bg-court-navy text-white p-7 sm:p-10">
        <img
          src="/dashboard-banner.jpg"
          alt=""
          aria-hidden="true"
          className="absolute inset-0 w-full h-full object-cover opacity-55 grayscale"
          style={{ objectPosition: 'center 20%' }}
        />
        <div className="absolute inset-0 bg-gradient-to-r from-court-navy via-court-navy/85 to-court-navy/55" />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div>
            <p className="text-xs text-white/60">
              {formatDate(new Date(), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
            </p>
            <h1 className="text-3xl sm:text-4xl font-bold mt-1">
              {greeting()}, <span className="text-court-gold">{user.name.split(' ')[0]}</span>
            </h1>
            <p className="text-sm text-white/70 mt-2 max-w-lg">{meta.tagline}</p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <Link href={meta.primaryAction.href} className="btn-primary bg-primary-600 hover:bg-primary-500 px-5">
              {meta.primaryAction.emoji} {meta.primaryAction.label}
            </Link>
            <Link
              href={meta.secondaryAction.href}
              className="inline-flex items-center px-5 py-2 rounded-lg text-sm font-medium border border-white/30 text-white hover:bg-white/10 transition-colors"
            >
              {meta.secondaryAction.emoji} {meta.secondaryAction.label}
            </Link>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map(({ label, value, icon, link, note }) => (
          <Link
            key={label}
            href={link}
            className="card p-5 hover:border-primary-300 hover:-translate-y-0.5 transition-all"
          >
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-gray-500">{label}</p>
              <div className="w-9 h-9 rounded-xl bg-primary-50 flex items-center justify-center text-lg">{icon}</div>
            </div>
            <p className="text-4xl font-bold text-court-navy mt-3 font-serif">{value}</p>
            <p className="text-xs text-primary-700 mt-1">{note}</p>
          </Link>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="card lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-lg font-semibold text-court-navy">{meta.recentCasesHeading}</h2>
              <p className="text-xs text-gray-500">{meta.recentCasesNote}</p>
            </div>
            <Link href="/cases" className="text-xs font-medium text-primary-700 hover:underline">View all →</Link>
          </div>

          {cases.length === 0 ? (
            <div className="flex items-center justify-between gap-4 py-2">
              <p className="text-sm text-gray-600">No cases yet</p>
              <Link href="/upload" className="btn-primary shrink-0">Upload your first judgment</Link>
            </div>
          ) : (
            <div className="divide-y divide-gray-100">
              {cases.slice(0, 5).map((c) => (
                <Link
                  key={c.id}
                  href={`/cases/${c.id}`}
                  className="py-3 flex items-center gap-4 hover:bg-primary-50/60 -mx-2 px-2 rounded-lg transition-colors"
                >
                  <div className="w-11 h-11 rounded-xl bg-primary-100 text-primary-800 flex items-center justify-center font-bold font-serif shrink-0">
                    {c.title[0]?.toUpperCase() || '?'}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-gray-900 truncate">{c.title}</p>
                    <p className="text-xs text-gray-500 truncate">
                      {c.caseNumber} · {c.court || 'Court not specified'}
                    </p>
                  </div>
                  <span className="hidden sm:inline text-xs text-gray-500 shrink-0">{c.caseType || 'Other'}</span>
                  <span className={`status shrink-0 ${c.summary ? 'text-primary-700' : 'text-amber-600'}`}>
                    {c.summary ? 'Summarized' : 'Pending'}
                  </span>
                </Link>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-6">
          {user.role === 'RESEARCHER' ? (
            <div className="card">
              <h2 className="text-lg font-semibold text-court-navy mb-4">Citations by Type</h2>
              {citationsByType.length === 0 ? (
                <p className="text-sm text-gray-500">No citations extracted yet. Open a case and run citation extraction.</p>
              ) : (
                <div className="space-y-3">
                  {citationsByType.map((row) => {
                    const max = Math.max(...citationsByType.map((r) => r._count._all))
                    return (
                      <div key={row.type} className="flex items-center gap-3 text-xs">
                        <span className="w-32 text-gray-600 truncate">{CITATION_TYPE_LABELS[row.type] || row.type}</span>
                        <div className="flex-1 h-2 rounded-full bg-gray-100 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-court-gold"
                            style={{ width: `${(row._count._all / max) * 100}%` }}
                          />
                        </div>
                        <span className="w-6 text-right font-semibold text-court-navy">{row._count._all}</span>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          ) : (
            <div className="card">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-semibold text-court-navy">Upcoming Hearings</h2>
                <Link href="/hearings" className="text-xs font-medium text-primary-700 hover:underline">View all →</Link>
              </div>

              {hearings.length === 0 ? (
                <div className="flex items-center justify-between gap-4 py-2">
                  <p className="text-sm text-gray-500">No upcoming hearings.</p>
                  <Link href="/hearings" className="text-xs text-primary-700 hover:underline shrink-0">+ Schedule one</Link>
                </div>
              ) : (
                <div className="space-y-3">
                  {hearings.slice(0, 3).map((h) => {
                    const left = daysUntil(h.date)
                    return (
                      <Link
                        key={h.id}
                        href={`/cases/${h.case.id}`}
                        className="flex items-center gap-3 p-3 rounded-xl border border-gray-100 hover:border-primary-200 transition-colors"
                      >
                        <div className="w-12 text-center rounded-lg bg-court-navy text-white py-1.5 shrink-0">
                          <p className="text-[10px] uppercase text-court-gold">{formatDate(h.date, { month: 'short' })}</p>
                          <p className="text-lg font-bold leading-tight">{formatDate(h.date, { day: 'numeric' })}</p>
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-semibold text-gray-900 truncate">{h.case.title}</p>
                          <p className="text-xs text-gray-500 truncate">
                            {h.time || 'Time not set'}{h.location ? ` · ${h.location}` : ''}
                          </p>
                        </div>
                        <span className="text-[10px] font-semibold text-primary-700 bg-primary-50 px-2 py-1 rounded-full shrink-0">
                          {left === 0 ? 'Today' : left === 1 ? 'Tomorrow' : `${left}d`}
                        </span>
                      </Link>
                    )
                  })}
                </div>
              )}
            </div>
          )}

          <div className="card">
            <h2 className="text-lg font-semibold text-court-navy">
              {user.role === 'COURT_STAFF' ? 'Digitization Overview' : 'Overview'}
            </h2>

            {user.role === 'COURT_STAFF' ? (
              <div className="mt-4">
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-gray-600">Text extracted / digitized</span>
                  <span className="font-semibold text-court-navy">{cases.length - ocrPending}/{cases.length}</span>
                </div>
                <div className="h-2 rounded-full bg-primary-50 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-primary-600"
                    style={{ width: `${cases.length ? ((cases.length - ocrPending) / cases.length) * 100 : 0}%` }}
                  />
                </div>
                {ocrPending > 0 && (
                  <p className="text-xs text-amber-600 mt-2">{ocrPending} record(s) still need OCR or manual text entry.</p>
                )}
              </div>
            ) : (
              <div className="mt-4">
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-gray-600">{user.role === 'JUDGE' ? 'Briefs ready for review' : 'Cases summarized'}</span>
                  <span className="font-semibold text-court-navy">{summaries}/{cases.length}</span>
                </div>
                <div className="h-2 rounded-full bg-primary-50 overflow-hidden">
                  <div className="h-full rounded-full bg-primary-600" style={{ width: `${summaryPercent}%` }} />
                </div>
              </div>
            )}

            <p className="text-xs text-gray-600 mt-5 mb-2">Cases by category</p>
            {typeList.length === 0 ? (
            <p className="text-xs text-gray-400">No cases yet.</p>
            ) : (
              <div className="space-y-2">
                {/* Each category name/bar links to the All Cases page
                    pre-filtered to that exact category, via the ?type=
                    query param CasesList reads on load. */}
                {typeList.map(([type, count]) => (
                  <Link
                    key={type}
                    href={`/cases?type=${encodeURIComponent(type)}`}
                    className="flex items-center gap-2 text-xs group"
                  >
                    <span className="w-24 text-gray-600 truncate group-hover:text-primary-700 group-hover:underline">{type}</span>
                    <div className="flex-1 h-2 rounded-full bg-gray-100 overflow-hidden">
                      <div className="h-full rounded-full bg-court-gold group-hover:bg-primary-600 transition-colors" style={{ width: `${(count / cases.length) * 100}%` }} />
                    </div>
                    <span className="w-6 text-right font-semibold text-court-navy">{count}</span>
                  </Link>
                ))}
              </div>
            )}

            {user.role !== 'RESEARCHER' && pendingSummaries.length > 0 && (
              <>
                <p className="text-xs text-gray-600 mt-5 mb-2">Waiting for AI summary</p>
                <div className="space-y-1">
                  {pendingSummaries.map((c) => (
                    <Link
                      key={c.id}
                      href={`/cases/${c.id}/summary`}
                      className="flex items-center justify-between text-xs p-2 rounded-lg hover:bg-primary-50"
                    >
                      <span className="truncate text-gray-800">{c.title}</span>
                      <span className="text-primary-700 font-medium shrink-0 ml-2">Generate →</span>
                    </Link>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
