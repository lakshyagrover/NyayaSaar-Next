'use client'

import { useState, useOptimistic, startTransition } from 'react'
import Link from 'next/link'
import { saveHearing, deleteHearing, changeHearingStatus } from '@/app/actions/hearings'
import ConfirmDialog from '@/components/ConfirmDialog'

const STATUS_STYLE = {
  SCHEDULED: 'bg-primary-50 text-primary-800 border-primary-200',
  COMPLETED: 'bg-green-50 text-green-800 border-green-200',
  ADJOURNED: 'bg-amber-50 text-amber-800 border-amber-200',
  CANCELLED: 'bg-red-50 text-red-700 border-red-200',
}

const CHIP_STYLE = {
  SCHEDULED: 'bg-primary-100 text-primary-800',
  COMPLETED: 'bg-green-50 text-green-700',
  ADJOURNED: 'bg-amber-50 text-amber-700',
  CANCELLED: 'bg-red-50 text-red-700 line-through',
}

const emptyForm = { caseId: '', date: '', time: '', location: '', notes: '' }
// Past/Upcoming each start showing just INITIAL_COUNT row(s); each "Show
// more" click reveals PAGE_SIZE more on top of what's already shown
// (1 -> 5 -> 10 -> 15 -> ... until everything is visible).
const PAGE_SIZE = 5
const INITIAL_COUNT = 1

