import { revalidatePath } from 'next/cache'
import { prisma } from '@/lib/prisma'
import { getUser } from '@/lib/session'
import { cleanCaseInput, isDuplicateError } from '@/lib/validate'

async function findOwnCase(id, userId) {
  return prisma.case.findFirst({ where: { id, userId } })
}

export async function GET(request, { params }) {
  const user = await getUser()
  if (!user) return Response.json({ message: 'Please log in again.' }, { status: 401 })

  const { id } = await params
  const caseRecord = await prisma.case.findFirst({
    where: { id, userId: user.id },
    include: { summary: true, citations: true, hearings: true },
  })
  if (!caseRecord) return Response.json({ message: 'Case not found.' }, { status: 404 })

  return Response.json({ case: caseRecord })
}

export async function PUT(request, { params }) {
  const user = await getUser()
  if (!user) return Response.json({ message: 'Please log in again.' }, { status: 401 })

  const { id } = await params
  if (!(await findOwnCase(id, user.id))) return Response.json({ message: 'Case not found.' }, { status: 404 })

  const body = await request.json().catch(() => ({}))
  const check = cleanCaseInput(body)
  if (check.error) return Response.json({ message: check.error }, { status: 400 })

  try {
    const updated = await prisma.case.update({ where: { id }, data: check.data })
    revalidatePath('/cases')
    return Response.json({ message: 'Case updated.', case: updated })
  } catch (error) {
    if (isDuplicateError(error)) {
      return Response.json({ message: 'You already have a case with this case number.' }, { status: 409 })
    }
    console.error('[PUT /api/cases/[id]]', error)
    return Response.json({ message: 'Internal server error.' }, { status: 500 })
  }
}

export async function DELETE(request, { params }) {
  const user = await getUser()
  if (!user) return Response.json({ message: 'Please log in again.' }, { status: 401 })

  const { id } = await params
  if (!(await findOwnCase(id, user.id))) return Response.json({ message: 'Case not found.' }, { status: 404 })

  await prisma.case.delete({ where: { id } })
  revalidatePath('/cases')
  revalidatePath('/dashboard')
  return Response.json({ message: 'Case deleted.', id })
}
