import Breadcrumb from '@/components/ui/Breadcrumb'
import ProductForm from '../ProductForm'

export const metadata = { title: 'Add Product' }

export default function AddProductPage() {
  return (
    <div>
      <Breadcrumb items={[{ label: 'Products', href: '/master/products' }, { label: 'Add Product' }]} />
      <ProductForm />
    </div>
  )
}
