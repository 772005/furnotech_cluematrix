'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { addMaterial, editMaterial } from '@/app/actions/material'

interface Density { id: number; name: string; price: unknown }
interface FoamData { isDensity?: number; sheetPrice?: number; sheetSize1?: number; sheetSize2?: number; size1?: number; size2?: number; size3?: number }
interface MaterialData { id?: number; name?: string; price?: number; type?: string; unit?: string; size?: string; isFoam?: number; foam?: FoamData }

interface Props {
  densities: Density[]
  initialData?: MaterialData
}

export default function MaterialForm({ densities, initialData }: Props) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [isFoam, setIsFoam] = useState(initialData?.isFoam === 1)
  const [size3, setSize3] = useState<string>(String(initialData?.foam?.size3 ?? ''))
  const [error, setError] = useState('')
  const isEdit = !!initialData?.id

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const form = e.currentTarget
    const formData = new FormData(form)

    setError('')
    startTransition(async () => {
      try {
        if (isEdit) await editMaterial(initialData!.id!, formData)
        else await addMaterial(formData)
      } catch (err: unknown) {
        if (err instanceof Error && err.message !== 'NEXT_REDIRECT') {
          setError('Something went wrong. Please try again.')
        }
      }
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
            {isEdit ? 'Edit a Material' : 'Add a Material'}
          </h1>
          {!isEdit && (
            <p className="text-gray-500 dark:text-gray-400 mt-1 font-medium">
              Add materials to create customized products.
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
            {isEdit ? 'Update Material' : 'Save Material'}
          </button>
        </div>
      </div>

      {error && <div className="p-3 mb-4 bg-red-50 text-red-700 rounded-lg text-sm">{error}</div>}

      {/* Two-column layout: form on left, foam panel on right (when Foam selected) */}
      <div className={`grid gap-6 ${isFoam ? 'grid-cols-1 lg:grid-cols-2' : 'grid-cols-1 max-w-3xl mx-auto'}`}>
        {/* LEFT: Main fields — labels match PHP editMaterial.php exactly:
            "Category" input value = `name` field;  "Name" input value = `type` field */}
        <div className="bg-white dark:bg-slate-800 rounded-xl border border-gray-100 dark:border-slate-700 p-6 space-y-5">
          <div>
            <label className={labelClass}>Category</label>
            <input name="name" required defaultValue={initialData?.name} className={inputClass} placeholder="Category..." />
          </div>
          <div>
            <label className={labelClass}>Name</label>
            <input name="type" defaultValue={initialData?.type || ''} className={inputClass} placeholder="Name..." />
          </div>

          {/* Other / Foam radio */}
          <div className="flex gap-6 pt-1">
            {[{ value: '0', label: 'Other' }, { value: '1', label: 'Foam' }].map((opt) => (
              <label key={opt.value} className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="is_foam"
                  value={opt.value}
                  defaultChecked={opt.value === (initialData?.isFoam === 1 ? '1' : '0')}
                  onChange={() => setIsFoam(opt.value === '1')}
                  className="w-4 h-4 accent-[#3874ff]"
                />
                <span className="text-base text-gray-800 dark:text-gray-200">{opt.label}</span>
              </label>
            ))}
          </div>

          <div>
            <label className={labelClass}>Unit</label>
            <input name="unit" defaultValue={initialData?.unit || ''} className={inputClass} placeholder="Unit" />
          </div>
          <div>
            <label className={labelClass}>Size</label>
            <input name="size" defaultValue={initialData?.size || ''} className={inputClass} placeholder="Size..." />
          </div>
          <div>
            <label className={labelClass}>Price</label>
            <input name="price" type="number" step="0.01" required defaultValue={initialData?.price} className={inputClass} placeholder="Price" />
          </div>
        </div>

        {/* RIGHT: Foam panel — only when Foam selected */}
        {isFoam && (
          <div className="bg-white dark:bg-slate-800 rounded-xl border border-gray-100 dark:border-slate-700 p-6 space-y-5">
            <div>
              <label className={labelClass}>Sheet Price</label>
              <select name="is_density" defaultValue={initialData?.foam?.isDensity} className={inputClass}>
                <option value="">Select</option>
                {densities.map((d) => (
                  <option key={d.id} value={d.id}>{d.name}-{Number(d.price)}</option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelClass}>Sheet Price</label>
              <input name="sheet_price" type="number" step="0.01" defaultValue={initialData?.foam?.sheetPrice} className={inputClass} placeholder="Price..." />
            </div>
            <div>
              <label className={labelClass}>Sheet Size</label>
              <div className="grid grid-cols-2 gap-3">
                <input name="sheet_size1" type="number" step="0.01" defaultValue={initialData?.foam?.sheetSize1 ?? 72} className={inputClass} placeholder="72" />
                <input name="sheet_size2" type="number" step="0.01" defaultValue={initialData?.foam?.sheetSize2 ?? 36} className={inputClass} placeholder="36" />
              </div>
            </div>
            <div>
              <label className={labelClass}>Sizes</label>
              <div className="grid grid-cols-3 gap-3">
                <input name="size1" type="number" step="0.01" defaultValue={initialData?.foam?.size1 ?? 0} className={inputClass} placeholder="0" />
                <input name="size2" type="number" step="0.01" defaultValue={initialData?.foam?.size2 ?? 0} className={inputClass} placeholder="0" />
                <input
                  name="size3"
                  type="number"
                  step="0.01"
                  value={size3}
                  onChange={(e) => setSize3(e.target.value)}
                  className={inputClass}
                  placeholder="0"
                />
              </div>
            </div>
            {/* PHP shows: "Foam Sheet Size: {material.price}" — that's the computed
                foam sheet price (= sheet_price × volume / sheet_area), persisted into
                material.price by the save logic. */}
            <p className="text-base font-bold text-gray-900 dark:text-white">
              Foam Sheet Size: <span className="text-[#3874ff]">{initialData?.price ?? 0}</span>
            </p>
          </div>
        )}
      </div>
    </form>
  )
}
