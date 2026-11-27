import { redirect } from 'next/navigation'
import { getUser } from '@/lib/session'
import RegisterForm from './RegisterForm'

export const metadata = { title: 'Register' }

export default async function RegisterPage() {
  const user = await getUser()
  if (user) redirect('/dashboard')

  return <RegisterForm />
}
