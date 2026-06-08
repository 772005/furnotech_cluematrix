export const dynamic = 'force-dynamic'
import { prisma } from '@/lib/db'
import { notFound } from 'next/navigation'
import Breadcrumb from '@/components/ui/Breadcrumb'
import TaxForm from '../../TaxForm'

export const metadata = { title: 'Edit Tax' }

export default async function EditTaxPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const tax = await prisma.tax.findFirst({ where: { id: parseInt(id), is_deleted: 0 } })
  if (!tax) notFound()

  return (
    <div>
      <Breadcrumb items={[{ label: 'Taxes', href: '/master/taxes' }, { label: 'Edit Taxes' }]} />
      <TaxForm initialData={{ id: tax.id, name: tax.name, percentage: Number(tax.percentage) }} />
    </div>
  )
}
