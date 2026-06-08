'use client'

import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { Plus, Minus, Save } from 'lucide-react'
import SearchableSelect from '@/components/ui/SearchableSelect'
import { calculateGrandTotal, numberToWords, type MaterialRow, type LabourRow, type TaxInfo } from '@/lib/math'
import { saveCustomProduct, updateCustomProduct } from '@/app/actions/customProduct'
import { formatCurrency } from '@/lib/utils'

interface Material { id: number; name: string; type: string | null; unit: string | null; price: unknown }
interface Tax { id: number; name: string; percentage: unknown }
interface Product { id: number; name: string }
interface ExistingCustomProduct { id: number; custom_no: string | null; product_name: string | null }

interface MaterialFormRow { materialId: string; price: string; defaultPrice: string; quantity: string; name: string }
interface LabourFormRow { label: string; charges: string }

interface InitialData {
  id?: number
  productId?: string
  productName?: string
  isCustomName?: boolean
  materialRows?: MaterialFormRow[]
  labourRows?: LabourFormRow[]
  miscellaneous?: number
  margin?: number
  taxId?: string
}

interface Props {
  materials: Material[]
  taxes: Tax[]
  products: Product[]
  existingCustomProducts: ExistingCustomProduct[]
  initialData?: InitialData
}

export default function CustomProductForm({ materials, taxes, products, existingCustomProducts, initialData }: Props) {
  const router = useRouter()
  const [isCustomName, setIsCustomName] = useState(initialData?.isCustomName || false)
  const [productId, setProductId] = useState<string>(initialData?.productId || '')
  const [customName, setCustomName] = useState(initialData?.productName || '')
  const [miscellaneous, setMiscellaneous] = useState<number>(initialData?.miscellaneous ?? 0)
  const [margin, setMargin] = useState<number>(initialData?.margin ?? 0)
  const [taxId, setTaxId] = useState<string>(initialData?.taxId || '')
  const [selectedImport, setSelectedImport] = useState<string>('')
  const [isPending, setIsPending] = useState(false)

  const [materialRows, setMaterialRows] = useState<MaterialFormRow[]>(
    initialData?.materialRows || [{ materialId: '', price: '0', defaultPrice: '0', quantity: '1', name: '' }]
  )
  const [labourRows, setLabourRows] = useState<LabourFormRow[]>(
    initialData?.labourRows || []
  )

  // ── Load product template (labels + charges + miscellaneous + margin) ──
  const loadProductTemplate = useCallback(async (pid: string) => {
    if (!pid) return
    try {
      const res = await fetch(`/api/products/${pid}`)
      const data = await res.json()
      const newLabours: LabourFormRow[] = []
      for (let i = 1; i <= 5; i++) {
        const label = data[`label${i}`]
        const charges = data[`charges${i}`]
        if (label) newLabours.push({ label, charges: String(Number(charges) || 0) })
      }
      setLabourRows(newLabours)
      setMiscellaneous(Number(data.miscellaneous) || 0)
      setMargin(Number(data.margin) || 0)
    } catch {}
  }, [])

  useEffect(() => {
    if (productId && !isCustomName && labourRows.length === 0) {
      loadProductTemplate(productId)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [productId, isCustomName])

  // ── Import an existing custom product → populate everything ──
  const importCustomProduct = useCallback(async (importId: string) => {
    if (!importId) return
    try {
      const res = await fetch(`/api/custom-products/${importId}`)
      if (!res.ok) return
      const data = await res.json()

      setProductId(data.productId || '')
      setCustomName(data.productName || '')
      setIsCustomName(!data.productId && !!data.productName)
      setMiscellaneous(data.miscellaneous || 0)
      setMargin(data.margin || 0)
      setTaxId(data.taxId || '')
      setLabourRows(data.labourRows || [])
      setMaterialRows(
        data.materialRows?.length
          ? data.materialRows
          : [{ materialId: '', price: '0', defaultPrice: '0', quantity: '1', name: '' }]
      )
    } catch {}
  }, [])

  useEffect(() => {
    if (selectedImport) importCustomProduct(selectedImport)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedImport])

  // ── Material price loader ──
  const loadMaterialPrice = async (materialId: string, rowIdx: number) => {
    if (!materialId) return
    try {
      const res = await fetch(`/api/materials/${materialId}`)
      const data = await res.json()
      const displayName = [data.name, data.type, data.size, data.unit].filter(Boolean).join(' - ')
      setMaterialRows(prev => prev.map((r, i) =>
        i === rowIdx ? { ...r, materialId, price: String(Number(data.price)), defaultPrice: String(Number(data.price)), name: displayName } : r
      ))
    } catch {}
  }

  // ── Compute totals for live invoice ──
  const calcMaterials: MaterialRow[] = materialRows.map(r => ({
    materialId: parseInt(r.materialId) || 0,
    materialName: r.name,
    price: parseFloat(r.price) || 0,
    defaultPrice: parseFloat(r.defaultPrice) || 0,
    quantity: parseFloat(r.quantity) || 0,
  }))
  const calcLabours: LabourRow[] = labourRows
    .filter(l => l.label)
    .map(l => ({ label: l.label, charges: parseFloat(l.charges) || 0 }))
  const selectedTax = taxes.find(t => String(t.id) === taxId)
  const taxInfo: TaxInfo | null = selectedTax
    ? { taxId: selectedTax.id, name: selectedTax.name, percentage: Number(selectedTax.percentage) }
    : null
  const result = calculateGrandTotal(calcMaterials, calcLabours, miscellaneous, margin, taxInfo)

  const hasMaterials = materialRows.some(r => r.materialId)

  // ── Row handlers ──
  const addMaterialRow = () => setMaterialRows(prev => [...prev, { materialId: '', price: '0', defaultPrice: '0', quantity: '1', name: '' }])
  const removeMaterialRow = (idx: number) => {
    if (materialRows.length > 1) setMaterialRows(prev => prev.filter((_, i) => i !== idx))
  }
  const removeLabour = (idx: number) => setLabourRows(prev => prev.filter((_, i) => i !== idx))

  // ── Submit ──
  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setIsPending(true)
    const formData = new FormData()
    formData.set('product_id', isCustomName ? '' : productId)
    formData.set('product_name', isCustomName ? customName : (products.find(p => String(p.id) === productId)?.name || ''))
    formData.set('miscellaneous', String(miscellaneous))
    formData.set('margin', String(margin))
    formData.set('tax_id', taxId)
    formData.set('total', String(result.grandTotal))
    materialRows.forEach(r => {
      formData.append('material_id[]', r.materialId)
      formData.append('material_quantity[]', r.quantity)
      formData.append('material_price[]', String((parseFloat(r.price) || 0) * (parseFloat(r.quantity) || 0)))
      formData.append('material_default_price[]', r.defaultPrice)
    })
    labourRows.forEach(r => {
      formData.append('labour[]', r.charges)
      formData.append('labellabour[]', r.label)
    })
    const imgInput = (e.target as HTMLFormElement).querySelector('input[name="image"]') as HTMLInputElement
    if (imgInput?.files?.[0]) formData.set('image', imgInput.files[0])
    try {
      if (initialData?.id) await updateCustomProduct(initialData.id, formData)
      else await saveCustomProduct(formData)
    } catch {
      setIsPending(false)
    }
  }

  // ── Style tokens ──
  const compactInput = "w-full px-2 py-1.5 border border-gray-200 dark:border-slate-600 rounded bg-white dark:bg-slate-900 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-1 focus:ring-[#3874ff]"
  const labelLeft = "text-sm font-bold text-gray-800 dark:text-gray-200"

  // Toggle "Add Custom Product Name" mode
  const toggleCustomMode = () => {
    setIsCustomName(prev => {
      const next = !prev
      if (next) {
        setProductId('')
        setLabourRows([{ label: 'Labour', charges: '0' }])
      } else {
        setCustomName('')
        setLabourRows([])
      }
      return next
    })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {/* ─────────── SECTION A: Import dropdown ─────────── */}
      <div className="bg-white dark:bg-slate-800 rounded-2xl border border-gray-100 dark:border-slate-700 p-5 shadow-sm">
        <h3 className="text-base font-bold text-gray-900 dark:text-white mb-3">Import Customize Product</h3>
        <SearchableSelect
          options={existingCustomProducts.map(cp => ({
            value: String(cp.id),
            label: `${cp.custom_no || ''} - ${cp.product_name || ''}`,
          }))}
          value={selectedImport}
          onChange={(val) => setSelectedImport(String(val))}
          placeholder="select"
        />
      </div>

      {/* ─────────── SECTION B: Customize Product (left) + Materials (right) ─────────── */}
      <div className="bg-white dark:bg-slate-800 rounded-2xl border border-gray-100 dark:border-slate-700 p-5 shadow-sm">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* LEFT: Customize Product (col-3) */}
          <div className="lg:col-span-3 lg:border-r lg:border-dashed lg:border-gray-200 lg:dark:border-slate-600 lg:pr-5">
            <div className="flex items-start justify-between gap-2 border-t-2 border-dashed border-gray-200 dark:border-slate-600 pt-3 mb-3">
              <h3 className="text-base font-bold text-gray-900 dark:text-white">Customize Product</h3>
              <button
                type="button"
                onClick={toggleCustomMode}
                className={`px-2 py-1.5 text-[10px] font-bold rounded text-white whitespace-normal text-left leading-tight ${
                  isCustomName ? 'bg-[#ef4444] hover:bg-[#dc2626]' : 'bg-[#3874ff] hover:bg-[#2563eb]'
                }`}
              >
                {isCustomName ? '− Add Custom Product Name' : '+ Add Custom Product Name'}
              </button>
            </div>

            {/* Either template select OR custom name input */}
            {isCustomName ? (
              <input
                value={customName}
                onChange={e => setCustomName(e.target.value)}
                placeholder="Add Custom Product Name"
                className={compactInput}
                required
              />
            ) : (
              <SearchableSelect
                options={products.map(p => ({ value: String(p.id), label: p.name }))}
                value={productId}
                onChange={(val) => {
                  setProductId(String(val))
                  loadProductTemplate(String(val))
                }}
                placeholder="select"
              />
            )}

            {/* Labour rows (compact) */}
            <div className="mt-4 space-y-3">
              {labourRows.map((row, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <label className={`${labelLeft} flex-1 truncate`}>{row.label || `Labour ${idx + 1}`}</label>
                  <input
                    value={row.charges}
                    onChange={e => setLabourRows(prev => prev.map((r, i) => i === idx ? { ...r, charges: e.target.value } : r))}
                    type="number"
                    step="0.01"
                    className="w-20 px-2 py-1.5 text-right border border-gray-200 dark:border-slate-600 rounded text-sm bg-white dark:bg-slate-900 focus:outline-none focus:ring-1 focus:ring-[#3874ff]"
                  />
                  <button
                    type="button"
                    onClick={() => removeLabour(idx)}
                    className="p-1 bg-[#ef4444] hover:bg-[#dc2626] text-white rounded transition"
                    title="Remove this labour line"
                  >
                    <Minus className="w-3 h-3" />
                  </button>
                </div>
              ))}

              {/* Miscellaneous */}
              {(productId || isCustomName || hasMaterials) && (
                <>
                  <div className="flex items-center gap-2">
                    <label className={`${labelLeft} flex-1`}>Miscellaneous</label>
                    <input
                      value={miscellaneous}
                      onChange={e => setMiscellaneous(parseFloat(e.target.value) || 0)}
                      type="number"
                      step="0.01"
                      className="w-20 px-2 py-1.5 text-right border border-gray-200 dark:border-slate-600 rounded text-sm bg-white dark:bg-slate-900 focus:outline-none focus:ring-1 focus:ring-[#3874ff]"
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <label className={`${labelLeft} flex-1`}>Margin (%)</label>
                    <input
                      value={margin}
                      onChange={e => setMargin(parseFloat(e.target.value) || 0)}
                      type="number"
                      step="0.01"
                      className="w-20 px-2 py-1.5 text-right border border-gray-200 dark:border-slate-600 rounded text-sm bg-white dark:bg-slate-900 focus:outline-none focus:ring-1 focus:ring-[#3874ff]"
                    />
                  </div>
                </>
              )}
            </div>
          </div>

          {/* RIGHT: Materials (col-9) */}
          <div className="lg:col-span-9">
            <div className="flex items-center justify-between border-t-2 border-dashed border-gray-200 dark:border-slate-600 pt-3 mb-3">
              <h3 className="text-base font-bold text-gray-900 dark:text-white">Materials</h3>
              <button
                type="button"
                onClick={addMaterialRow}
                disabled={!materialRows[materialRows.length - 1]?.materialId}
                className="px-3 py-1.5 text-xs font-bold text-gray-700 dark:text-gray-300 bg-white dark:bg-slate-700 border border-gray-300 dark:border-slate-600 rounded hover:bg-gray-50 dark:hover:bg-slate-600 disabled:opacity-50 disabled:cursor-not-allowed transition"
              >
                Add Material
              </button>
            </div>

            <div className="space-y-2">
              {materialRows.map((row, idx) => {
                const total = (parseFloat(row.price) || 0) * (parseFloat(row.quantity) || 0)
                const isLast = idx === materialRows.length - 1
                return (
                  <div key={idx} className="grid grid-cols-2 lg:grid-cols-12 gap-2 items-end lg:items-center pb-3 lg:pb-0 border-b border-gray-100 lg:border-0 dark:border-slate-700">
                    <div className="col-span-2 lg:col-span-4">
                      <SearchableSelect
                        options={materials.map(m => ({
                          value: String(m.id),
                          label: [m.name, m.type, m.size, m.unit].filter(Boolean).join(' - '),
                        }))}
                        value={row.materialId}
                        onChange={(val) => loadMaterialPrice(String(val), idx)}
                        placeholder="select"
                      />
                      <p className="text-[10px] text-gray-500 dark:text-gray-400 mt-0.5">Select Material</p>
                    </div>
                    <div className="col-span-1 lg:col-span-2">
                      <input
                        value={row.price}
                        onChange={e => setMaterialRows(prev => prev.map((r, i) => i === idx ? { ...r, price: e.target.value } : r))}
                        type="number"
                        step="0.01"
                        placeholder="Price..."
                        className={compactInput + " text-right"}
                      />
                      <p className="text-[10px] text-gray-500 dark:text-gray-400 mt-0.5">Price</p>
                    </div>
                    <div className="col-span-1 lg:col-span-2">
                      <input
                        value={row.quantity}
                        onChange={e => setMaterialRows(prev => prev.map((r, i) => i === idx ? { ...r, quantity: e.target.value } : r))}
                        type="number"
                        step="0.01"
                        min="0"
                        placeholder="Qty"
                        className={compactInput + " text-right"}
                      />
                      <p className="text-[10px] text-gray-500 dark:text-gray-400 mt-0.5">Quantity</p>
                    </div>
                    <div className="col-span-1 lg:col-span-2">
                      <input
                        value={total ? total.toFixed(2) : ''}
                        readOnly
                        placeholder="Total"
                        className={compactInput + " text-right bg-gray-50 dark:bg-slate-800"}
                      />
                      <p className="text-[10px] text-gray-500 dark:text-gray-400 mt-0.5 lg:hidden">Total</p>
                    </div>
                    <div className="col-span-1 lg:col-span-2 flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => removeMaterialRow(idx)}
                        disabled={materialRows.length === 1}
                        className="px-2.5 py-1.5 bg-[#ef4444] hover:bg-[#dc2626] disabled:opacity-50 text-white rounded transition"
                        title="Remove this material"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      {isLast && (
                        <button
                          type="button"
                          onClick={addMaterialRow}
                          disabled={!row.materialId}
                          className="px-2.5 py-1.5 bg-[#3874ff] hover:bg-[#2563eb] disabled:opacity-50 disabled:cursor-not-allowed text-white rounded transition"
                          title="Add another material"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </div>

        {/* Tax checkboxes (bottom of card) */}
        <div className="flex flex-wrap gap-4 mt-5 pt-4 border-t border-gray-200 dark:border-slate-600">
          {taxes.map(tax => (
            <label key={tax.id} className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={taxId === String(tax.id)}
                onChange={() => setTaxId(taxId === String(tax.id) ? '' : String(tax.id))}
                className="w-4 h-4 accent-[#3874ff]"
              />
              <span className="text-sm text-gray-700 dark:text-gray-300">
                {tax.name} - {Number(tax.percentage)}%
              </span>
            </label>
          ))}
          {taxes.length === 0 && <p className="text-sm text-gray-400">No active taxes</p>}
        </div>
      </div>

      {/* ─────────── SECTION C: Live Invoice Preview Table (only when materials populated) ─────────── */}
      {hasMaterials && (
        <div className="bg-white dark:bg-slate-800 rounded-2xl border border-gray-100 dark:border-slate-700 shadow-sm overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-100 dark:bg-slate-700 border-b border-gray-200 dark:border-slate-600">
              <tr>
                <th className="px-3 py-2 text-left text-xs font-bold text-gray-600 dark:text-gray-300 uppercase">SL NO.</th>
                <th className="px-3 py-2 text-left text-xs font-bold text-gray-600 dark:text-gray-300 uppercase">Material</th>
                <th className="px-3 py-2 text-right text-xs font-bold text-gray-600 dark:text-gray-300 uppercase">Price</th>
                <th className="px-3 py-2 text-right text-xs font-bold text-gray-600 dark:text-gray-300 uppercase">Quantity</th>
                <th className="px-3 py-2 text-right text-xs font-bold text-gray-600 dark:text-gray-300 uppercase">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-slate-700">
              {materialRows
                .filter(r => r.materialId)
                .map((row, idx) => {
                  const total = (parseFloat(row.price) || 0) * (parseFloat(row.quantity) || 0)
                  return (
                    <tr key={idx} className="hover:bg-gray-50 dark:hover:bg-slate-700/30">
                      <td className="px-3 py-2 text-gray-500 dark:text-gray-400">{idx + 1}</td>
                      <td className="px-3 py-2 text-gray-800 dark:text-gray-200">{row.name || `Material ${row.materialId}`}</td>
                      <td className="px-3 py-2 text-right text-gray-700 dark:text-gray-300">{Number(row.price).toFixed(2)}</td>
                      <td className="px-3 py-2 text-right text-gray-700 dark:text-gray-300">{row.quantity}</td>
                      <td className="px-3 py-2 text-right font-semibold text-gray-800 dark:text-gray-200">{total.toFixed(2)}</td>
                    </tr>
                  )
                })}

              {/* Material Total */}
              <tr className="bg-gray-50 dark:bg-slate-700/40 font-bold border-t-2 border-gray-200 dark:border-slate-500">
                <td colSpan={4} className="px-3 py-2.5">Total</td>
                <td className="px-3 py-2.5 text-right">{result.materialTotal.toFixed(2)}</td>
              </tr>

              {/* Labour rows */}
              {labourRows.filter(l => l.label).map((row, idx) => (
                <tr key={`lab-${idx}`} className="hover:bg-gray-50 dark:hover:bg-slate-700/30">
                  <td colSpan={4} className="px-3 py-2 text-gray-700 dark:text-gray-300">{row.label}</td>
                  <td className="px-3 py-2 text-right text-gray-700 dark:text-gray-300">{Number(row.charges).toFixed(2)}</td>
                </tr>
              ))}

              {/* Miscellaneous */}
              <tr>
                <td colSpan={4} className="px-3 py-2 text-gray-700 dark:text-gray-300">Miscellaneous ({miscellaneous}%)</td>
                <td className="px-3 py-2 text-right text-gray-700 dark:text-gray-300">{result.miscellaneousCost.toFixed(2)}</td>
              </tr>
              {/* Margin */}
              <tr>
                <td colSpan={4} className="px-3 py-2 text-gray-700 dark:text-gray-300">Margin ({margin}%)</td>
                <td className="px-3 py-2 text-right text-gray-700 dark:text-gray-300">{result.marginCost.toFixed(2)}</td>
              </tr>
              {/* Sub Total */}
              <tr className="bg-gray-50 dark:bg-slate-700/40 font-bold border-t-2 border-gray-200 dark:border-slate-500">
                <td colSpan={4} className="px-3 py-2.5">Sub Total</td>
                <td className="px-3 py-2.5 text-right">{result.subtotal.toFixed(2)}</td>
              </tr>
              {/* Tax */}
              {taxInfo && (
                <tr>
                  <td colSpan={4} className="px-3 py-2 text-gray-700 dark:text-gray-300">{taxInfo.name} - {taxInfo.percentage}%</td>
                  <td className="px-3 py-2 text-right text-gray-700 dark:text-gray-300">{result.taxAmount.toFixed(2)}</td>
                </tr>
              )}
              {/* Grand Total */}
              <tr className="bg-gray-100 dark:bg-slate-700 font-bold text-base border-t-2 border-gray-300 dark:border-slate-500">
                <td colSpan={4} className="px-3 py-3">Grand Total</td>
                <td className="px-3 py-3 text-right">{formatCurrency(result.grandTotal)}</td>
              </tr>
              <tr>
                <td colSpan={5} className="px-3 py-2 text-xs italic text-gray-600 dark:text-gray-400 bg-gray-50 dark:bg-slate-700/30">
                  {numberToWords(result.grandTotal)}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      )}

      {/* Image upload (edit only) */}
      {initialData?.id && (
        <div className="bg-white dark:bg-slate-800 rounded-2xl border border-gray-100 dark:border-slate-700 p-4 shadow-sm">
          <h3 className="text-sm font-bold text-gray-700 dark:text-gray-300 mb-3">Product Image</h3>
          <input type="file" name="image" accept=".jpg,.jpeg,.png" className="text-sm text-gray-600 dark:text-gray-400" />
        </div>
      )}

      {/* ─────────── SECTION D: Save Button ─────────── */}
      <div className="flex gap-3">
        <button
          type="submit"
          disabled={isPending}
          className="px-6 py-2.5 bg-[#3874ff] hover:bg-[#2563eb] disabled:opacity-60 text-white font-bold rounded-lg transition shadow-sm flex items-center gap-2"
        >
          {isPending ? <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> : <Save className="w-4 h-4" />}
          {initialData?.id ? 'Update Product' : 'Save Product'}
        </button>
        {initialData?.id && (
          <button type="button" onClick={() => router.back()} className="px-6 py-2.5 bg-gray-100 dark:bg-slate-700 text-gray-700 dark:text-gray-300 font-bold rounded-lg hover:bg-gray-200 dark:hover:bg-slate-600 transition">
            Cancel
          </button>
        )}
      </div>
    </form>
  )
}
