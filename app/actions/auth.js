'use server'

import { redirect } from 'next/navigation'
import { prisma } from '@/lib/prisma'
import { hashPassword, checkPassword } from '@/lib/password'
import { createSession, deleteSession } from '@/lib/session'
import { isValidEmail } from '@/lib/validate'

const ROLES = ['JUDGE', 'ADVOCATE', 'COURT_STAFF', 'RESEARCHER']

export async function login(prevState, formData) {
  const email = String(formData.get('email') || '').toLowerCase().trim()
  const plain = String(formData.get('password') || '')

  if (!email || !plain) {
    return { error: 'Please enter your email and password.', email }
  }

  const user = await prisma.user.findUnique({ where: { email } })
  if (!user) {
    return { error: 'This email is not registered. Please register first.', notRegistered: true, email }
  }
  if (!checkPassword(plain, user.password)) {
    return { error: 'Incorrect password.', email }
  }

  await createSession(user.id)
  redirect('/dashboard')
}

export async function register(prevState, formData) {
  const name = String(formData.get('name') || '').trim()
  const email = String(formData.get('email') || '').toLowerCase().trim()
  const plain = String(formData.get('password') || '')
  let role = String(formData.get('role') || 'ADVOCATE')

  const values = { name, email, role }

  if (!name || !email || !plain) return { error: 'Name, email and password are required.', values }
  if (!isValidEmail(email)) return { error: 'Please enter a valid email address.', values }
  if (plain.length < 8) return { error: 'Password must be at least 8 characters.', values }
  if (!ROLES.includes(role)) role = 'ADVOCATE'

  if (process.env.ADMIN_EMAIL && email === process.env.ADMIN_EMAIL.toLowerCase().trim()) {
    role = 'ADMIN'
  }

  const existing = await prisma.user.findUnique({ where: { email } })
  if (existing) return { error: 'An account with this email already exists.', values }

  const user = await prisma.user.create({
    data: { name, email, role, password: hashPassword(plain) },
  })

  await createSession(user.id)
  redirect('/dashboard')
}

export async function logout() {
  await deleteSession()
  redirect('/login')
}
