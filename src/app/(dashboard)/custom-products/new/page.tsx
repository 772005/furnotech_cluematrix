export const dynamic = 'force-dynamic'
import { prisma } from '@/lib/db'
import Breadcrumb from '@/components/ui/Breadcrumb'
import CustomProductForm from '@/components/calculator/CustomProductForm'

export const metadata = { title: 'Add Custom Product' }

export default async function NewCustomProductPage() {
  const [products, taxes, materials, existingCustomProducts] = await Promise.all([
    prisma.product.findMany({ where: { is_deleted: 0, is_active: 1 }, orderBy: { name: 'asc' } }),
    prisma.tax.findMany({ where: { is_deleted: 0, is_active: 1 }, orderBy: { name: 'asc' } }),
    prisma.material.findMany({ where: { is_deleted: 0, is_active: 1 }, orderBy: { name: 'asc' } }),
    prisma.customProduct.findMany({ where: { is_deleted: 0 }, orderBy: { id: 'desc' }, take: 100, select: { id: true, custom_no: true, product_name: true } }),
  ])

  return (
    <div className="space-y-4">
      <Breadcrumb items={[{ label: 'Custom Products', href: '/custom-products' }, { label: 'New' }]} />
      <h1 className="text-xl font-bold text-gray-900 dark:text-white">Add Custom Product</h1>
      <CustomProductForm
        materials={materials.map(m => ({ id: m.id, name: m.name, type: m.type, unit: m.unit, price: m.price }))}
        taxes={taxes}
        products={products}
        existingCustomProducts={existingCustomProducts}
      />
    </div>
  )
}
