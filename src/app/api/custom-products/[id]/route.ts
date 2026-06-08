import { prisma } from '@/lib/db'
import { NextResponse } from 'next/server'

/**
 * Returns a custom product with parsed materials, labours, etc.
 * Used by the Dashboard form's "Import Customize Product" dropdown
 * to pre-populate every field with the imported quotation's data.
 */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const cp = await prisma.customProduct.findFirst({
    where: { id: parseInt(id), is_deleted: 0 },
  })
  if (!cp) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  // Parse comma-separated string columns into arrays
  const materialIds = cp.material_id?.split(',').map(s => s.trim()).filter(Boolean) || []
  const quantities = cp.material_quantity?.split(',').map(s => s.trim()) || []
  const prices = cp.material_price?.split(',').map(s => s.trim()) || []
  const defaultPrices = cp.material_default_price?.split(',').map(s => s.trim()) || []
  const labours = cp.labour?.split(',').map(s => s.trim()) || []
  const labelLabours = cp.labellabour?.split(',').map(s => s.trim()) || []

  // Hydrate materials with their full details (name, type, unit, size)
  const materialDetails = materialIds.length
    ? await prisma.material.findMany({ where: { id: { in: materialIds.map(Number).filter(Boolean) } } })
    : []

  const materialRows = materialIds.map((mid, i) => {
    const numId = Number(mid)
    const mat = materialDetails.find(m => m.id === numId)
    const qty = parseFloat(quantities[i] ?? '1') || 1
    const totalPrice = parseFloat(prices[i] ?? '0') || 0
    const unitPrice = qty > 0 ? totalPrice / qty : totalPrice
    return {
      materialId: String(numId),
      name: mat ? [mat.name, mat.type, mat.size, mat.unit].filter(Boolean).join(' - ') : `Material ${mid}`,
      price: String(unitPrice),
      defaultPrice: defaultPrices[i] ?? String(unitPrice),
      quantity: String(qty),
    }
  })

  const labourRows = labelLabours.map((label, i) => ({
    label,
    charges: labours[i] ?? '0',
  })).filter(l => l.label)

  return NextResponse.json({
    id: cp.id,
    customNo: cp.custom_no,
    productId: cp.product_id ? String(cp.product_id) : '',
    productName: cp.product_name,
    miscellaneous: Number(cp.miscellaneous) || 0,
    margin: Number(cp.margin) || 0,
    taxId: cp.tax_id ?? '',
    materialRows,
    labourRows,
  })
}
