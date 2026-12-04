'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { prisma } from '@/lib/prisma'
import { getUser } from '@/lib/session'
import { extractText } from '@/lib/pdf'
import { findCitations } from '@/lib/citations'
import { cleanCaseInput, isDuplicateError, CASE_STATUSES } from '@/lib/validate'

const MAX_BYTES = 20 * 1024 * 1024

export async function uploadJudgment(formData) {
  const user = await getUser()
  if (!user) return { error: 'Please log in again.' }

  const file = formData.get('file')
  if (!file || typeof file === 'string' || file.size === 0) {
    return { error: 'Please select a PDF judgment file to upload.' }
  }
  if (file.size > MAX_BYTES) {
    return { error: 'File size exceeds the 20 MB limit.' }
  }
  if (!file.name.toLowerCase().endsWith('.pdf')) {
    return { error: 'Only PDF files are supported. Please select a valid .pdf judgment file.' }
  }

  const check = cleanCaseInput({
    title: formData.get('title'),
    caseNumber: formData.get('caseNumber'),
    court: formData.get('court'),
    judgmentDate: formData.get('date'),
    caseType: formData.get('caseType'),
  })
  if (check.error) return { error: check.error }

  const buffer = Buffer.from(await file.arrayBuffer())
  if (buffer.subarray(0, 5).toString('ascii') !== '%PDF-') {
    return { error: 'This file is not a valid PDF.' }
  }

  const { text, pages } = await extractText(buffer)
  const fileName = file.name.replace(/[^\w.-]/g, '_')

  try {
    const newCase = await prisma.case.create({
      data: {
        ...check.data,
        caseType: check.data.caseType || 'Criminal',
        status: text ? 'COMPLETED' : 'PENDING',
        extractedText: text,
        userId: user.id,
        document: { create: { fileName, fileSize: file.size, data: buffer } },
      },
    })

    revalidatePath('/cases')
    revalidatePath('/dashboard')
    return { ok: true, caseId: newCase.id, textLength: text ? text.length : 0, pages }
  } catch (error) {
    if (isDuplicateError(error)) return { error: 'You already have a case with this case number.' }
    console.error('[uploadJudgment]', error)
    return { error: 'Failed to save the judgment. Please try again.' }
  }
}

export async function createCase(input) {
  const user = await getUser()
  if (!user) return { error: 'Please log in again.' }

  const check = cleanCaseInput(input)
  if (check.error) return { error: check.error }

  const status = CASE_STATUSES.includes(input.status) ? input.status : 'PENDING'

  try {
    await prisma.case.create({ data: { ...check.data, status, userId: user.id } })
  } catch (error) {
    if (isDuplicateError(error)) return { error: 'You already have a case with this case number.' }
    console.error('[createCase]', error)
    return { error: 'Failed to create case.' }
  }

  revalidatePath('/cases')
  revalidatePath('/dashboard')
  return { ok: true, message: 'Case created successfully.' }
}

export async function updateCase(id, input) {
  const user = await getUser()
  if (!user) return { error: 'Please log in again.' }

  const existing = await prisma.case.findFirst({ where: { id, userId: user.id } })
  if (!existing) return { error: 'Case not found or you do not have permission to edit it.' }

  const check = cleanCaseInput(input)
  if (check.error) return { error: check.error }

  const data = { ...check.data }
  if (CASE_STATUSES.includes(input.status)) data.status = input.status
  if (typeof input.extractedText === 'string') data.extractedText = input.extractedText.trim() || null

  try {
    await prisma.case.update({ where: { id }, data })
  } catch (error) {
    if (isDuplicateError(error)) return { error: 'You already have a case with this case number.' }
    console.error('[updateCase]', error)
    return { error: 'Failed to update case.' }
  }

  revalidatePath(`/cases/${id}`)
  revalidatePath('/cases')
  return { ok: true, message: 'Case updated successfully.' }
}

