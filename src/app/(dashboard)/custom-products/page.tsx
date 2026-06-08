export const dynamic = 'force-dynamic'
import { prisma } from '@/lib/db'
import Breadcrumb from '@/components/ui/Breadcrumb'
import CustomProductList from './CustomProductList'
import { calculateGrandTotal, type MaterialRow, type LabourRow, type TaxInfo } from '@/lib/math'
import type { Prisma } from '@prisma/client'

export const metadata = { title: 'Custom Products' }

interface PageProps {
  searchParams: Promise<{ page?: string; size?: string; q?: string }>
}

export default async function CustomProductsPage({ searchParams }: PageProps) {
  const sp = await searchParams
  const page = Math.max(1, parseInt(sp.page ?? '1', 10) || 1)
  const pageSize = Math.max(5, Math.min(100, parseInt(sp.size ?? '10', 10) || 10))
  const q = (sp.q ?? '').trim()
  const skip = (page - 1) * pageSize

  // ── Build WHERE: search by custom_no OR product_name OR linked product template name ──
  const where: Prisma.CustomProductWhereInput = { is_deleted: 0 }
  if (q) {
    // Find product templates whose name matches the query so we can also filter by product_id
    const matchedProducts = await prisma.product.findMany({
      where: { name: { contains: q } },
      select: { id: true },
    })
    const matchedProductIdStrings = matchedProducts.map(p => String(p.id))
    where.OR = [
      { custom_no: { contains: q } },
      { product_name: { contains: q } },
      ...(matchedProductIdStrings.length ? [{ product_id: { in: matchedProductIdStrings } }] : []),
    ]
  }

  // ── Lazy-load only the current page ──
  const [pagedRows, totalCount, allProducts, allTaxes, lightAll] = await Promise.all([
    prisma.customProduct.findMany({
      where,
      orderBy: { id: 'desc' },
      skip,
      take: pageSize,
    }),
    prisma.customProduct.count({ where }),
    prisma.product.findMany({ where: { is_deleted: 0 }, select: { id: true, name: true }, orderBy: { name: 'asc' } }),
    prisma.tax.findMany({ select: { id: true, name: true, percentage: true } }),
    // Light-weight list for the typeahead dropdown — id + custom_no + product info only
    prisma.customProduct.findMany({
      where: { is_deleted: 0 },
      orderBy: { id: 'desc' },
      select: { id: true, custom_no: true, product_id: true, product_name: true },
    }),
  ])

  // ── Fetch only the materials referenced by the visible 10 rows (instead of all 1249) ──
  const referencedMaterialIds = new Set<number>()
  pagedRows.forEach(cp => {
    cp.material_id?.split(',').forEach(s => {
      const id = parseInt(s.trim(), 10)
      if (!isNaN(id) && id > 0) referencedMaterialIds.add(id)
    })
  })
  const materialsForPage = referencedMaterialIds.size
    ? await prisma.material.findMany({
        where: { id: { in: Array.from(referencedMaterialIds) } },
        select: { id: true, price: true },
      })
    : []

  const productMap = new Map(allProducts.map(p => [p.id, p.name]))
  const materialPriceMap = new Map(materialsForPage.map(m => [m.id, Number(m.price) || 0]))
  const taxMap = new Map(allTaxes.map(t => [t.id, t]))

  // Recompute Grand Total for the visible 10 rows (matches View page)
  const enrichedRows = pagedRows.map(cp => {
    const pid = cp.product_id ? parseInt(cp.product_id, 10) : NaN
    const linkedName = !isNaN(pid) ? productMap.get(pid) : undefined

    const materialIds = cp.material_id?.split(',').map(s => parseInt(s, 10)).filter(n => !isNaN(n) && n > 0) ?? []
    const quantities = cp.material_quantity?.split(',').map(Number) ?? []
    const labours = cp.labour?.split(',').map(Number) ?? []
    const labelLabours = cp.labellabour?.split(',') ?? []

    const matRows: MaterialRow[] = materialIds.map((mid, i) => ({
      materialId: mid,
      materialName: '',
      price: materialPriceMap.get(mid) ?? 0,
      defaultPrice: materialPriceMap.get(mid) ?? 0,
      quantity: Number.isFinite(quantities[i]) ? quantities[i] : 0,
    }))
    const labRows: LabourRow[] = labelLabours
      .map((label, i) => ({ label, charges: Number.isFinite(labours[i]) ? labours[i] : 0 }))
      .filter(l => l.label)

    const taxId = cp.tax_id ? parseInt(cp.tax_id.split(',')[0], 10) : NaN
    const taxRecord = !isNaN(taxId) ? taxMap.get(taxId) : null
    const taxInfo: TaxInfo | null = taxRecord
      ? { taxId: taxRecord.id, name: taxRecord.name, percentage: Number(taxRecord.percentage) }
      : null

    const result = calculateGrandTotal(
      matRows, labRows,
      Number(cp.miscellaneous) || 0,
      Number(cp.margin) || 0,
      taxInfo
    )

    return {
      id: cp.id,
      custom_no: cp.custom_no,
      product_name: linkedName ?? cp.product_name ?? '',
      total: result.grandTotal,
      is_active: cp.is_active,
      createdAt: cp.createdAt ? cp.createdAt.toISOString() : null,
    }
  })

  // Light list for typeahead (resolve names client-side from the same productMap)
  const typeaheadList = lightAll.map(cp => {
    const pid = cp.product_id ? parseInt(cp.product_id, 10) : NaN
    const linkedName = !isNaN(pid) ? productMap.get(pid) : undefined
    return {
      id: cp.id,
      custom_no: cp.custom_no,
      product_name: linkedName ?? cp.product_name ?? '',
    }
  })

  return (
    <div>
      <Breadcrumb items={[{ label: 'Custom Products' }]} />
      <CustomProductList
        rows={enrichedRows}
        typeaheadList={typeaheadList}
        allProducts={allProducts}
        currentPage={page}
        pageSize={pageSize}
        totalCount={totalCount}
        searchQuery={q}
      />
    </div>
  )
}
