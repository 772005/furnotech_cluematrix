export const dynamic = 'force-dynamic'
import { prisma } from '@/lib/db'
import { notFound } from 'next/navigation'
import Breadcrumb from '@/components/ui/Breadcrumb'
import MaterialForm from '../../MaterialForm'

export const metadata = { title: 'Edit Material' }

export default async function EditMaterialPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const material = await prisma.material.findFirst({
    where: { id: parseInt(id), is_deleted: 0 },
    include: { foamMaterial: true },
  })
  if (!material) notFound()

  const densities = await prisma.density.findMany({ where: { is_deleted: 0 }, orderBy: { name: 'asc' } })

  const initialData = {
    id: material.id,
    name: material.name,
    price: Number(material.price),
    type: material.type || '',
    unit: material.unit || '',
    size: material.size || '',
    isFoam: material.is_foam,
    foam: material.foamMaterial
      ? {
          isDensity: material.foamMaterial.is_density,
          sheetPrice: Number(material.foamMaterial.sheet_price),
          sheetSize1: Number(material.foamMaterial.sheet_size1),
          sheetSize2: Number(material.foamMaterial.sheet_size2),
          size1: Number(material.foamMaterial.size1),
          size2: Number(material.foamMaterial.size2),
          size3: Number(material.foamMaterial.size3),
        }
      : undefined,
  }

  return (
    <div>
      <Breadcrumb items={[{ label: 'Material', href: '/master/material' }, { label: 'Edit Material' }]} />
      <MaterialForm densities={densities} initialData={initialData} />
    </div>
  )
}
