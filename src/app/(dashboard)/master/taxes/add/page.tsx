import Breadcrumb from '@/components/ui/Breadcrumb'
import TaxForm from '../TaxForm'

export const metadata = { title: 'Add Tax' }

export default function AddTaxPage() {
  return (
    <div>
      <Breadcrumb items={[{ label: 'Taxes', href: '/master/taxes' }, { label: 'Add Taxes' }]} />
      <TaxForm />
    </div>
  )
}
