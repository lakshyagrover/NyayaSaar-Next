import { prisma } from '@/lib/prisma'
import { getUser } from '@/lib/session'
import { cleanCaseInput, isDuplicateError } from '@/lib/validate'

export async function GET(request) {
  const user = await getUser()
  if (!user) return Response.json({ message: 'Please log in again.' }, { status: 401 })

  const search = request.nextUrl.searchParams.get('search')?.trim()
  const where = { userId: user.id }
  if (search) {
    where.OR = [
      { title: { contains: search, mode: 'insensitive' } },
      { caseNumber: { contains: search, mode: 'insensitive' } },
    ]
  }

  const cases = await prisma.case.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    select: { id: true, title: true, caseNumber: true, court: true, caseType: true, status: true, judgmentDate: true },
  })

  return Response.json({ cases, count: cases.length })
}

export async function POST(request) {
  const user = await getUser()
  if (!user) return Response.json({ message: 'Please log in again.' }, { status: 401 })

  const body = await request.json().catch(() => ({}))
  const check = cleanCaseInput(body)
  if (check.error) return Response.json({ message: check.error }, { status: 400 })

  try {
    const newCase = await prisma.case.create({ data: { ...check.data, userId: user.id } })
    return Response.json({ message: 'Case created.', case: newCase }, { status: 201 })
  } catch (error) {
    if (isDuplicateError(error)) {
      return Response.json({ message: 'You already have a case with this case number.' }, { status: 409 })
    }
    console.error('[POST /api/cases]', error)
    return Response.json({ message: 'Internal server error.' }, { status: 500 })
  }
}
