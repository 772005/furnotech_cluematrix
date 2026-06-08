export const dynamic = 'force-dynamic'
import { prisma } from '@/lib/db'
import Link from 'next/link'
import { Plus } from 'lucide-react'
import Breadcrumb from '@/components/ui/Breadcrumb'
import TaxesTable from './TaxesTable'

export const metadata = { title: 'Taxes Management' }

export default async function TaxesPage() {
  const taxes = await prisma.tax.findMany({ where: { is_deleted: 0 }, orderBy: { id: 'asc' } })
  const rows = taxes.map(t => ({
    id: t.id,
    name: t.name,
    percentage: Number(t.percentage),
    is_active: t.is_active,
    createdAt: t.createdAt ? t.createdAt.toISOString() : null,
  }))

  return (
    <div className="space-y-4">
      <Breadcrumb items={[{ label: 'Taxes' }]} />
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 dark:text-white">Taxes</h1>
        <Link href="/master/taxes/add" className="inline-flex items-center justify-center gap-2 bg-[#3874ff] hover:bg-[#2563eb] text-white font-bold px-4 py-2.5 rounded-lg transition text-sm shadow-sm w-full sm:w-auto">
          <Plus className="w-4 h-4" /> Add Taxes
        </Link>
      </div>
      <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-gray-100 dark:border-slate-700 p-4">
        <TaxesTable taxes={rows} />
      </div>
    </div>
  )
}
