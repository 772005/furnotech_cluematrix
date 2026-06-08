import Breadcrumb from '@/components/ui/Breadcrumb'
import DensityForm from '../DensityForm'

export const metadata = { title: 'Add Density' }

export default function AddDensityPage() {
  return (
    <div>
      <Breadcrumb items={[{ label: 'Density', href: '/master/density' }, { label: 'Add Density' }]} />
      <DensityForm />
    </div>
  )
}
