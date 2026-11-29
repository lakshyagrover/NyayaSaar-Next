'use server'

import { revalidatePath } from 'next/cache'
import { prisma } from '@/lib/prisma'
import { requireAdmin } from '@/lib/session'

export async function deleteUser(userId) {
  const admin = await requireAdmin()

  if (userId === admin.id) {
    return { error: 'You cannot delete your own account from the admin page.' }
  }

  const target = await prisma.user.findUnique({ where: { id: userId } })
  if (!target) return { error: 'User not found.' }

  // Deleting a user also removes their cases, summaries, citations and
  // hearings, because the schema cascades on delete.
  await prisma.user.delete({ where: { id: userId } })

  revalidatePath('/admin')
  return { ok: true, message: `Account "${target.email}" deleted.` }
}
