'use server'

import { prisma } from '@/lib/db'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { writeFile } from 'fs/promises'
import path from 'path'

export async function saveCustomProduct(formData: FormData) {
  const productId = formData.get('product_id') as string
  const productName = formData.get('product_name') as string
  const materialIds = formData.getAll('material_id[]') as string[]
  const materialQtys = formData.getAll('material_quantity[]') as string[]
  const materialPrices = formData.getAll('material_price[]') as string[]
  const materialDefaultPrices = formData.getAll('material_default_price[]') as string[]
  const labours = formData.getAll('labour[]') as string[]
  const labelLabours = formData.getAll('labellabour[]') as string[]
  const taxId = formData.get('tax_id') as string
  const total = parseFloat(formData.get('total') as string) || 0
  const miscellaneous = parseFloat(formData.get('miscellaneous') as string) || 0
  const margin = parseFloat(formData.get('margin') as string) || 0

  const result = await prisma.customProduct.create({
    data: {
      product_id: productId ? parseInt(productId) : null,
      product_name: productName,
      material_id: materialIds.join(','),
      material_quantity: materialQtys.join(','),
      material_price: materialPrices.join(','),
      material_default_price: materialDefaultPrices.join(','),
      labour: labours.join(','),
      labellabour: labelLabours.join(','),
      tax_id: taxId || null,
      total,
      miscellaneous,
      margin,
      createdAt: new Date(),
    },
  })

  // Set custom_no
  const customNo = 'FURNOT000' + result.id
  await prisma.customProduct.update({ where: { id: result.id }, data: { custom_no: customNo } })

  // Write back to product template if selected
  if (productId) {
    const updateData: Record<string, unknown> = { miscellaneous, margin, updatedAt: new Date() }
    labelLabours.forEach((label, i) => {
      if (label && labours[i]) {
        updateData[`label${i + 1}`] = label
        updateData[`charges${i + 1}`] = parseFloat(labours[i])
      }
    })
    await prisma.product.update({ where: { id: parseInt(productId) }, data: updateData as Parameters<typeof prisma.product.update>[0]['data'] })
  }

  revalidatePath('/custom-products')
  redirect(`/custom-products/${result.id}`)
}

export async function updateCustomProduct(id: number, formData: FormData) {
  const productId = formData.get('product_id') as string
  const productName = formData.get('product_name') as string
  const materialIds = formData.getAll('material_id[]') as string[]
  const materialQtys = formData.getAll('material_quantity[]') as string[]
  const materialPrices = formData.getAll('material_price[]') as string[]
  const materialDefaultPrices = formData.getAll('material_default_price[]') as string[]
  const labours = formData.getAll('labour[]') as string[]
  const labelLabours = formData.getAll('labellabour[]') as string[]
  const taxId = formData.get('tax_id') as string
  const total = parseFloat(formData.get('total') as string) || 0
  const miscellaneous = parseFloat(formData.get('miscellaneous') as string) || 0
  const margin = parseFloat(formData.get('margin') as string) || 0

  let imagePath: string | undefined

  const imageFile = formData.get('image') as File | null
  if (imageFile && imageFile.size > 0) {
    const ext = imageFile.name.split('.').pop()
    const now = new Date()
    const filename = `img_${now.getFullYear()}_${String(now.getMonth()+1).padStart(2,'0')}_${String(now.getDate()).padStart(2,'0')}_${String(now.getHours()).padStart(2,'0')}_${String(now.getMinutes()).padStart(2,'0')}_${String(now.getSeconds()).padStart(2,'0')}.${ext}`
    const bytes = await imageFile.arrayBuffer()
    const buffer = Buffer.from(bytes)
    const uploadPath = path.join(process.cwd(), 'public', 'uploads', filename)
    await writeFile(uploadPath, buffer)
    imagePath = `uploads/${filename}`
  }

  await prisma.customProduct.update({
    where: { id },
    data: {
      product_id: productId ? parseInt(productId) : null,
      product_name: productName,
      material_id: materialIds.join(','),
      material_quantity: materialQtys.join(','),
      material_price: materialPrices.join(','),
      material_default_price: materialDefaultPrices.join(','),
      labour: labours.join(','),
      labellabour: labelLabours.join(','),
      tax_id: taxId || null,
      total,
      miscellaneous,
      margin,
      ...(imagePath ? { image: imagePath } : {}),
      updatedAt: new Date(),
    },
  })

  if (productId) {
    const updateData: Record<string, unknown> = { miscellaneous, margin, updatedAt: new Date() }
    labelLabours.forEach((label, i) => {
      if (label && labours[i]) {
        updateData[`label${i + 1}`] = label
        updateData[`charges${i + 1}`] = parseFloat(labours[i])
      }
    })
    await prisma.product.update({ where: { id: parseInt(productId) }, data: updateData as Parameters<typeof prisma.product.update>[0]['data'] })
  }

  revalidatePath('/custom-products')
  redirect('/custom-products')
}

export async function activateCustomProduct(id: number) {
  await prisma.customProduct.update({ where: { id }, data: { is_active: 1, updatedAt: new Date() } })
  revalidatePath('/custom-products')
}

export async function deactivateCustomProduct(id: number) {
  await prisma.customProduct.update({ where: { id }, data: { is_active: 0, updatedAt: new Date() } })
  revalidatePath('/custom-products')
}

export async function deleteCustomProduct(id: number) {
  await prisma.customProduct.update({ where: { id }, data: { is_deleted: 1, updatedAt: new Date() } })
  revalidatePath('/custom-products')
}
