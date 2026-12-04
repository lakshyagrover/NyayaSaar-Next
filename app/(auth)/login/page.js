import { redirect } from 'next/navigation'
import { getUser } from '@/lib/session'
import LoginForm from './LoginForm'

export const metadata = { title: 'Sign in' }

export default async function LoginPage({ searchParams }) {
  const user = await getUser()
  if (user) redirect('/dashboard')

  const params = await searchParams
  const token = typeof params?.token === 'string' ? params.token : ''
  const prefillEmail = typeof params?.email === 'string' ? params.email : ''

  return <LoginForm token={token} prefillEmail={prefillEmail} />
}
