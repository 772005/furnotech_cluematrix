'use server'

import { prisma } from '@/lib/db'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'

export async function addProduct(formData: FormData) {
  const name = formData.get('name') as string
  const miscellaneous = parseFloat((formData.get('miscellaneous') as string) || '0')
  const margin = parseFloat((formData.get('margin') as string) || '0')

  const data: Record<string, unknown> = { name, miscellaneous, margin, createdAt: new Date() }

  for (let i = 1; i <= 5; i++) {
    const label = formData.get(`label${i}`) as string
    const charges = formData.get(`charges${i}`) as string
    if (label && charges) {
      data[`label${i}`] = label
      data[`charges${i}`] = parseFloat(charges)
    } else {
      data[`label${i}`] = null
      data[`charges${i}`] = null
    }
  }

  await prisma.product.create({ data: data as Parameters<typeof prisma.product.create>[0]['data'] })
  revalidatePath('/master/products')
  redirect('/master/products')
}

export async function editProduct(id: number, formData: FormData) {
  const name = formData.get('name') as string
  const miscellaneous = parseFloat((formData.get('miscellaneous') as string) || '0')
  const margin = parseFloat((formData.get('margin') as string) || '0')

  const data: Record<string, unknown> = { name, miscellaneous, margin, updatedAt: new Date() }

  for (let i = 1; i <= 5; i++) {
    const label = formData.get(`label${i}`) as string
    const charges = formData.get(`charges${i}`) as string
    if (label && charges) {
      data[`label${i}`] = label
      data[`charges${i}`] = parseFloat(charges)
    } else {
      data[`label${i}`] = null
      data[`charges${i}`] = null
    }
  }

  await prisma.product.update({ where: { id }, data: data as Parameters<typeof prisma.product.update>[0]['data'] })
  revalidatePath('/master/products')
  redirect('/master/products')
}

export async function activateProduct(id: number) {
  await prisma.product.update({ where: { id }, data: { is_active: 1, updatedAt: new Date() } })
  revalidatePath('/master/products')
}

export async function deactivateProduct(id: number) {
  await prisma.product.update({ where: { id }, data: { is_active: 0, updatedAt: new Date() } })
  revalidatePath('/master/products')
}

export async function deleteProduct(id: number) {
  await prisma.product.update({ where: { id }, data: { is_deleted: 1, updatedAt: new Date() } })
  revalidatePath('/master/products')
}
