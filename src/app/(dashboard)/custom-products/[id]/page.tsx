export const dynamic = 'force-dynamic'
import { prisma } from '@/lib/db'
import { notFound } from 'next/navigation'
import Image from 'next/image'
import Link from 'next/link'
import Breadcrumb from '@/components/ui/Breadcrumb'
import { calculateGrandTotal, numberToWords } from '@/lib/math'
import { formatCurrency, formatDDMMYYYY } from '@/lib/utils'
import PrintButton from './PrintButton'

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return { title: `Custom Product #${id}` }
}

export default async function ViewCustomProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const cp = await prisma.customProduct.findFirst({ where: { id: parseInt(id), is_deleted: 0 } })
  if (!cp) notFound()

  // Resolve product name: PHP does the same — if product_id links a template, prefer template's name.
  const productIdInt = cp.product_id ? parseInt(cp.product_id, 10) : NaN
  const linkedProduct = !isNaN(productIdInt)
    ? await prisma.product.findFirst({ where: { id: productIdInt }, select: { name: true } })
    : null
  const resolvedProductName = linkedProduct?.name || cp.product_name || ''

  const materialIds = cp.material_id?.split(',').map(Number).filter(Boolean) || []
  const quantities = cp.material_quantity?.split(',').map(Number) || []
  const defaultPrices = cp.material_default_price?.split(',').map(Number) || []
  const labours = cp.labour?.split(',').map(Number) || []
  const labelLabours = cp.labellabour?.split(',') || []

  const materialDetails = materialIds.length
    ? await prisma.material.findMany({
        where: { id: { in: materialIds } },
        include: { foamMaterial: { include: { density: true } } },
      })
    : []

  const taxId = cp.tax_id ? parseInt(cp.tax_id.split(',')[0]) : null
  const tax = taxId ? await prisma.tax.findFirst({ where: { id: taxId } }) : null

  // ⚡ Match PHP's default View behavior: use CURRENT master price × stored quantity.
  // (See viewCustomProducts.php line 91-93 — PHP only uses the stored historical price
  //  when $_SESSION['firstPrice']==='firstPrice', i.e. inside the print flow.)
  // ⚠️ Use Number.isFinite() instead of `|| fallback` — a stored quantity of 0 is valid
  // (the user genuinely meant "exclude this material from the total") and `0 || 1` would
  // wrongly become 1, inflating the grand total.
  const materialRows = materialIds.map((mid, i) => {
    const mat = materialDetails.find(m => m.id === mid)
    const masterPrice = mat ? Number(mat.price) : 0
    const qty = Number.isFinite(quantities[i]) ? quantities[i] : 0
    const defaultP = Number.isFinite(defaultPrices[i]) ? defaultPrices[i] : masterPrice
    return {
      materialId: mid,
      materialName: mat ? [mat.name, mat.type, mat.size, mat.unit].filter(Boolean).join(' - ') : `Material ${mid}`,
      density: mat?.foamMaterial?.density?.name || 'None',
      price: masterPrice,                                 // ← current master price, like PHP
      defaultPrice: defaultP,
      quantity: qty,
    }
  })

  const labourRows = labelLabours
    .map((label, i) => ({ label, charges: Number.isFinite(labours[i]) ? labours[i] : 0 }))
    .filter(l => l.label)

  const taxInfo = tax ? { taxId: tax.id, name: tax.name, percentage: Number(tax.percentage) } : null
  const result = calculateGrandTotal(
    materialRows.map(m => ({ materialId: m.materialId, materialName: m.materialName, price: m.price, defaultPrice: m.defaultPrice, quantity: m.quantity })),
    labourRows,
    Number(cp.miscellaneous) || 0,
    Number(cp.margin) || 0,
    taxInfo
  )

  return (
    <div id="invoice-root">
      <div className="no-print">
        <Breadcrumb items={[{ label: 'Custom Products', href: '/custom-products' }, { label: 'View Custom Products' }]} />
      </div>

      <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-gray-100 dark:border-slate-700 p-6">
        {/* Header */}
        <div className="flex items-start justify-between mb-4">
          <Image src="/images/JWpanfn8KNnh.png" alt="FurnoTech" width={200} height={60} className="object-contain" />
          <div className="text-center flex-1 px-4">
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">{resolvedProductName}</h1>
          </div>
          <div className="flex flex-col gap-2 items-end no-print">
            <PrintButton />
            <Link href={`/custom-products/${cp.id}/edit`} className="text-sm text-blue-600 hover:underline">Edit</Link>
          </div>
        </div>

        {/* Info bar */}
        <div className="bg-gray-50 dark:bg-slate-700 rounded-xl px-4 py-3 mb-4 flex flex-wrap gap-4 text-sm">
          <span><strong>Custom No:</strong> {cp.custom_no}</span>
          <span><strong>Date:</strong> {formatDDMMYYYY(cp.createdAt)}</span>
        </div>

        {/* Invoice Table */}
        <table className="w-full text-sm border border-gray-200 dark:border-slate-600 rounded-xl overflow-hidden">
          <thead className="bg-gray-100 dark:bg-slate-700">
            <tr>
              <th className="px-4 py-3 text-left font-semibold">#</th>
              <th className="px-4 py-3 text-left font-semibold">Material</th>
              <th className="px-4 py-3 text-left font-semibold">Density</th>
              <th className="px-4 py-3 text-right font-semibold hide-in-material-print">Price</th>
              <th className="px-4 py-3 text-right font-semibold">Quantity</th>
              <th className="px-4 py-3 text-right font-semibold hide-in-material-print">Total</th>
            </tr>
          </thead>
          <tbody>
            {materialRows.map((m, i) => (
              <tr key={i} className="border-t border-gray-100 dark:border-slate-600 hover:bg-gray-50 dark:hover:bg-slate-700/30">
                <td className="px-4 py-2.5">{i + 2}</td>
                <td className="px-4 py-2.5">{m.materialName}</td>
                <td className="px-4 py-2.5 text-gray-500">{m.density}</td>
                <td className="px-4 py-2.5 text-right hide-in-material-print">{formatCurrency(m.price)}</td>
                <td className="px-4 py-2.5 text-right">{m.quantity}</td>
                <td className="px-4 py-2.5 text-right hide-in-material-print">{formatCurrency(m.price * m.quantity)}</td>
              </tr>
            ))}

            {/* Material Total */}
            <tr className="bg-gray-50 dark:bg-slate-700 font-semibold border-t-2 border-gray-200 dark:border-slate-500 hide-in-material-print">
              <td colSpan={5} className="px-4 py-2.5">Material Total</td>
              <td className="px-4 py-2.5 text-right">{formatCurrency(result.materialTotal)}</td>
            </tr>

            {labourRows.map((l, i) => (
              <tr key={i} className="border-t border-gray-100 dark:border-slate-600 hide-in-material-print">
                <td colSpan={5} className="px-4 py-2.5 text-gray-600 dark:text-gray-400">{l.label}</td>
                <td className="px-4 py-2.5 text-right">{formatCurrency(l.charges)}</td>
              </tr>
            ))}

            <tr className="border-t border-gray-100 dark:border-slate-600 hide-in-material-print">
              <td colSpan={5} className="px-4 py-2.5 text-gray-600 dark:text-gray-400">Miscellaneous ({Number(cp.miscellaneous) || 0}%)</td>
              <td className="px-4 py-2.5 text-right">{formatCurrency(result.miscellaneousCost)}</td>
            </tr>
            <tr className="border-t border-gray-100 dark:border-slate-600 hide-in-material-print">
              <td colSpan={5} className="px-4 py-2.5 text-gray-600 dark:text-gray-400">Margin ({Number(cp.margin) || 0}%)</td>
              <td className="px-4 py-2.5 text-right">{formatCurrency(result.marginCost)}</td>
            </tr>
            <tr className="border-t border-gray-200 dark:border-slate-500 font-semibold bg-gray-50 dark:bg-slate-700 hide-in-material-print">
              <td colSpan={5} className="px-4 py-2.5">Subtotal</td>
              <td className="px-4 py-2.5 text-right">{formatCurrency(result.subtotal)}</td>
            </tr>
            {tax && (
              <tr className="border-t border-gray-100 dark:border-slate-600 hide-in-material-print">
                <td colSpan={5} className="px-4 py-2.5 text-gray-600 dark:text-gray-400">{tax.name} ({Number(tax.percentage)}%)</td>
                <td className="px-4 py-2.5 text-right">{formatCurrency(result.taxAmount)}</td>
              </tr>
            )}
            <tr className="bg-gray-100 dark:bg-slate-700 font-bold text-base border-t-2 border-gray-300 dark:border-slate-500 hide-in-material-print">
              <td className="px-4 py-3 whitespace-nowrap">Grand Total</td>
              <td colSpan={4} className="px-4 py-3 text-gray-700 dark:text-gray-300 italic font-medium text-sm">
                {numberToWords(result.grandTotal)}
              </td>
              <td className="px-4 py-3 text-right text-lg">{formatCurrency(result.grandTotal)}</td>
            </tr>
          </tbody>
        </table>

        {/* Image */}
        {cp.image && (
          <div className="mt-4">
            <Image src={`/${cp.image}`} alt="Product" width={200} height={200} className="rounded-xl object-cover" />
          </div>
        )}
      </div>
    </div>
  )
}
