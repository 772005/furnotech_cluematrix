export const dynamic = 'force-dynamic'
import { prisma } from '@/lib/db'
import Link from 'next/link'
import { Plus } from 'lucide-react'
import Breadcrumb from '@/components/ui/Breadcrumb'
import ProductsTable from './ProductsTable'

export const metadata = { title: 'Products Management' }

export default async function ProductsPage() {
  // Sort by createdAt desc (newest first) — id desc as tiebreaker for rows with the same timestamp
  const products = await prisma.product.findMany({
    where: { is_deleted: 0 },
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
  })

  // Build "ALL LABOUR CHARGES" lines as `label - charge` pairs (only non-empty ones).
  const rows = products.map(p => {
    const lines: string[] = []
    for (let i = 1; i <= 5; i++) {
      const label = (p as Record<string, unknown>)[`label${i}`] as string | null
      const charge = (p as Record<string, unknown>)[`charges${i}`]
      if (label && (charge !== null && charge !== undefined && String(charge) !== '')) {
        lines.push(`${label} - ${charge}`)
      }
    }
    return {
      id: p.id,
      name: p.name,
      labour_lines: lines,
      miscellaneous: Number(p.miscellaneous) || 0,
      margin: Number(p.margin) || 0,
      is_active: p.is_active,
      createdAt: p.createdAt ? p.createdAt.toISOString() : null,
    }
  })

  return (
    <div className="space-y-4">
      <Breadcrumb items={[{ label: 'Products' }]} />
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 dark:text-white">Products</h1>
        <Link href="/master/products/add" className="inline-flex items-center justify-center gap-2 bg-[#3874ff] hover:bg-[#2563eb] text-white font-bold px-4 py-2.5 rounded-lg transition text-sm shadow-sm w-full sm:w-auto">
          <Plus className="w-4 h-4" /> Add Product
        </Link>
      </div>
      <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-gray-100 dark:border-slate-700 p-4">
        <ProductsTable products={rows} />
      </div>
    </div>
  )
}
