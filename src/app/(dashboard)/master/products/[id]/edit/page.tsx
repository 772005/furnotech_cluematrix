export const dynamic = 'force-dynamic'
import { prisma } from '@/lib/db'
import { notFound } from 'next/navigation'
import Breadcrumb from '@/components/ui/Breadcrumb'
import ProductForm from '../../ProductForm'

export const metadata = { title: 'Edit Product' }

export default async function EditProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const product = await prisma.product.findFirst({ where: { id: parseInt(id), is_deleted: 0 } })
  if (!product) notFound()

  const labours = []
  for (let i = 1; i <= 5; i++) {
    const label = product[`label${i}` as keyof typeof product] as string | null
    const charges = product[`charges${i}` as keyof typeof product]
    if (label && charges !== null) {
      labours.push({ label, charges: String(Number(charges)) })
    }
  }

  return (
    <div>
      <Breadcrumb items={[{ label: 'Products', href: '/master/products' }, { label: 'Edit Product' }]} />
      <ProductForm initialData={{
        id: product.id,
        name: product.name,
        miscellaneous: Number(product.miscellaneous) || 0,
        margin: Number(product.margin) || 0,
        labours: labours.length ? labours : [{ label: '', charges: '' }],
      }} />
    </div>
  )
}
