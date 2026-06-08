'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Plus, Minus } from 'lucide-react'
import { addProduct, editProduct } from '@/app/actions/products'

interface LabourRow { label: string; charges: string }
interface ProductData { id?: number; name?: string; miscellaneous?: number; margin?: number; labours?: LabourRow[] }

export default function ProductForm({ initialData }: { initialData?: ProductData }) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const isEdit = !!initialData?.id
  const [labours, setLabours] = useState<LabourRow[]>(
    initialData?.labours?.length ? initialData.labours : [{ label: '', charges: '' }]
  )

  const addLabour = () => {
    if (labours.length < 5) setLabours([...labours, { label: '', charges: '' }])
  }

  const removeLabour = (idx: number) => {
    if (labours.length > 1) setLabours(labours.filter((_, i) => i !== idx))
  }

  const updateLabour = (idx: number, field: 'label' | 'charges', val: string) => {
    const updated = [...labours]
    updated[idx][field] = val
    setLabours(updated)
  }

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const formData = new FormData(e.currentTarget)
    // Inject labour data
    labours.forEach((l, i) => {
      formData.set(`label${i + 1}`, l.label)
      formData.set(`charges${i + 1}`, l.charges)
    })
    startTransition(async () => {
      try {
        if (initialData?.id) await editProduct(initialData.id, formData)
        else await addProduct(formData)
      } catch {}
    })
  }

  const inputClass = "w-full px-3 py-2.5 border border-gray-200 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-900 text-gray-900 dark:text-white text-base focus:outline-none focus:ring-2 focus:ring-[#3874ff]"
  const labelClass = "block text-base font-bold text-gray-900 dark:text-white mb-2"

  return (
    <form onSubmit={handleSubmit}>
      {/* Title row + action buttons (top-right) */}
      <div className="flex items-start justify-between mb-6 flex-wrap gap-3">
        <div>
          <h1 className="text-3xl font-extrabold text-gray-900 dark:text-white">
            {isEdit ? 'Edit a Product' : 'Add a Product'}
          </h1>
          {!isEdit && (
            <p className="text-gray-500 dark:text-gray-400 mt-1 font-medium">
              Add product templates with labour, miscellaneous and margin.
            </p>
          )}
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => router.back()}
            className="px-5 py-2.5 text-sm font-bold text-gray-700 dark:text-gray-300 bg-white dark:bg-slate-700 border border-gray-200 dark:border-slate-600 rounded-lg hover:bg-gray-50 dark:hover:bg-slate-600 transition shadow-sm"
          >
            Go Back
          </button>
          <button
            type="submit"
            disabled={isPending}
            className="px-5 py-2.5 text-sm font-bold text-white bg-[#3874ff] hover:bg-[#2563eb] disabled:opacity-60 rounded-lg transition shadow-sm flex items-center gap-2"
          >
            {isPending && <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />}
            {isEdit ? 'Update Product' : 'Save Product'}
          </button>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-800 rounded-xl border border-gray-100 dark:border-slate-700 p-6 max-w-3xl mx-auto space-y-5">
      <div>
        <label className={labelClass}>Product Name</label>
        <input name="name" required defaultValue={initialData?.name} className={inputClass} placeholder="Product Name..." />
      </div>

      {/* Labour Rows */}
      <div>
        <label className={labelClass}>Labour Charges</label>
        <div className="space-y-2">
          {labours.map((labour, idx) => (
            <div key={idx} className="flex gap-2 items-center">
              <input
                value={labour.label}
                onChange={(e) => updateLabour(idx, 'label', e.target.value)}
                placeholder={`Labour ${idx + 1} Label (e.g. Carpentry)`}
                className={`flex-1 px-3 py-2 border border-gray-200 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-900 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#ef9454]`}
              />
              <input
                value={labour.charges}
                onChange={(e) => updateLabour(idx, 'charges', e.target.value)}
                type="number"
                step="0.01"
                placeholder="Charges (₹)"
                className="w-32 px-3 py-2 border border-gray-200 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-900 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#ef9454]"
              />
              {labours.length > 1 && (
                <button type="button" onClick={() => removeLabour(idx)} className="p-2 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition">
                  <Minus className="w-4 h-4" />
                </button>
              )}
            </div>
          ))}
        </div>
        {labours.length < 5 && (
          <button type="button" onClick={addLabour} className="mt-2 inline-flex items-center gap-1.5 text-sm text-blue-600 dark:text-blue-400 hover:underline">
            <Plus className="w-3.5 h-3.5" /> Add Labour
          </button>
        )}
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className={labelClass}>Miscellaneous (%)</label>
          <input name="miscellaneous" type="number" step="0.01" defaultValue={initialData?.miscellaneous ?? 0} className={inputClass} placeholder="0" />
        </div>
        <div>
          <label className={labelClass}>Margin (%)</label>
          <input name="margin" type="number" step="0.01" defaultValue={initialData?.margin ?? 0} className={inputClass} placeholder="0" />
        </div>
      </div>

      </div>
    </form>
  )
}
