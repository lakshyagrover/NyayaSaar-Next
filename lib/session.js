import crypto from 'crypto'
import { cache } from 'react'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { prisma } from './prisma'

const COOKIE_NAME = 'session'
const SEVEN_DAYS = 7 * 24 * 60 * 60 * 1000

export async function createSession(userId) {
  const token = crypto.randomBytes(32).toString('hex')
  const expiresAt = new Date(Date.now() + SEVEN_DAYS)

  await prisma.session.create({ data: { token, userId, expiresAt } })

  const cookieStore = await cookies()
  cookieStore.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    expires: expiresAt,
  })
}

export const getUser = cache(async () => {
  const cookieStore = await cookies()
  const token = cookieStore.get(COOKIE_NAME)?.value
  if (!token) return null

  const session = await prisma.session.findUnique({
    where: { token },
    include: { user: { select: {
      id: true, name: true, email: true, role: true,
      barNumber: true, barCouncilState: true, courtName: true, designation: true,
      specialization: true, institution: true, languagesKnown: true, phone: true,
      officeAddress: true, bio: true, enrollmentYear: true,
    } } },
  })

  if (!session || session.expiresAt < new Date()) return null
  return session.user
})

export async function requireUser() {
  const user = await getUser()
  if (!user) redirect('/login')
  return user
}

// Redirects to a dedicated top-level page (outside the (main) route group,
// same way (auth) pages have no sidebar) so it renders full-screen with no
// sidebar -- a notFound() here would still render inside (main)'s layout
// and MainShell, which always shows the sidebar regardless of what the
// page/not-found content is.
export async function requireAdmin() {
  const user = await requireUser()
  if (user.role !== 'ADMIN') redirect('/not-authorized')
  return user
}

export async function deleteSession() {
  const cookieStore = await cookies()
  const token = cookieStore.get(COOKIE_NAME)?.value
  if (token) {
    await prisma.session.deleteMany({ where: { token } })
  }
  cookieStore.delete(COOKIE_NAME)
}