export async function deleteCase(id) {
  const user = await getUser()
  if (!user) return { error: 'Please log in again.' }

  const result = await prisma.case.deleteMany({ where: { id, userId: user.id } })
  if (result.count === 0) return { error: 'Case not found or you do not have permission to delete it.' }

  revalidatePath('/cases')
  revalidatePath('/dashboard')
  redirect('/cases')
}

export async function reExtractText(id) {
  const user = await getUser()
  if (!user) return { error: 'Please log in again.' }

  const caseRecord = await prisma.case.findFirst({
    where: { id, userId: user.id },
    include: { document: true },
  })
  if (!caseRecord) return { error: 'Case not found.' }
  if (!caseRecord.document) return { error: 'No PDF is attached to this case. Please upload a PDF first.' }

  const { text, pages } = await extractText(Buffer.from(caseRecord.document.data))
  if (!text) return { error: 'No digital text layer found in this PDF (it may be a scanned document).' }

  await prisma.case.update({ where: { id }, data: { extractedText: text } })

  revalidatePath(`/cases/${id}`)
  return { ok: true, message: `Re-extracted ${text.length.toLocaleString()} characters from ${pages} page(s).` }
}

export async function extractCitations(id) {
  const user = await getUser()
  if (!user) return { error: 'Please log in again.' }

  const caseRecord = await prisma.case.findFirst({ where: { id, userId: user.id } })
  if (!caseRecord) return { error: 'Case not found.' }
  if (!caseRecord.extractedText?.trim()) {
    return { error: 'No extracted text available. Upload a digital PDF first to enable citation extraction.' }
  }

  const found = findCitations(caseRecord.extractedText)

  await prisma.$transaction([
    prisma.citation.deleteMany({ where: { caseId: id, NOT: { type: 'case_name' } } }),
    prisma.citation.createMany({
      data: found.map((c) => ({ caseId: id, citation: c.citation, type: c.type, context: c.context })),
    }),
  ])

  revalidatePath(`/cases/${id}`)
  revalidatePath(`/cases/${id}/similar`)
  return {
    ok: true,
    message: found.length === 0
      ? 'No legal citations were detected in this judgment text.'
      : `${found.length} citation(s) extracted and saved successfully.`,
  }
}

export async function toggleCaseBookmark(id) {
  const user = await getUser()
  if (!user) return { error: 'Please log in again.' }

  const caseRecord = await prisma.case.findFirst({ where: { id, userId: user.id } })
  if (!caseRecord) return { error: 'Case not found.' }

  const updated = await prisma.case.update({
    where: { id },
    data: { bookmarked: !caseRecord.bookmarked },
  })

  revalidatePath(`/cases/${id}`)
  revalidatePath('/cases')
  return { ok: true, bookmarked: updated.bookmarked }
}

export async function toggleCitationBookmark(citationId) {
  const user = await getUser()
  if (!user) return { error: 'Please log in again.' }

  // Citations have no userId of their own -- ownership is checked through
  // the case they belong to, same pattern as every other citation action.
  const citation = await prisma.citation.findFirst({
    where: { id: citationId, case: { userId: user.id } },
  })
  if (!citation) return { error: 'Citation not found.' }

  const updated = await prisma.citation.update({
    where: { id: citationId },
    data: { bookmarked: !citation.bookmarked },
  })

  revalidatePath(`/cases/${citation.caseId}`)
  revalidatePath(`/cases/${citation.caseId}/summary`)
  return { ok: true, bookmarked: updated.bookmarked }
}

export async function toggleSummaryReviewed(caseId) {
  const user = await getUser()
  if (!user) return { error: 'Please log in again.' }

  const caseRecord = await prisma.case.findFirst({
    where: { id: caseId, userId: user.id },
    include: { summary: true },
  })
  if (!caseRecord) return { error: 'Case not found.' }
  if (!caseRecord.summary) return { error: 'No summary exists for this case yet.' }

  const updated = await prisma.summary.update({
    where: { caseId },
    data: { reviewed: !caseRecord.summary.reviewed },
  })

  revalidatePath(`/cases/${caseId}/summary`)
  return { ok: true, reviewed: updated.reviewed }
}
