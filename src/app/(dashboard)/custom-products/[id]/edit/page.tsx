export const dynamic = 'force-dynamic'
import { prisma } from '@/lib/db'
import { notFound } from 'next/navigation'
import Breadcrumb from '@/components/ui/Breadcrumb'
import CustomProductForm from '@/components/calculator/CustomProductForm'

export const metadata = { title: 'Edit Custom Product' }

export default async function EditCustomProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const cp = await prisma.customProduct.findFirst({ where: { id: parseInt(id), is_deleted: 0 } })
  if (!cp) notFound()

  const [products, taxes, materials, existingCustomProducts] = await Promise.all([
    prisma.product.findMany({ where: { is_deleted: 0, is_active: 1 }, orderBy: { name: 'asc' } }),
    prisma.tax.findMany({ where: { is_deleted: 0, is_active: 1 }, orderBy: { name: 'asc' } }),
    prisma.material.findMany({ where: { is_deleted: 0, is_active: 1 }, orderBy: { name: 'asc' } }),
    prisma.customProduct.findMany({ where: { is_deleted: 0, id: { not: parseInt(id) } }, orderBy: { id: 'desc' }, take: 100, select: { id: true, custom_no: true, product_name: true } }),
  ])

  const materialIds = cp.material_id?.split(',').map(Number).filter(Boolean) || []
  const quantities = cp.material_quantity?.split(',') || []
  const prices = cp.material_price?.split(',').map(Number) || []
  const defaultPrices = cp.material_default_price?.split(',') || []
  const labours = cp.labour?.split(',') || []
  const labelLabours = cp.labellabour?.split(',') || []

  const materialDetails = materialIds.length
    ? await prisma.material.findMany({ where: { id: { in: materialIds } } })
    : []

  const materialRows = materialIds.map((mid, i) => {
    const mat = materialDetails.find(m => m.id === mid)
    const qty = parseFloat(quantities[i] || '1') || 1
    const totalPrice = prices[i] || 0
    const unitPrice = totalPrice / qty
    return {
      materialId: String(mid),
      price: String(unitPrice),
      defaultPrice: defaultPrices[i] || String(unitPrice),
      quantity: quantities[i] || '1',
      name: mat ? [mat.name, mat.type, mat.unit].filter(Boolean).join(' - ') : '',
    }
  })

  const labourRows = labelLabours.map((label, i) => ({ label, charges: labours[i] || '0' }))

  return (
    <div className="space-y-4">
      <Breadcrumb items={[{ label: 'Custom Products', href: '/custom-products' }, { label: 'Edit' }]} />
      <h1 className="text-xl font-bold text-gray-900 dark:text-white">Edit Custom Product</h1>
      <CustomProductForm
        materials={materials.map(m => ({ id: m.id, name: m.name, type: m.type, unit: m.unit, price: m.price }))}
        taxes={taxes}
        products={products}
        existingCustomProducts={existingCustomProducts}
        initialData={{
          id: cp.id,
          productId: cp.product_id ? String(cp.product_id) : '',
          productName: cp.product_name || '',
          isCustomName: !cp.product_id,
          materialRows: materialRows.length ? materialRows : [{ materialId: '', price: '0', defaultPrice: '0', quantity: '1', name: '' }],
          labourRows: labourRows.length ? labourRows : [{ label: '', charges: '0' }],
          miscellaneous: Number(cp.miscellaneous) || 0,
          margin: Number(cp.margin) || 0,
          taxId: cp.tax_id?.split(',')[0] || '',
        }}
      />
    </div>
  )
}
