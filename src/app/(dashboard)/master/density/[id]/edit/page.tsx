export const dynamic = 'force-dynamic'
import { prisma } from '@/lib/db'
import { notFound } from 'next/navigation'
import Breadcrumb from '@/components/ui/Breadcrumb'
import DensityForm from '../../DensityForm'

export const metadata = { title: 'Edit Density' }

export default async function EditDensityPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const density = await prisma.density.findFirst({ where: { id: parseInt(id), is_deleted: 0 } })
  if (!density) notFound()

  return (
    <div>
      <Breadcrumb items={[{ label: 'Density', href: '/master/density' }, { label: 'Edit Density' }]} />
      <DensityForm initialData={{ id: density.id, name: density.name, price: Number(density.price) }} />
    </div>
  )
}
