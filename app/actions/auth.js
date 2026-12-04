'use server'

import crypto from 'crypto'
import { redirect } from 'next/navigation'
import { headers } from 'next/headers'
import { prisma } from '@/lib/prisma'
import { hashPassword, checkPassword } from '@/lib/password'
import { createSession, deleteSession } from '@/lib/session'
import { isValidEmail } from '@/lib/validate'
import { ROLES } from '@/lib/roles'
import { sendVerificationEmail } from '@/lib/email'

const VERIFICATION_TOKEN_TTL = 60 * 60 * 1000 // 1 hour

// Building the link from the request's own host header breaks once a
// Vercel *preview* deployment (its URL carries a random hash, e.g.
// nyayasaar-portal-abc123-....vercel.app) is behind it -- preview URLs
// sit behind Vercel's own Deployment Protection sign-in wall, so the
// email link lands there instead of this app's login page. Setting
// APP_URL to the stable production domain in Vercel's project env vars
// fixes that; request-host stays the fallback so local dev needs no setup.
async function baseUrl() {
  if (process.env.APP_URL) return process.env.APP_URL.replace(/\/$/, '')

  const h = await headers()
  const host = h.get('host')
  const protocol = host?.startsWith('localhost') || host?.startsWith('127.0.0.1') ? 'http' : 'https'
  return `${protocol}://${host}`
}

export async function login(prevState, formData) {
  const email = String(formData.get('email') || '').toLowerCase().trim()
  const plain = String(formData.get('password') || '')
  const token = String(formData.get('token') || '')

  if (!email || !plain) {
    return { error: 'Please enter your email and password.', email, token }
  }

  const user = await prisma.user.findUnique({ where: { email } })
  if (!user) {
    return { error: 'This email is not registered. Please register first.', notRegistered: true, email, token }
  }
  if (!checkPassword(plain, user.password)) {
    return { error: 'Incorrect password.', email, token }
  }

  if (!user.emailVerified) {
    // Arriving here without a token means they never clicked the
    // verification link at all -- send them back to request one.
    if (!token) {
      return { error: 'Please verify your email first. Check your inbox for the verification link.', notVerified: true, email }
    }

    const record = await prisma.verificationToken.findUnique({ where: { token } })
    if (!record || record.expiresAt < new Date() || record.userId !== user.id) {
      return { error: 'This verification link is invalid or has expired. Please register again.', email }
    }

    // The link only proves they control the inbox -- entering the correct
    // password here (checked above) is what proves they are the one who
    // set it, so both together are what activate the account.
    await prisma.user.update({ where: { id: user.id }, data: { emailVerified: true } })
    await prisma.verificationToken.deleteMany({ where: { userId: user.id } })
  }

  await createSession(user.id)
  // The query param tells MainShell to show a one-time "Welcome back" toast
  // right after a real sign-in -- it's stripped from the URL immediately after.
  redirect('/dashboard?welcome=1')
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
  if (existing) {
    // An existing but never-verified account from an earlier, abandoned
    // registration attempt is not a real account yet -- let them register
    // again with a (possibly new) password and resend a fresh link.
    if (!existing.emailVerified) {
      await prisma.user.update({ where: { id: existing.id }, data: { name, password: hashPassword(plain), role } })
      await sendNewVerificationToken(existing)
      return { ok: true, message: `We sent a verification link to ${email}. Open it and sign in with the password you just set to activate your account.`, email }
    }
    return { error: 'An account with this email already exists.', values }
  }

  const user = await prisma.user.create({
    data: { name, email, role, password: hashPassword(plain), emailVerified: false },
  })

  await sendNewVerificationToken(user)

  return { ok: true, message: `We sent a verification link to ${email}. Open it and sign in with the password you just set to activate your account.`, email }
}

async function sendNewVerificationToken(user) {
  // Clear any earlier unused tokens for this account before issuing a new
  // one, so an old email link can never be used after a fresh one is sent.
  await prisma.verificationToken.deleteMany({ where: { userId: user.id } })

  const token = crypto.randomBytes(32).toString('hex')
  await prisma.verificationToken.create({
    data: { token, userId: user.id, expiresAt: new Date(Date.now() + VERIFICATION_TOKEN_TTL) },
  })

  // The link lands back on the login page itself (not a separate page) --
  // the token rides along as a query param so login() can consume it once
  // the user re-enters their password there.
  const link = `${await baseUrl()}/login?token=${token}&email=${encodeURIComponent(user.email)}`
  await sendVerificationEmail({ to: user.email, name: user.name, link })
}

export async function logout() {
  await deleteSession()
  redirect('/login')
}
