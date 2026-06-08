export const dynamic = 'force-dynamic'
import { prisma } from '@/lib/db'
import Image from 'next/image'
import { calculateGrandTotal, numberToWords } from '@/lib/math'
import { formatCurrency, formatDate } from '@/lib/utils'
import AutoPrint from './AutoPrint'

interface Props { searchParams: Promise<{ ids?: string }> }

export const metadata = { title: 'Print Custom Products' }

export default async function PrintPage({ searchParams }: Props) {
  const sp = await searchParams
  const ids = (sp.ids || '').split(',').map(Number).filter(Boolean)
  if (ids.length === 0) return <p>No products selected for printing.</p>

  const customProducts = await prisma.customProduct.findMany({ where: { id: { in: ids }, is_deleted: 0 } })

  const allMaterialIds = [...new Set(customProducts.flatMap(cp => cp.material_id?.split(',').map(Number).filter(Boolean) || []))]
  const allMaterials = allMaterialIds.length
    ? await prisma.material.findMany({ where: { id: { in: allMaterialIds } }, include: { foamMaterial: { include: { density: true } } } })
    : []

  const allTaxIds = [...new Set(customProducts.flatMap(cp => cp.tax_id ? [parseInt(cp.tax_id.split(',')[0])] : []))]
  const allTaxes = allTaxIds.length ? await prisma.tax.findMany({ where: { id: { in: allTaxIds } } }) : []

  return (
    <div className="p-4 bg-white text-black">
      <AutoPrint />
      {customProducts.map((cp, idx) => {
        const materialIds = cp.material_id?.split(',').map(Number).filter(Boolean) || []
        const quantities = cp.material_quantity?.split(',').map(Number) || []
        const prices = cp.material_price?.split(',').map(Number) || []
        const labours = cp.labour?.split(',').map(Number) || []
        const labelLabours = cp.labellabour?.split(',') || []
        const taxId = cp.tax_id ? parseInt(cp.tax_id.split(',')[0]) : null
        const tax = allTaxes.find(t => t.id === taxId) || null

        const materialRows = materialIds.map((mid, i) => {
          const mat = allMaterials.find(m => m.id === mid)
          const unitPrice = (prices[i] || 0) / (quantities[i] || 1)
          return { materialId: mid, materialName: mat ? [mat.name, mat.type].filter(Boolean).join(' - ') : `Material ${mid}`, price: unitPrice, defaultPrice: unitPrice, quantity: quantities[i] || 1 }
        })
        const labourRows = labelLabours.map((label, i) => ({ label, charges: labours[i] || 0 })).filter(l => l.label)
        const taxInfo = tax ? { taxId: tax.id, name: tax.name, percentage: Number(tax.percentage) } : null
        const result = calculateGrandTotal(materialRows, labourRows, Number(cp.miscellaneous) || 0, Number(cp.margin) || 0, taxInfo)

        return (
          <div key={cp.id} className={idx < customProducts.length - 1 ? 'mb-8 pb-8 border-b-2 border-gray-300 page-break-after' : ''}>
            <div className="flex items-center justify-between mb-3">
              <Image src="/images/JWpanfn8KNnh.png" alt="FurnoTech" width={160} height={48} className="object-contain" />
              <h1 className="text-xl font-bold">{cp.product_name}</h1>
              <div className="text-right text-sm">
                <p><strong>Custom No:</strong> {cp.custom_no}</p>
                <p><strong>Date:</strong> {formatDate(cp.createdAt)}</p>
              </div>
            </div>
            <table className="w-full text-sm border border-gray-300">
              <thead className="bg-gray-100">
                <tr>
                  <th className="px-3 py-2 text-left">#</th>
                  <th className="px-3 py-2 text-left">Material</th>
                  <th className="px-3 py-2 text-right">Price</th>
                  <th className="px-3 py-2 text-right">Qty</th>
                  <th className="px-3 py-2 text-right">Total</th>
                </tr>
              </thead>
              <tbody>
                {materialRows.map((m, i) => (
                  <tr key={i} className="border-t border-gray-200">
                    <td className="px-3 py-1.5">{i + 2}</td>
                    <td className="px-3 py-1.5">{m.materialName}</td>
                    <td className="px-3 py-1.5 text-right">{formatCurrency(m.price)}</td>
                    <td className="px-3 py-1.5 text-right">{m.quantity}</td>
                    <td className="px-3 py-1.5 text-right">{formatCurrency(m.price * m.quantity)}</td>
                  </tr>
                ))}
                <tr className="border-t-2 border-gray-300 font-semibold bg-gray-50">
                  <td colSpan={4} className="px-3 py-1.5">Grand Total</td>
                  <td className="px-3 py-1.5 text-right">{formatCurrency(result.grandTotal)}</td>
                </tr>
              </tbody>
            </table>
          </div>
        )
      })}
    </div>
  )
}
