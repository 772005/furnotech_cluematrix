export const dynamic = 'force-dynamic'
import { prisma } from '@/lib/db'
import Image from 'next/image'
import CustomProductForm from '@/components/calculator/CustomProductForm'

export const metadata = { title: 'Dashboard' }

async function getData() {
  const [customProductCount, productCount, products, taxes, materials, allCustomProducts] = await Promise.all([
    prisma.customProduct.count({ where: { is_deleted: 0, is_active: 1 } }),
    prisma.product.count({ where: { is_deleted: 0, is_active: 1 } }),
    prisma.product.findMany({ where: { is_deleted: 0, is_active: 1 }, orderBy: { name: 'asc' } }),
    prisma.tax.findMany({ where: { is_deleted: 0, is_active: 1 }, orderBy: { name: 'asc' } }),
    prisma.material.findMany({ where: { is_deleted: 0, is_active: 1 }, orderBy: { name: 'asc' } }),
    // Pull ALL custom products for the import dropdown — matches PHP behavior
    prisma.customProduct.findMany({
      where: { is_deleted: 0, is_active: 1 },
      orderBy: { id: 'desc' },
      select: { id: true, custom_no: true, product_id: true, product_name: true },
    }),
  ])

  // Resolve product_name: if product_id links a template, prefer that template's name.
  // NOTE: product_id is `text` in MySQL (CodeIgniter habit), so we must parseInt before
  // looking it up in productMap (whose keys are real Int product IDs).
  const productMap = new Map(products.map(p => [p.id, p.name]))
  const existingCustomProducts = allCustomProducts.map(cp => {
    const pid = cp.product_id ? parseInt(cp.product_id, 10) : NaN
    const linkedName = !isNaN(pid) ? productMap.get(pid) : undefined
    return {
      id: cp.id,
      custom_no: cp.custom_no,
      product_name: linkedName ?? cp.product_name ?? '',
    }
  })

  return { customProductCount, productCount, products, taxes, materials, existingCustomProducts }
}

export default async function DashboardPage() {
  const { customProductCount, productCount, products, taxes, materials, existingCustomProducts } = await getData()

  return (
    <div className="space-y-6">
      {/* Header — matches PHP "FurnoTech Dashboard" + tagline */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-1">FurnoTech Dashboard</h1>
        <p className="text-gray-600 dark:text-gray-400 font-medium">The Furniture that defines you.</p>
      </div>

      {/* Inline KPI summary (PHP-style: icon + count side by side, not big cards) */}
      <div className="flex flex-wrap items-center gap-x-10 gap-y-4">
        <div className="flex items-center gap-3">
          <Image
            src="/images/UcSxn5QW2tJf.png"
            alt="Custom Products"
            width={46}
            height={46}
            className="object-contain"
          />
          <div>
            <h2 className="text-xl font-bold text-gray-900 dark:text-white leading-tight">
              {customProductCount} Custom Products
            </h2>
            <p className="text-sm text-gray-600 dark:text-gray-400">Awating processing</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Image
            src="/images/zY7w13GXvRIU.png"
            alt="Products"
            width={46}
            height={46}
            className="object-contain"
          />
          <div>
            <h2 className="text-xl font-bold text-gray-900 dark:text-white leading-tight">
              {productCount} Products
            </h2>
            <p className="text-sm text-gray-600 dark:text-gray-400">You Created</p>
          </div>
        </div>
      </div>

      <hr className="border-gray-200 dark:border-slate-700" />

      {/* Add Customize Product — section title from PHP */}
      <div>
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-1">Add a Customize Product</h2>
        <p className="text-gray-600 dark:text-gray-400 font-medium">Add products to create customization.</p>
      </div>

      {/* Full custom product creation form, embedded directly on dashboard */}
      <CustomProductForm
        materials={materials.map(m => ({ id: m.id, name: m.name, type: m.type, unit: m.unit, price: m.price }))}
        taxes={taxes}
        products={products}
        existingCustomProducts={existingCustomProducts}
      />
    </div>
  )
}
