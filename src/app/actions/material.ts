'use server'

import { prisma } from '@/lib/db'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { calculateFoamPrice } from '@/lib/math'

export async function addMaterial(formData: FormData) {
  const name = formData.get('name') as string
  const price = parseFloat(formData.get('price') as string)
  const type = (formData.get('type') as string) || null
  const unit = (formData.get('unit') as string) || null
  const size = (formData.get('size') as string) || null
  const isFoam = formData.get('is_foam') === '1' ? 1 : 0

  const material = await prisma.material.create({
    data: {
      name,
      price,
      type,
      unit,
      size,
      is_foam: isFoam,
      createdAt: new Date(),
    },
  })

  if (isFoam) {
    const isDensity = parseInt(formData.get('is_density') as string)
    const sheetPrice = parseFloat(formData.get('sheet_price') as string) || 0
    const sheetSize1 = parseFloat(formData.get('sheet_size1') as string) || 1
    const sheetSize2 = parseFloat(formData.get('sheet_size2') as string) || 1
    const s1 = parseFloat(formData.get('size1') as string) || 0
    const s2 = parseFloat(formData.get('size2') as string) || 0
    const s3 = parseFloat(formData.get('size3') as string) || 0

    await prisma.foamMaterial.create({
      data: {
        material_id: material.id,
        is_density: isDensity,
        sheet_price: sheetPrice,
        sheet_size1: sheetSize1,
        sheet_size2: sheetSize2,
        size1: s1,
        size2: s2,
        size3: s3,
        createdAt: new Date(),
      },
    })
  }

  revalidatePath('/master/material')
  redirect('/master/material')
}

export async function editMaterial(id: number, formData: FormData) {
  const name = formData.get('name') as string
  const price = parseFloat(formData.get('price') as string)
  const type = (formData.get('type') as string) || null
  const unit = (formData.get('unit') as string) || null
  const size = (formData.get('size') as string) || null
  const isFoam = formData.get('is_foam') === '1' ? 1 : 0

  await prisma.material.update({
    where: { id },
    data: { name, price, type, unit, size, is_foam: isFoam, updatedAt: new Date() },
  })

  const existingFoam = await prisma.foamMaterial.findUnique({ where: { material_id: id } })

  if (isFoam) {
    const isDensity = parseInt(formData.get('is_density') as string)
    const sheetPrice = parseFloat(formData.get('sheet_price') as string) || 0
    const sheetSize1 = parseFloat(formData.get('sheet_size1') as string) || 1
    const sheetSize2 = parseFloat(formData.get('sheet_size2') as string) || 1
    const s1 = parseFloat(formData.get('size1') as string) || 0
    const s2 = parseFloat(formData.get('size2') as string) || 0
    const s3 = parseFloat(formData.get('size3') as string) || 0

    if (existingFoam) {
      await prisma.foamMaterial.update({
        where: { material_id: id },
        data: { is_density: isDensity, sheet_price: sheetPrice, sheet_size1: sheetSize1, sheet_size2: sheetSize2, size1: s1, size2: s2, size3: s3 },
      })
    } else {
      await prisma.foamMaterial.create({
        data: { material_id: id, is_density: isDensity, sheet_price: sheetPrice, sheet_size1: sheetSize1, sheet_size2: sheetSize2, size1: s1, size2: s2, size3: s3, createdAt: new Date() },
      })
    }
  } else if (existingFoam) {
    await prisma.foamMaterial.delete({ where: { material_id: id } })
  }

  revalidatePath('/master/material')
  redirect('/master/material')
}

export async function activateMaterial(id: number) {
  await prisma.material.update({ where: { id }, data: { is_active: 1, updatedAt: new Date() } })
  revalidatePath('/master/material')
}

export async function deactivateMaterial(id: number) {
  await prisma.material.update({ where: { id }, data: { is_active: 0, updatedAt: new Date() } })
  revalidatePath('/master/material')
}

export async function deleteMaterial(id: number) {
  await prisma.material.update({ where: { id }, data: { is_deleted: 1, updatedAt: new Date() } })
  revalidatePath('/master/material')
}
