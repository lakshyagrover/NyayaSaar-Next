import { prisma } from '@/lib/prisma'
import { getUser } from '@/lib/session'
import { summarizeJudgment, errorInfo, MODEL } from '@/lib/summary'

export const maxDuration = 300

const casesInProgress = new Set()

export async function POST(request) {
  const user = await getUser()
  if (!user) return Response.json({ message: 'Please log in again.' }, { status: 401 })

  const body = await request.json().catch(() => ({}))
  const caseId = body.caseId
  if (!caseId) return Response.json({ message: 'caseId is required.' }, { status: 400 })

  const caseRecord = await prisma.case.findFirst({
    where: { id: caseId, userId: user.id },
    include: { citations: true },
  })
  if (!caseRecord) {
    return Response.json({ message: 'Case not found or you do not have permission to view it.' }, { status: 404 })
  }
  if (!caseRecord.extractedText?.trim()) {
    return Response.json({ message: 'No extracted judgment text found for this case.', code: 'NO_EXTRACTED_TEXT' }, { status: 400 })
  }
  if (!process.env.GROQ_API_KEY?.trim()) {
    return Response.json(
      { message: 'AI summarization is not available right now. Please contact the administrator.', code: 'API_KEY_NOT_CONFIGURED' },
      { status: 503 },
    )
  }
  if (casesInProgress.has(caseId)) {
    return Response.json({ message: 'Summary is already being generated for this case. Please wait.' }, { status: 409 })
  }

  casesInProgress.add(caseId)

  try {
    await prisma.case.update({ where: { id: caseId }, data: { status: 'PROCESSING' } })

    const { sections, caseNames } = await summarizeJudgment(caseRecord)

    await prisma.summary.upsert({
      where: { caseId },
      create: { caseId, ...sections, model: MODEL },
      update: { ...sections, model: MODEL, generatedAt: new Date() },
    })
    await prisma.case.update({ where: { id: caseId }, data: { status: 'COMPLETED' } })

    const existing = new Set(caseRecord.citations.map((c) => c.citation.toLowerCase()))
    const newNames = caseNames.filter((c) => !existing.has(c.toLowerCase()))
    if (newNames.length > 0) {
      await prisma.citation.createMany({
        data: newNames.map((c) => ({ caseId, citation: c, type: 'case_name' })),
      })
    }

    return Response.json({ message: 'AI Summary generated successfully.' }, { status: 201 })
  } catch (error) {
    await prisma.case.update({ where: { id: caseId }, data: { status: 'FAILED' } }).catch(() => {})
    const e = errorInfo(error)
    return Response.json({ message: e.message, code: e.code }, { status: e.status })
  } finally {
    casesInProgress.delete(caseId)
  }
}
