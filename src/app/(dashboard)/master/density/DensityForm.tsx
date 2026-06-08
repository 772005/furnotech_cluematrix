'use client'

import { useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { addDensity, editDensity } from '@/app/actions/density'

interface DensityData { id?: number; name?: string; price?: number }

export default function DensityForm({ initialData }: { initialData?: DensityData }) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const isEdit = !!initialData?.id

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const formData = new FormData(e.currentTarget)
    startTransition(async () => {
      try {
        if (isEdit) await editDensity(initialData!.id!, formData)
        else await addDensity(formData)
      } catch {}
    })
  }

  const inputClass = "w-full px-3 py-2.5 border border-gray-200 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-900 text-gray-900 dark:text-white text-base focus:outline-none focus:ring-2 focus:ring-[#3874ff]"
  const labelClass = "block text-base font-bold text-gray-900 dark:text-white mb-2"

  return (
    <form onSubmit={handleSubmit}>
      {/* Title row + action buttons (top-right, like PHP screenshot) */}
      <div className="flex items-start justify-between mb-6 flex-wrap gap-3">
        <div>
          <h1 className="text-3xl font-extrabold text-gray-900 dark:text-white">
            {isEdit ? 'Edit a Density' : 'Add a Density'}
          </h1>
          {!isEdit && (
            <p className="text-gray-500 dark:text-gray-400 mt-1 font-medium">
              Add Density to manages customized products.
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
            {isEdit ? 'Update Density' : 'Save Density'}
          </button>
        </div>
      </div>

      {/* Card with form fields */}
      <div className="bg-white dark:bg-slate-800 rounded-xl border border-gray-100 dark:border-slate-700 p-6 max-w-3xl mx-auto space-y-5">
        <div>
          <label className={labelClass}>Density Name</label>
          <input name="name" required defaultValue={initialData?.name} className={inputClass} placeholder="Density..." />
        </div>
        <div>
          <label className={labelClass}>Price</label>
          <input name="price" type="number" step="0.01" required defaultValue={initialData?.price} className={inputClass} placeholder="Price..." />
        </div>
      </div>
    </form>
  )
}
