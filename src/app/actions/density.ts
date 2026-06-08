'use server'

import { prisma } from '@/lib/db'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { calculateFoamPrice } from '@/lib/math'

// MySQL `density.price` and foam_material `sheet_price` are stored as TEXT — write them as strings.
export async function addDensity(formData: FormData) {
  const name = formData.get('name') as string
  const price = String(parseFloat(formData.get('price') as string) || 0)
  await prisma.density.create({ data: { name, price, createdAt: new Date() } })
  revalidatePath('/master/density')
  redirect('/master/density')
}

export async function editDensity(id: number, formData: FormData) {
  const name = formData.get('name') as string
  const newPrice = parseFloat(formData.get('price') as string) || 0

  await prisma.density.update({ where: { id }, data: { name, price: String(newPrice), updatedAt: new Date() } })

  // Cascade recalculate all foam materials linked to this density
  const foamMaterials = await prisma.foamMaterial.findMany({ where: { is_density: id } })
  for (const foam of foamMaterials) {
    const ss1 = Number(foam.sheet_size1) || 1
    const ss2 = Number(foam.sheet_size2) || 1
    const s1 = Number(foam.size1) || 0
    const s2 = Number(foam.size2) || 0
    const s3 = Number(foam.size3) || 0

    const newMaterialPrice = calculateFoamPrice(newPrice, ss1, ss2, s1, s2, s3)

    await prisma.material.update({ where: { id: foam.material_id }, data: { price: newMaterialPrice } })
    await prisma.foamMaterial.update({ where: { id: foam.id }, data: { sheet_price: String(newPrice) } })
  }

  revalidatePath('/master/density')
  revalidatePath('/master/material')
  redirect('/master/density')
}

export async function activateDensity(id: number) {
  await prisma.density.update({ where: { id }, data: { is_active: 1, updatedAt: new Date() } })
  revalidatePath('/master/density')
}

export async function deactivateDensity(id: number) {
  await prisma.density.update({ where: { id }, data: { is_active: 0, updatedAt: new Date() } })
  revalidatePath('/master/density')
}

export async function deleteDensity(id: number) {
  await prisma.density.update({ where: { id }, data: { is_deleted: 1, updatedAt: new Date() } })
  revalidatePath('/master/density')
}
