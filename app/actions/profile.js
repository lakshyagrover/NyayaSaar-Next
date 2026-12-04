'use server'

import { revalidatePath } from 'next/cache'
import { prisma } from '@/lib/prisma'
import { getUser } from '@/lib/session'
import { hashPassword, checkPassword } from '@/lib/password'
import { isValidEmail } from '@/lib/validate'
import { roleMeta } from '@/lib/roles'

export async function updateProfile(prevState, formData) {
  const user = await getUser()
  if (!user) return { error: 'Please log in again.' }

  const name = String(formData.get('name') || '').trim()
  const email = String(formData.get('email') || '').toLowerCase().trim()

  if (!name || !email) return { error: 'Name and email are required.' }
  if (!isValidEmail(email)) return { error: 'Please enter a valid email address.' }

  // Only the fields this user's role actually shows get read/saved -- an
  // Advocate's bar number input should never silently overwrite a Judge's
  // designation field for a role that doesn't show it.
  const data = { name, email }
  for (const field of roleMeta(user.role).profileFields) {
    const raw = String(formData.get(field) || '').trim()
    if (field === 'enrollmentYear') {
      data.enrollmentYear = raw ? Number(raw) : null
    } else {
      data[field] = raw || null
    }
  }

  if (email !== user.email) {
    const taken = await prisma.user.findUnique({ where: { email } })
    if (taken) return { error: 'This email is already in use.' }
  }

  await prisma.user.update({ where: { id: user.id }, data })

  revalidatePath('/', 'layout')
  return { ok: true, message: 'Profile updated.' }
}

export async function changePassword(prevState, formData) {
  const user = await getUser()
  if (!user) return { error: 'Please log in again.' }

  const current = String(formData.get('currentPassword') || '')
  const next = String(formData.get('newPassword') || '')
  const confirm = String(formData.get('confirmPassword') || '')

  if (!current || !next) return { error: 'Please fill in all password fields.' }
  if (next.length < 8) return { error: 'New password must be at least 8 characters.' }
  if (next !== confirm) return { error: 'New passwords do not match.' }

  const record = await prisma.user.findUnique({ where: { id: user.id } })
  if (!checkPassword(current, record.password)) return { error: 'Current password is incorrect.' }

  await prisma.user.update({ where: { id: user.id }, data: { password: hashPassword(next) } })
  return { ok: true, message: 'Password changed successfully.' }
}
