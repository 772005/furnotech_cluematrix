'use server'

import { prisma } from '@/lib/db'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'

export async function addTax(formData: FormData) {
  const name = formData.get('name') as string
  const percentage = parseFloat(formData.get('percentage') as string)
  await prisma.tax.create({ data: { name, percentage, createdAt: new Date() } })
  revalidatePath('/master/taxes')
  redirect('/master/taxes')
}

export async function editTax(id: number, formData: FormData) {
  const name = formData.get('name') as string
  const percentage = parseFloat(formData.get('percentage') as string)
  await prisma.tax.update({ where: { id }, data: { name, percentage, updatedAt: new Date() } })
  revalidatePath('/master/taxes')
  redirect('/master/taxes')
}

export async function activateTax(id: number) {
  await prisma.tax.update({ where: { id }, data: { is_active: 1, updatedAt: new Date() } })
  revalidatePath('/master/taxes')
}

export async function deactivateTax(id: number) {
  await prisma.tax.update({ where: { id }, data: { is_active: 0, updatedAt: new Date() } })
  revalidatePath('/master/taxes')
}

export async function deleteTax(id: number) {
  await prisma.tax.update({ where: { id }, data: { is_deleted: 1, updatedAt: new Date() } })
  revalidatePath('/master/taxes')
}
