'use client'

import { useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { addTax, editTax } from '@/app/actions/taxes'

interface TaxData { id?: number; name?: string; percentage?: number }

export default function TaxForm({ initialData }: { initialData?: TaxData }) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const isEdit = !!initialData?.id

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const formData = new FormData(e.currentTarget)
    startTransition(async () => {
      try {
        if (isEdit) await editTax(initialData!.id!, formData)
        else await addTax(formData)
      } catch {}
    })
  }

  const inputClass = "w-full px-3 py-2.5 border border-gray-200 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-900 text-gray-900 dark:text-white text-base focus:outline-none focus:ring-2 focus:ring-[#3874ff]"
  const labelClass = "block text-base font-bold text-gray-900 dark:text-white mb-2"

  return (
    <form onSubmit={handleSubmit}>
      <div className="flex items-start justify-between mb-6 flex-wrap gap-3">
        <div>
          <h1 className="text-3xl font-extrabold text-gray-900 dark:text-white">
            {isEdit ? 'Edit a Taxes' : 'Add a Taxes'}
          </h1>
          {!isEdit && (
            <p className="text-gray-500 dark:text-gray-400 mt-1 font-medium">
              Add tax rates for customized products.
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
            {isEdit ? 'Update Taxes' : 'Save Taxes'}
          </button>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-800 rounded-xl border border-gray-100 dark:border-slate-700 p-6 max-w-3xl mx-auto space-y-5">
        <div>
          <label className={labelClass}>Tax Name</label>
          <input name="name" required defaultValue={initialData?.name} className={inputClass} placeholder="e.g. GST" />
        </div>
        <div>
          <label className={labelClass}>Percentage</label>
          <input name="percentage" type="number" step="0.01" required defaultValue={initialData?.percentage} className={inputClass} placeholder="18" />
        </div>
      </div>
    </form>
  )
}
