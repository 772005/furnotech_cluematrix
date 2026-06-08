'use server'

import { signOut } from 'next-auth/react'
import { redirect } from 'next/navigation'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/db'
import bcrypt from 'bcryptjs'

export async function logout() {
  redirect('/login')
}

export async function changePassword(formData: FormData) {
  const session = await getServerSession(authOptions)
  if (!session) redirect('/login')

  const oldPassword = formData.get('old_password') as string
  const newPassword = formData.get('new_password') as string
  const confirmPassword = formData.get('confirm_password') as string

  if (newPassword !== confirmPassword) {
    return { error: 'Passwords do not match!' }
  }

  if (newPassword.length < 8) {
    return { error: 'New password must be at least 8 characters!' }
  }

  const userId = parseInt((session.user as { admin_id?: string }).admin_id || '0')
  const user = await prisma.user.findUnique({ where: { id: userId } })

  if (!user) return { error: 'User not found!' }

  const isValid = await bcrypt.compare(oldPassword, user.password)
  if (!isValid) return { error: 'Old password is incorrect!' }

  const hashedPassword = await bcrypt.hash(newPassword, 12)
  await prisma.user.update({
    where: { id: userId },
    data: { password: hashedPassword, updatedAt: new Date() },
  })

  return { success: 'Password updated successfully!' }
}
