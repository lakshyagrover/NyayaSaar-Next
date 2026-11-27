import { prisma } from '@/lib/prisma'
import { getUser } from '@/lib/session'

export async function GET(request, { params }) {
  const user = await getUser()
  if (!user) return Response.json({ message: 'Please log in again.' }, { status: 401 })

  const { id } = await params
  const doc = await prisma.document.findFirst({
    where: { id, case: { userId: user.id } },
  })
  if (!doc) return Response.json({ message: 'Document not found.' }, { status: 404 })

  return new Response(doc.data, {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `inline; filename="${encodeURIComponent(doc.fileName)}"`,
      'Cache-Control': 'private, no-store',
    },
  })
}