function dayKey(d) {
  const x = new Date(d)
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`
}

export default function HearingCalendar({ hearings, cases }) {
  const [shownHearings, setOptimisticStatus] = useOptimistic(hearings, (state, change) =>
    state.map((h) => (h.id === change.id ? { ...h, status: change.status } : h)),
  )

  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState(emptyForm)
  const [editingId, setEditingId] = useState(null)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [month, setMonth] = useState(() => {
    const d = new Date()
    return new Date(d.getFullYear(), d.getMonth(), 1)
  })
  const [selectedDay, setSelectedDay] = useState(null)
  const [upcomingCount, setUpcomingCount] = useState(INITIAL_COUNT)
  const [pastCount, setPastCount] = useState(INITIAL_COUNT)
  const [conflictMessage, setConflictMessage] = useState(null)
  const [deleteTargetId, setDeleteTargetId] = useState(null)
  const [deleting, setDeleting] = useState(false)

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value })

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    if (!form.caseId || !form.date) {
      setError('Please select a case and a date.')
      return
    }
    setSaving(true)
    const result = await saveHearing({ ...form, id: editingId })
    setSaving(false)
    if (result.error) {
      setError(result.error)
      return
    }
    // A clash doesn't save anything yet -- it just surfaces a confirm
    // dialog; handleConfirmAnyway below is what actually resubmits with
    // force:true once the user says to go ahead.
    if (result.conflict) {
      setConflictMessage(result.message)
      return
    }
    setForm(emptyForm)
    setEditingId(null)
    setShowForm(false)
  }

  const handleConfirmAnyway = async () => {
    setSaving(true)
    const result = await saveHearing({ ...form, id: editingId, force: true })
    setSaving(false)
    setConflictMessage(null)
    if (result.error) {
      setError(result.error)
      return
    }
    setForm(emptyForm)
    setEditingId(null)
    setShowForm(false)
  }

  const changeStatus = (id, status) => {
    setError('')
    startTransition(async () => {
      setOptimisticStatus({ id, status })
      const result = await changeHearingStatus(id, status)
      if (result.error) setError(result.error)
    })
  }

  const confirmRemoveHearing = async () => {
    if (!deleteTargetId) return
    setDeleting(true)
    const result = await deleteHearing(deleteTargetId)
    setDeleting(false)
    setDeleteTargetId(null)
    if (result.error) setError(result.error)
  }

  const startEdit = (h) => {
    setForm({
      caseId: h.caseId,
      date: dayKey(h.date),
      time: h.time || '',
      location: h.location || '',
      notes: h.notes || '',
    })
    setEditingId(h.id)
    setShowForm(true)
    setTimeout(() => document.getElementById('hearing-form')?.scrollIntoView({ behavior: 'smooth' }), 0)
  }

  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const upcoming = shownHearings.filter((h) => new Date(h.date) >= today)
  const past = shownHearings.filter((h) => new Date(h.date) < today)

  const hearingsByDay = {}
  shownHearings.forEach((h) => {
    const k = dayKey(h.date)
    if (!hearingsByDay[k]) hearingsByDay[k] = []
    hearingsByDay[k].push(h)
  })

  const firstWeekday = month.getDay()
  const daysInMonth = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate()
  const cells = []
  for (let i = 0; i < firstWeekday; i++) cells.push(null)
  for (let d = 1; d <= daysInMonth; d++) cells.push(new Date(month.getFullYear(), month.getMonth(), d))
  while (cells.length % 7 !== 0) cells.push(null)

  const todayKey = dayKey(new Date())
  const monthHearings = shownHearings.filter((h) => {
    const d = new Date(h.date)
    return d.getMonth() === month.getMonth() && d.getFullYear() === month.getFullYear()
  })

  const changeMonth = (step) => {
    setMonth(new Date(month.getFullYear(), month.getMonth() + step, 1))
    setSelectedDay(null)
  }

  const clickDay = (date) => {
    const k = dayKey(date)
    setSelectedDay(k)
    if (!hearingsByDay[k]) {
      setForm({ ...emptyForm, date: k })
      setEditingId(null)
      setShowForm(true)
    }
  }

  const renderRow = (h) => (
    <div key={h.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div className="min-w-0">
        <p className="font-medium text-gray-900">
          {new Date(h.date).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}
          {h.time && <span className="text-gray-500"> • {h.time}</span>}
        </p>
        <Link href={`/cases/${h.case.id}`} className="text-sm text-primary-700 hover:underline">
          {h.case.title} ({h.case.caseNumber})
        </Link>
        {h.location && <p className="text-xs text-gray-500">📍 {h.location}</p>}
        {h.notes && <p className="text-xs text-gray-500">📝 {h.notes}</p>}
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <select
          value={h.status}
          onChange={(e) => changeStatus(h.id, e.target.value)}
          aria-label="Hearing status"
          // This select doesn't use .form-input, so it needs its own explicit
          // left/right padding here -- the global "select" reset in
          // globals.css reserves room for the chevron via pr-9, but that was
          // a plain-tag rule and px-2 (a class, higher specificity) was
          // overriding it down to 0.5rem, too tight for the arrow to show.
          className={`h-8 rounded-md border pl-2 pr-7 text-xs font-medium focus:outline-none focus:ring-1 focus:ring-primary-500 ${
            STATUS_STYLE[h.status] || 'bg-white text-gray-700 border-gray-300'
          }`}
        >
          <option value="SCHEDULED">Scheduled</option>
          <option value="COMPLETED">Completed</option>
          <option value="ADJOURNED">Adjourned</option>
          <option value="CANCELLED">Cancelled</option>
        </select>
        <button onClick={() => startEdit(h)} className="btn-secondary h-8 px-3 py-0 text-xs">✏️ Edit</button>
        <button onClick={() => setDeleteTargetId(h.id)} className="btn-danger h-8 px-3 py-0 text-xs">🗑️ Delete</button>
      </div>
    </div>
  )

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold text-court-navy">Hearing Calendar</h1>
          <p className="text-sm text-gray-500 mt-0.5">Schedule and manage court hearings.</p>
        </div>
        <button
          onClick={() => {
            setShowForm(!showForm)
            setEditingId(null)
            setForm(emptyForm)
          }}
          className="btn-primary shrink-0"
        >
          {showForm ? 'Close' : '+ Schedule Hearing'}
        </button>
      </div>

      {error && <div className="p-3 rounded-lg bg-red-50 text-red-800 text-sm border border-red-200">{error}</div>}

      {showForm && (
        <form id="hearing-form" onSubmit={handleSubmit} className="card grid grid-cols-1 sm:grid-cols-2 gap-4">
          <h2 className="sm:col-span-2 text-lg font-semibold text-court-navy">
            {editingId ? 'Edit Hearing' : 'Schedule Hearing'}
          </h2>
          <div className="sm:col-span-2">
            <label htmlFor="h-case" className="form-label">Case *</label>
            <select id="h-case" name="caseId" value={form.caseId} onChange={handleChange} disabled={!!editingId} className="form-input">
              <option value="">Select a case</option>
              {cases.map((c) => (
                <option key={c.id} value={c.id}>{c.title} ({c.caseNumber})</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="h-date" className="form-label">Date *</label>
            <input id="h-date" type="date" name="date" min="1950-01-01" max="2100-12-31" value={form.date} onChange={handleChange} className="form-input" />
          </div>
          <div>
            <label htmlFor="h-time" className="form-label">Time</label>
            <input id="h-time" type="time" name="time" value={form.time} onChange={handleChange} className="form-input" />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="h-location" className="form-label">Court Room / Location</label>
            <input id="h-location" name="location" value={form.location} onChange={handleChange} className="form-input" placeholder="e.g. Court Room 3, District Court" />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="h-notes" className="form-label">Notes</label>
            <textarea id="h-notes" name="notes" value={form.notes} onChange={handleChange} className="form-input" rows={2} />
          </div>
          <div className="sm:col-span-2">
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? 'Saving...' : editingId ? 'Update Hearing' : 'Save Hearing'}
            </button>
          </div>
        </form>
      )}

      <div className="card p-0 overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 bg-court-navy text-white">
          <button onClick={() => changeMonth(-1)} className="px-3 py-1 rounded-lg hover:bg-white/10" aria-label="Previous month">‹</button>
          <div className="text-center">
            <h2 className="text-xl font-bold font-serif text-court-gold">
              {month.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}
            </h2>
            <p className="text-[11px] text-white/60">{monthHearings.length} hearing(s) this month</p>
          </div>
          <div className="flex items-center gap-1">
            <button
              // Jumping to the current month used to clear the selection
              // instead of selecting today -- it only cleared the ring
              // highlight without ever applying it to today's cell.
              onClick={() => {
                const now = new Date()
                setMonth(new Date(now.getFullYear(), now.getMonth(), 1))
                setSelectedDay(todayKey)
              }}
              className="px-2 py-1 rounded-lg text-xs border border-white/30 hover:bg-white/10"
            >
              Today
            </button>
            <button onClick={() => changeMonth(1)} className="px-3 py-1 rounded-lg hover:bg-white/10" aria-label="Next month">›</button>
          </div>
        </div>

        <div className="grid grid-cols-7 bg-primary-50 text-center text-xs font-semibold text-primary-800">
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
            <div key={d} className="py-2">{d}</div>
          ))}
        </div>

        <div className="grid grid-cols-7">
          {cells.map((date, i) => {
            if (!date) return <div key={i} className="min-h-[90px] border-t border-r border-gray-100 bg-gray-50/50" />
            const k = dayKey(date)
            const dayHearings = hearingsByDay[k] || []
            return (
              <button
                key={i}
                onClick={() => clickDay(date)}
                className={`min-h-[90px] border-t border-r border-gray-100 p-1.5 text-left align-top transition-colors hover:bg-primary-50 ${
                  k === selectedDay ? 'bg-primary-50 ring-2 ring-inset ring-primary-400' : 'bg-white'
                }`}
              >
                <span
                  className={`inline-flex w-7 h-7 items-center justify-center rounded-full text-xs ${
                    k === todayKey ? 'bg-primary-700 text-white font-bold' : 'text-gray-700'
                  }`}
                >
                  {date.getDate()}
                </span>
                <div className="mt-1 space-y-1">
                  {dayHearings.slice(0, 2).map((h) => (
                    <p key={h.id} className={`truncate text-[10px] px-1.5 py-0.5 rounded font-medium ${CHIP_STYLE[h.status] || CHIP_STYLE.SCHEDULED}`}>
                      {h.time ? `${h.time} ` : ''}{h.case.title}
                    </p>
                  ))}
                  {dayHearings.length > 2 && <p className="text-[10px] text-gray-500 px-1">+{dayHearings.length - 2} more</p>}
                </div>
              </button>
            )
          })}
        </div>

        <div className="flex flex-wrap gap-4 px-5 py-3 border-t border-gray-100 text-[11px] text-gray-600">
          <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded bg-primary-100" /> Scheduled</span>
          <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded bg-amber-100" /> Adjourned</span>
          <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded bg-green-100" /> Completed</span>
          <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded bg-red-100" /> Cancelled</span>
          <span className="ml-auto text-gray-400">Click an empty day to schedule a hearing</span>
        </div>
      </div>

      {selectedDay && hearingsByDay[selectedDay] && (
        <div className="card">
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-lg font-semibold text-court-navy">
              {new Date(selectedDay + 'T00:00').toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
            </h2>
            <button onClick={() => setSelectedDay(null)} className="text-gray-400 hover:text-gray-600" aria-label="Close">✕</button>
          </div>
          <div className="divide-y divide-gray-100">{hearingsByDay[selectedDay].map(renderRow)}</div>
        </div>
      )}

      <div className="card">
        <h2 className="text-lg font-semibold text-court-navy mb-2">Upcoming Hearings ({upcoming.length})</h2>
        {upcoming.length === 0 ? (
          <div className="flex items-center justify-between gap-4 py-3">
            <div>
              <p className="text-sm font-medium text-gray-800">No upcoming hearings</p>
              <p className="text-xs text-gray-500">Click &quot;Schedule Hearing&quot; to add a court date.</p>
            </div>
            <button onClick={() => setShowForm(true)} className="btn-secondary text-xs shrink-0">+ Schedule Hearing</button>
          </div>
        ) : (
          <>
            <div className="divide-y divide-gray-100">
              {upcoming.slice(0, upcomingCount).map(renderRow)}
            </div>
            {(upcomingCount < upcoming.length || upcomingCount > INITIAL_COUNT) && (
              <div className="pt-3 border-t border-gray-100 flex items-center justify-center gap-4">
                {upcomingCount < upcoming.length && (
                  <button
                    onClick={() => setUpcomingCount((n) => Math.min(n + PAGE_SIZE, upcoming.length))}
                    className="text-xs font-medium text-primary-700 hover:underline"
                  >
                    ▼ Show more ({Math.min(PAGE_SIZE, upcoming.length - upcomingCount)} more)
                  </button>
                )}
                {upcomingCount > INITIAL_COUNT && (
                  <button onClick={() => setUpcomingCount(INITIAL_COUNT)} className="text-xs font-medium text-gray-500 hover:underline">
                    ▲ Collapse
                  </button>
                )}
              </div>
            )}
          </>
        )}
      </div>

      {past.length > 0 && (
        <div className="card">
          <h2 className="text-lg font-semibold text-court-navy mb-2">Past Hearings ({past.length})</h2>
          <div className="divide-y divide-gray-100">
            {past.slice(0, pastCount).map(renderRow)}
          </div>
          {(pastCount < past.length || pastCount > INITIAL_COUNT) && (
            <div className="pt-3 border-t border-gray-100 flex items-center justify-center gap-4">
              {pastCount < past.length && (
                <button
                  onClick={() => setPastCount((n) => Math.min(n + PAGE_SIZE, past.length))}
                  className="text-xs font-medium text-primary-700 hover:underline"
                >
                  ▼ Show more ({Math.min(PAGE_SIZE, past.length - pastCount)} more)
                </button>
              )}
              {pastCount > INITIAL_COUNT && (
                <button onClick={() => setPastCount(INITIAL_COUNT)} className="text-xs font-medium text-gray-500 hover:underline">
                  ▲ Collapse
                </button>
              )}
            </div>
          )}
        </div>
      )}

      <ConfirmDialog
        open={!!deleteTargetId}
        title="Delete hearing?"
        message="Are you sure you want to delete this hearing? This cannot be undone."
        confirmLabel="Delete"
        pending={deleting}
        onConfirm={confirmRemoveHearing}
        onCancel={() => setDeleteTargetId(null)}
      />

      <ConfirmDialog
        open={!!conflictMessage}
        title="Hearing time conflict"
        message={conflictMessage || ''}
        confirmLabel="Schedule anyway"
        danger={false}
        pending={saving}
        onConfirm={handleConfirmAnyway}
        onCancel={() => setConflictMessage(null)}
      />
    </div>
  )
}
