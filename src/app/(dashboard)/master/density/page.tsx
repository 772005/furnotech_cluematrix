export const dynamic = 'force-dynamic'
import { prisma } from '@/lib/db'
import Link from 'next/link'
import { Plus } from 'lucide-react'
import Breadcrumb from '@/components/ui/Breadcrumb'
import DensityTable from './DensityTable'

export const metadata = { title: 'Density Management' }

export default async function DensityPage() {
  const densities = await prisma.density.findMany({ where: { is_deleted: 0 }, orderBy: { id: 'asc' } })
  const rows = densities.map(d => ({
    id: d.id,
    name: d.name ?? '',
    price: Number(d.price) || 0,
    is_active: d.is_active,
    createdAt: d.createdAt ? d.createdAt.toISOString() : null,
  }))

  return (
    <div className="space-y-4">
      <Breadcrumb items={[{ label: 'Density' }]} />
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 dark:text-white">Density</h1>
        <Link href="/master/density/add" className="inline-flex items-center justify-center gap-2 bg-[#3874ff] hover:bg-[#2563eb] text-white font-bold px-4 py-2.5 rounded-lg transition text-sm shadow-sm w-full sm:w-auto">
          <Plus className="w-4 h-4" /> Add Density
        </Link>
      </div>
      <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-gray-100 dark:border-slate-700 p-4">
        <DensityTable densities={rows} />
      </div>
    </div>
  )
}
