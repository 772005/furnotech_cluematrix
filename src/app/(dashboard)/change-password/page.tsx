'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { KeyRound, ArrowLeft } from 'lucide-react'
import { changePassword } from '@/app/actions/auth'
import { Toast, useToast } from '@/components/ui/Toast'
import Breadcrumb from '@/components/ui/Breadcrumb'

export default function ChangePasswordPage() {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const { toast, showToast, clearToast } = useToast()
  const [showOld, setShowOld] = useState(false)
  const [showNew, setShowNew] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const formData = new FormData(e.currentTarget)
    startTransition(async () => {
      const result = await changePassword(formData)
      if ('error' in result && result.error) {
        showToast(result.error, 'error')
      } else if ('success' in result && result.success) {
        showToast(result.success, 'success')
        setTimeout(() => router.push('/dashboard'), 1500)
      }
    })
  }

  const inputClass = "w-full px-3 py-2.5 border border-gray-200 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-900 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#ef9454]"
  const labelClass = "block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1"

  return (
    <div className="space-y-4">
      {toast && <Toast message={toast.message} type={toast.type} onClose={clearToast} />}
      <Breadcrumb items={[{ label: 'Change Password' }, { label: 'Add New Password' }]} />
      <div className="flex items-center gap-3">
        <button onClick={() => router.push('/dashboard')} className="p-2 hover:bg-gray-100 dark:hover:bg-slate-700 rounded-lg transition">
          <ArrowLeft className="w-5 h-5 text-gray-600 dark:text-gray-400" />
        </button>
        <h1 className="text-xl font-bold text-gray-900 dark:text-white">Change Password</h1>
      </div>

      <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-gray-100 dark:border-slate-700 p-6 max-w-sm">
        <div className="flex justify-center mb-5">
          <div className="p-3 bg-orange-100 dark:bg-orange-900/30 rounded-full">
            <KeyRound className="w-6 h-6 text-[#ef9454]" />
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className={labelClass}>Old Password</label>
            <input name="old_password" type={showOld ? 'text' : 'password'} required className={inputClass} placeholder="••••••••" />
          </div>
          <div>
            <label className={labelClass}>New Password</label>
            <input name="new_password" type={showNew ? 'text' : 'password'} required minLength={8} className={inputClass} placeholder="Minimum 8 characters" />
          </div>
          <div>
            <label className={labelClass}>Confirm Password</label>
            <input name="confirm_password" type={showConfirm ? 'text' : 'password'} required minLength={8} className={inputClass} placeholder="Repeat new password" />
          </div>

          <button type="submit" disabled={isPending} className="w-full py-2.5 bg-[#ef9454] hover:bg-[#d97f3e] disabled:opacity-60 text-white font-semibold rounded-lg transition flex items-center justify-center gap-2">
            {isPending && <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />}
            Update Password
          </button>
        </form>
      </div>
    </div>
  )
}
