import { redirect } from 'next/navigation'
import { getUser } from '@/lib/session'
import LoginForm from './LoginForm'

export const metadata = { title: 'Sign in' }

export default async function LoginPage() {
  const user = await getUser()
  if (user) redirect('/dashboard')

  return <LoginForm />
}
