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
