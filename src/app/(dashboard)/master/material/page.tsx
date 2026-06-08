export const dynamic = 'force-dynamic'
import { prisma } from '@/lib/db'
import Link from 'next/link'
import { Plus } from 'lucide-react'
import Breadcrumb from '@/components/ui/Breadcrumb'
import MaterialTable from './MaterialTable'

export const metadata = { title: 'Material Management' }

export default async function MaterialPage() {
  const materials = await prisma.material.findMany({
    where: { is_deleted: 0 },
    include: { foamMaterial: { include: { density: true } } },
    orderBy: { id: 'desc' },
  })

  // Flatten so the client component doesn't need to traverse Prisma relations
  const rows = materials.map(m => ({
    id: m.id,
    name: m.name,
    type: m.type,
    unit: m.unit,
    size: m.size,
    price: Number(m.price) || 0,
    is_foam: m.is_foam ?? 0,
    is_active: m.is_active,
    densityName: m.foamMaterial?.density?.name ?? null,
    createdAt: m.createdAt ? m.createdAt.toISOString() : null,
  }))

  return (
    <div className="space-y-4">
      <Breadcrumb items={[{ label: 'Material' }]} />

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 dark:text-white">Materials</h1>
        <Link
          href="/master/material/add"
          className="inline-flex items-center justify-center gap-2 bg-[#3874ff] hover:bg-[#2563eb] text-white font-bold px-4 py-2.5 rounded-lg transition text-sm shadow-sm w-full sm:w-auto"
        >
          <Plus className="w-4 h-4" /> Add Material
        </Link>
      </div>

      <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-gray-100 dark:border-slate-700 p-4">
        <MaterialTable materials={rows} />
      </div>
    </div>
  )
}
