'use client'

import { useState, useMemo, useEffect, useRef } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { createCase } from '@/app/actions/cases'
import BookmarkButton from '@/components/BookmarkButton'
import { formatDate } from '@/lib/format'
import ConfirmDialog from '@/components/ConfirmDialog'

const emptyForm = { title: '', caseNumber: '', court: '', judgmentDate: '', caseType: 'Civil', status: 'PENDING' }

export default function CasesList({ cases }) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [typeFilter, setTypeFilter] = useState('ALL')
  const [feedback, setFeedback] = useState(null)
  const [showModal, setShowModal] = useState(false)
  const [creating, setCreating] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [pendingDeleteIds, setPendingDeleteIds] = useState(new Set())
  const pendingDeleteTimers = useRef({})
  const [form, setForm] = useState(emptyForm)

  // Arriving here from a dashboard category link (?type=Criminal) should
  // pre-select that category in the filter dropdown, same as if the user
  // had picked it themselves -- only runs once on the param actually
  // present, so navigating away and back without the param doesn't
  // override a filter the user set by hand afterwards.
  useEffect(() => {
    const typeParam = searchParams.get('type')
    if (typeParam) setTypeFilter(typeParam)
  }, [searchParams])

  // Any feedback banner (create/delete success or error) clears itself
  // after 5s instead of sitting there until manually closed.
  useEffect(() => {
    if (!feedback) return
    const timer = setTimeout(() => setFeedback(null), 5000)
    return () => clearTimeout(timer)
  }, [feedback])

  // Cases pending the undo grace period are hidden from the list right
  // away (optimistic), but not actually deleted on the server until their
  // timer fires -- that's what makes Undo possible without anything
  // having really been removed yet.
  const visibleCases = useMemo(
    () => cases.filter((c) => !pendingDeleteIds.has(c.id)),
    [cases, pendingDeleteIds],
  )

  const types = ['ALL', ...new Set(visibleCases.map((c) => c.caseType || 'Other'))]

  const filteredCases = useMemo(() => {
    const q = search.toLowerCase()
    return visibleCases.filter((c) => {
      const matchesSearch =
        c.title.toLowerCase().includes(q) ||
        c.caseNumber.toLowerCase().includes(q) ||
        (c.court || '').toLowerCase().includes(q)
      const matchesStatus =
        statusFilter === 'ALL' ||
        (statusFilter === 'SUMMARIZED' && c.summary) ||
        (statusFilter === 'BOOKMARKED' && c.bookmarked) ||
        (statusFilter === 'PENDING' && !c.summary)
      const matchesType = typeFilter === 'ALL' || (c.caseType || 'Other') === typeFilter
      return matchesSearch && matchesStatus && matchesType
    })
  }, [visibleCases, search, statusFilter, typeFilter])

  const summarizedCount = visibleCases.filter((c) => c.summary).length

  // Fires once the 5s grace period elapses with no Undo -- only now does
  // the case actually get removed on the server.
  const finalizeDelete = async (id, caseNumber) => {
    delete pendingDeleteTimers.current[id]
    const res = await fetch(`/api/cases/${id}`, { method: 'DELETE' })
    const data = await res.json().catch(() => ({}))
    setPendingDeleteIds((prev) => {
      const next = new Set(prev)
      next.delete(id)
      return next
    })
    if (!res.ok) {
      setFeedback({ type: 'error', text: data.message || 'Failed to delete case.' })
      return
    }
    router.refresh()
  }

  const confirmDelete = () => {
    if (!deleteTarget) return
    const { id, caseNumber } = deleteTarget
    setDeleteTarget(null)

    setPendingDeleteIds((prev) => new Set(prev).add(id))
    pendingDeleteTimers.current[id] = setTimeout(() => finalizeDelete(id, caseNumber), 5000)

    setFeedback({ type: 'success', text: `Case "${caseNumber}" deleted.`, undoId: id })
  }

  const undoDelete = (id) => {
    const timer = pendingDeleteTimers.current[id]
    if (timer) {
      clearTimeout(timer)
      delete pendingDeleteTimers.current[id]
    }
    setPendingDeleteIds((prev) => {
      const next = new Set(prev)
      next.delete(id)
      return next
    })
    setFeedback(null)
  }

  const handleCreate = async (e) => {
    e.preventDefault()
    setCreating(true)
    const result = await createCase(form)
    setCreating(false)

    if (result.error) {
      setFeedback({ type: 'error', text: result.error })
      return
    }
    setShowModal(false)
    setForm(emptyForm)
    setFeedback({ type: 'success', text: result.message })
  }

  const setField = (e) => setForm({ ...form, [e.target.name]: e.target.value })

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-court-navy">All Cases</h1>
          <p className="text-sm text-gray-500 mt-1">
            {visibleCases.length} case(s) · {summarizedCount} summarized · {visibleCases.length - summarizedCount} pending
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => { setFeedback(null); setShowModal(true) }} className="btn-secondary shrink-0">
            + New Case
          </button>
          <Link href="/upload" className="btn-primary shrink-0">⬆️ Upload Judgment</Link>
        </div>
      </div>

      {feedback && (
        <div
          className={`p-4 rounded-xl text-sm flex items-center justify-between ${
            feedback.type === 'error'
              ? 'bg-red-50 text-red-700 border border-red-200'
              : 'bg-green-50 text-green-700 border border-green-200'
          }`}
        >
          <span>{feedback.text}</span>
          <div className="flex items-center gap-3 shrink-0 ml-4">
            {feedback.undoId && (
              <button
                onClick={() => undoDelete(feedback.undoId)}
                className="font-semibold text-primary-800 hover:underline"
              >
                Undo
              </button>
            )}
            <button onClick={() => setFeedback(null)} className="font-bold hover:opacity-75">✕</button>
          </div>
        </div>
      )}

      <div className="card p-4 flex flex-col lg:flex-row gap-3 lg:items-center">
        <div className="relative flex-1">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="form-input"
            placeholder="Search by title, case number or court..."
            aria-label="Search cases"
          />
        </div>

        <div className="flex items-center gap-1 bg-primary-50 p-1 rounded-lg text-xs font-medium">
          {[
            ['ALL', 'All'],
            ['SUMMARIZED', 'Summarized'],
            ['BOOKMARKED', '★ Bookmarked'],
            ['PENDING', 'Pending'],
          ].map(([key, label]) => (
            <button
              key={key}
              onClick={() => setStatusFilter(key)}
              className={`px-3 py-1.5 rounded-md transition-colors ${
                statusFilter === key
                  ? 'bg-white text-primary-800 shadow-sm font-semibold'
                  : 'text-gray-600 hover:text-primary-800'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="form-input lg:w-44"
          aria-label="Filter by category"
        >
          {types.map((t) => (
            <option key={t} value={t}>{t === 'ALL' ? 'All categories' : t}</option>
          ))}
        </select>
      </div>

      {visibleCases.length === 0 && (
        <div className="card flex items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-court-navy">No cases yet</h2>
            <p className="text-sm text-gray-500">Upload a judgment PDF to get started.</p>
          </div>
          <Link href="/upload" className="btn-primary shrink-0">⬆️ Upload Judgment</Link>
        </div>
      )}

      {visibleCases.length > 0 && filteredCases.length === 0 && (
        <div className="card flex items-center justify-between gap-4">
          <p className="font-medium text-gray-700">No cases match your search</p>
          <button
            onClick={() => { setSearch(''); setStatusFilter('ALL'); setTypeFilter('ALL') }}
            className="btn-secondary shrink-0"
          >
            Clear Filters
          </button>
        </div>
      )}

      {filteredCases.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredCases.map((c) => (
            <div
              key={c.id}
              className="card p-5 flex flex-col hover:border-primary-300 hover:-translate-y-0.5 transition-all"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="w-11 h-11 rounded-xl bg-primary-100 text-primary-800 flex items-center justify-center font-bold font-serif text-lg shrink-0">
                  {c.title[0]?.toUpperCase() || '?'}
                </div>
                <div className="flex flex-wrap justify-end items-center gap-1.5">
                  <BookmarkButton caseId={c.id} bookmarked={!!c.bookmarked} />
                  <span className="text-xs text-gray-500">{c.caseType || 'Other'}</span>
                  <span className={`status ${c.summary ? 'text-primary-700' : 'text-amber-600'}`}>
                    {c.summary ? 'Summarized' : 'Pending'}
                  </span>
                </div>
              </div>

              <Link href={`/cases/${c.id}`} className="mt-4 block">
                <h3 className="text-base font-semibold text-gray-900 leading-snug line-clamp-2 hover:text-primary-700">
                  {c.title}
                </h3>
              </Link>
              <p className="text-xs text-gray-500 mt-1 truncate">{c.caseNumber}</p>

              <div className="mt-3 space-y-1 text-xs text-gray-600">
                <p className="truncate">{c.court || 'Court not specified'}</p>
                <p>{c.judgmentDate ? formatDate(c.judgmentDate) : 'Date not set'}</p>
              </div>

              <div className="mt-4 flex gap-4 text-xs text-gray-500">
                <span>{c._count.citations} citations</span>
                <span>{c._count.hearings} hearings</span>
              </div>

              <div className="mt-4 pt-4 border-t border-gray-100 flex items-center gap-2">
                <Link href={`/cases/${c.id}`} className="btn-secondary text-xs py-1.5 px-3 flex-1">View</Link>
                <Link href={`/cases/${c.id}/summary`} className="btn-primary text-xs py-1.5 px-3 flex-1">
                  {c.summary ? '📜 Summary' : '⚡ Summarize'}
                </Link>
                <button
                  onClick={() => setDeleteTarget({ id: c.id, caseNumber: c.caseNumber })}
                  className="text-xs text-red-600 hover:bg-red-50 px-2 py-1.5 rounded-lg"
                  title="Delete case"
                  aria-label="Delete case"
                >
                  🗑️
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {filteredCases.length > 0 && (
        <p className="text-xs text-gray-500 text-center">
          Showing {filteredCases.length} of {visibleCases.length} cases
        </p>
      )}

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-lg w-full p-6 relative">
            <div className="flex items-center justify-between pb-3 border-b border-gray-200">
              <h2 className="text-lg font-bold text-court-navy">Add New Case</h2>
              <button onClick={() => setShowModal(false)} className="text-gray-400 hover:text-gray-600 text-xl font-bold" aria-label="Close">
                ✕
              </button>
            </div>

            <form onSubmit={handleCreate} className="mt-4 space-y-4">
              <div>
                <label htmlFor="new-title" className="form-label">Case Title *</label>
                <input id="new-title" name="title" required value={form.title} onChange={setField}
                  placeholder="e.g. State vs. Ramesh Kumar" className="form-input" />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="new-number" className="form-label">Case Number *</label>
                  <input id="new-number" name="caseNumber" required value={form.caseNumber} onChange={setField}
                    placeholder="e.g. CRL-2024-0042" className="form-input" />
                </div>
                <div>
                  <label htmlFor="new-type" className="form-label">Case Type</label>
                  <select id="new-type" name="caseType" value={form.caseType} onChange={setField} className="form-input">
                    <option value="Criminal">Criminal</option>
                    <option value="Civil">Civil</option>
                    <option value="Constitutional">Constitutional</option>
                    <option value="Commercial">Commercial</option>
                    <option value="Family">Family</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="new-court" className="form-label">Court</label>
                  <input id="new-court" name="court" value={form.court} onChange={setField}
                    placeholder="e.g. Tis Hazari District Court" className="form-input" />
                </div>
                <div>
                  <label htmlFor="new-date" className="form-label">Judgment Date</label>
                  <input id="new-date" name="judgmentDate" type="date" min="1950-01-01" max="2100-12-31"
                    value={form.judgmentDate} onChange={setField} className="form-input" />
                </div>
              </div>

              <div>
                <label htmlFor="new-status" className="form-label">Initial Status</label>
                <select id="new-status" name="status" value={form.status} onChange={setField} className="form-input">
                  <option value="PENDING">Pending</option>
                  <option value="PROCESSING">Processing</option>
                  <option value="COMPLETED">Completed</option>
                </select>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-gray-100">
                <button type="button" onClick={() => setShowModal(false)} className="btn-secondary" disabled={creating}>
                  Cancel
                </button>
                <button type="submit" disabled={creating} className="btn-primary">
                  {creating ? 'Creating...' : 'Save Case'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={!!deleteTarget}
        title="Delete case?"
        message={deleteTarget ? `Are you sure you want to delete case "${deleteTarget.caseNumber}"? This cannot be undone.` : ''}
        confirmLabel="Delete"
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  )
}
