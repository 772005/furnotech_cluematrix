'use client'

import { Printer, FileText } from 'lucide-react'

export default function PrintButton() {
  const handleFullPrint = () => {
    document.getElementById('invoice-root')?.removeAttribute('data-print-mode')
    window.print()
  }

  const handleMaterialPrint = () => {
    document.getElementById('invoice-root')?.setAttribute('data-print-mode', 'material')
    window.print()
    window.onafterprint = () => {
      document.getElementById('invoice-root')?.removeAttribute('data-print-mode')
    }
  }

  return (
    <div className="flex gap-2">
      <button
        onClick={handleMaterialPrint}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
      >
        <FileText className="w-4 h-4" /> Download Material
      </button>
      <button
        onClick={handleFullPrint}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm bg-[#ef9454] text-white rounded-lg hover:bg-[#d97f3e] transition"
      >
        <Printer className="w-4 h-4" /> Print
      </button>
    </div>
  )
}
