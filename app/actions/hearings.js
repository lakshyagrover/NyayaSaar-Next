'use server'

import { revalidatePath } from 'next/cache'
import { prisma } from '@/lib/prisma'
import { getUser } from '@/lib/session'
import { parseHearingDate, HEARING_STATUSES } from '@/lib/validate'

function refresh() {
  revalidatePath('/hearings')
  revalidatePath('/dashboard')
}

export async function saveHearing(input) {
  const user = await getUser()
  if (!user) return { error: 'Please log in again.' }

  const { date, error } = parseHearingDate(input.date)
  if (error) return { error }

  const data = {
    date,
    time: input.time || null,
    location: input.location?.trim() || null,
    notes: input.notes?.trim() || null,
  }

  // Only warn when a specific time is entered and it exactly matches
  // another hearing (of this same user) already on that day -- no time
  // entered means "time TBD" for both, which isn't a real clash to flag.
  // The warning doesn't block anything by itself; the client re-submits
  // with force:true once the user confirms they want to go ahead anyway.
  if (!input.force && data.time) {
    const dayStart = new Date(date)
    dayStart.setHours(0, 0, 0, 0)
    const dayEnd = new Date(dayStart)
    dayEnd.setDate(dayEnd.getDate() + 1)

    const clash = await prisma.hearing.findFirst({
      where: {
        userId: user.id,
        date: { gte: dayStart, lt: dayEnd },
        time: data.time,
        status: { not: 'CANCELLED' },
        ...(input.id ? { NOT: { id: input.id } } : {}),
      },
      include: { case: { select: { title: true, caseNumber: true } } },
    })

    if (clash) {
      return {
        conflict: true,
        message: `You already have a hearing for "${clash.case.title}" (${clash.case.caseNumber}) at ${data.time} on this date.`,
      }
    }
  }

  if (input.id) {
    const hearing = await prisma.hearing.findFirst({ where: { id: input.id, userId: user.id } })
    if (!hearing) return { error: 'Hearing not found.' }
    await prisma.hearing.update({ where: { id: hearing.id }, data })
  } else {
    if (!input.caseId) return { error: 'Please select a case and a date.' }
    const caseRecord = await prisma.case.findFirst({ where: { id: input.caseId, userId: user.id } })
    if (!caseRecord) return { error: 'Case not found or you do not have permission.' }
    await prisma.hearing.create({ data: { ...data, caseId: caseRecord.id, userId: user.id } })
  }

  refresh()
  return { ok: true }
}

export async function changeHearingStatus(id, status) {
  const user = await getUser()
  if (!user) return { error: 'Please log in again.' }
  if (!HEARING_STATUSES.includes(status)) return { error: 'Invalid status.' }

  const result = await prisma.hearing.updateMany({ where: { id, userId: user.id }, data: { status } })
  if (result.count === 0) return { error: 'Hearing not found.' }

  refresh()
  return { ok: true }
}

export async function deleteHearing(id) {
  const user = await getUser()
  if (!user) return { error: 'Please log in again.' }

  const result = await prisma.hearing.deleteMany({ where: { id, userId: user.id } })
  if (result.count === 0) return { error: 'Hearing not found.' }

  refresh()
  return { ok: true }
}
