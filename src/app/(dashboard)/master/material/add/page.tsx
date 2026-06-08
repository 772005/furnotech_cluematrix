export const dynamic = 'force-dynamic'
import { prisma } from '@/lib/db'
import Breadcrumb from '@/components/ui/Breadcrumb'
import MaterialForm from '../MaterialForm'

export const metadata = { title: 'Add Material' }

export default async function AddMaterialPage() {
  const densities = await prisma.density.findMany({ where: { is_deleted: 0 }, orderBy: { name: 'asc' } })
  return (
    <div>
      <Breadcrumb items={[{ label: 'Material', href: '/master/material' }, { label: 'Add Material' }]} />
      <MaterialForm densities={densities} />
    </div>
  )
}
