'use client'

import { useState, useTransition, useMemo } from 'react'
import { useRouter, usePathname, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import {
  Search, ChevronLeft, ChevronRight,
  FileSpreadsheet, FileText, Printer, FileOutput, Plus,
} from 'lucide-react'
import * as XLSX from 'xlsx'
import jsPDF from 'jspdf'
import autoTable from 'jspdf-autotable'
import ConfirmDialog from '@/components/ui/ConfirmDialog'
import Tooltip from '@/components/ui/Tooltip'
import { ViewButton, EditButton, ToggleButton, RemoveButton } from '@/components/ui/ActionButtons'
import { Toast, useToast } from '@/components/ui/Toast'
import { activateCustomProduct, deactivateCustomProduct, deleteCustomProduct } from '@/app/actions/customProduct'
import { formatCurrency, formatDDMMYYYY } from '@/lib/utils'

type Row = {
  id: number
  custom_no: string | null
  product_name: string | null
  total: unknown
  is_active: number
  createdAt: string | null
}

type Lite = {
  id: number
  custom_no: string | null
  product_name: string | null
}

interface Props {
  rows: Row[]                          // Only the visible page (10 by default)
  typeaheadList: Lite[]                // ALL custom products in lightweight form for the dropdown
  allProducts: { id: number; name: string }[]
  currentPage: number
  pageSize: number
  totalCount: number
  searchQuery: string
}

export default function CustomProductList({
  rows, typeaheadList, currentPage, pageSize, totalCount, searchQuery,
}: Props) {
  const router = useRouter()
  const pathname = usePathname()
  const sp = useSearchParams()

  const [selectedIds, setSelectedIds] = useState<number[]>([])
  const [confirmState, setConfirmState] = useState<{ action: 'delete' | 'toggle'; id: number; isActive?: number } | null>(null)
  const [, startTransition] = useTransition()
  const { toast, showToast, clearToast } = useToast()

  // Local search input (debounced + reflects URL)
  const [searchInput, setSearchInput] = useState(searchQuery)
  const [showSuggestions, setShowSuggestions] = useState(false)

  // ── URL helpers ──
  const navigate = (params: Record<string, string | number | undefined>) => {
    const next = new URLSearchParams(sp.toString())
    for (const [k, v] of Object.entries(params)) {
      if (v === undefined || v === '' || v === null) next.delete(k)
      else next.set(k, String(v))
    }
    router.push(`${pathname}?${next.toString()}`)
  }
  const submitSearch = (q: string) => {
    setShowSuggestions(false)
    navigate({ q: q.trim() || undefined, page: 1 })
  }

  // ── Action handlers ──
  const handleAction = () => {
    if (!confirmState) return
    startTransition(async () => {
      if (confirmState.action === 'delete') { await deleteCustomProduct(confirmState.id); showToast('Deleted') }
      else { confirmState.isActive === 1 ? await deactivateCustomProduct(confirmState.id) : await activateCustomProduct(confirmState.id); showToast('Status updated') }
      setConfirmState(null)
    })
  }
  const toggleSelect = (id: number) =>
    setSelectedIds(prev => prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id])

  const toggleAllOnPage = () => {
    const ids = rows.map(p => p.id)
    const allSelected = ids.every(id => selectedIds.includes(id))
    if (allSelected) setSelectedIds(prev => prev.filter(id => !ids.includes(id)))
    else setSelectedIds(prev => Array.from(new Set([...prev, ...ids])))
  }

  // ── Typeahead (client-side filter of the lightweight list) ──
  const suggestions = useMemo(() => {
    const q = searchInput.trim().toLowerCase()
    if (!q || !showSuggestions) return []
    return typeaheadList
      .filter(cp => `${cp.custom_no ?? ''} ${cp.product_name ?? ''}`.toLowerCase().includes(q))
      .slice(0, 8)
  }, [typeaheadList, searchInput, showSuggestions])

  // ── Pagination ──
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize))
  const safePage = Math.min(currentPage, totalPages)
  const offset = (safePage - 1) * pageSize

  const pageNumbers: (number | '...')[] = []
  if (totalPages <= 7) {
    for (let i = 1; i <= totalPages; i++) pageNumbers.push(i)
  } else {
    pageNumbers.push(1)
    if (safePage > 4) pageNumbers.push('...')
    for (let i = Math.max(2, safePage - 1); i <= Math.min(totalPages - 1, safePage + 1); i++) pageNumbers.push(i)
    if (safePage < totalPages - 3) pageNumbers.push('...')
    pageNumbers.push(totalPages)
  }

  // ── Export logic — works on the typeahead light list (all rows in DB) for "All" or visible rows otherwise ──
  const buildRows = (useAll: boolean) => {
    if (useAll) {
      return typeaheadList.map((cp, idx) => [String(idx + 1), cp.product_name || '-', '', ''])
    }
    return rows.map((r, i) => [
      String(offset + i + 1),
      r.product_name || '-',
      formatCurrency(Number(r.total)),
      formatDDMMYYYY(r.createdAt)
    ])
  }
  const HEADERS = ['Sr No', 'PRODUCT', 'TOTAL', 'DATE']

  const downloadExcel = (useAll: boolean) => {
    const rs = buildRows(useAll)
    const ws = XLSX.utils.aoa_to_sheet([HEADERS, ...rs])
    ws['!cols'] = HEADERS.map((h, i) => ({
      wch: Math.min(60, Math.max(h.length, ...rs.map(r => r[i].length)) + 2),
    }))
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, 'Custom Products')
    XLSX.writeFile(wb, `Custom-Products${useAll ? '-All' : ''}.xlsx`)
  }
  const downloadPDF = (useAll: boolean) => {
    const rs = buildRows(useAll)
    const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' })
    doc.setFontSize(14)
    doc.text(`Custom Products${useAll ? ' (All)' : ''}`, 40, 30)
    autoTable(doc, {
      head: [HEADERS], body: rs, startY: 45, theme: 'grid',
      headStyles: { fillColor: [56, 116, 255], textColor: 255, fontStyle: 'bold' },
      styles: { fontSize: 9, cellPadding: 4 },
      alternateRowStyles: { fillColor: [248, 250, 252] },
    })
    doc.save(`Custom-Products${useAll ? '-All' : ''}.pdf`)
  }
  const printTable = (useAll: boolean) => {
    const w = window.open('', '_blank'); if (!w) return
    const rs = buildRows(useAll)
    w.document.write(`<html><head><title>Custom Products${useAll ? ' (All)' : ''}</title>
      <style>body{font-family:Nunito Sans,Arial,sans-serif;padding:20px;color:#333}h2{margin-top:0}
        table{width:100%;border-collapse:collapse;font-size:12px}
        th,td{border:1px solid #ccc;padding:6px 10px;text-align:left}
        th{background:#3874ff;color:#fff;font-weight:600}tr:nth-child(even){background:#fafafa}
      </style></head><body><h2>Custom Products${useAll ? ' (All)' : ''}</h2>
      <table><thead><tr>${HEADERS.map(h => `<th>${h}</th>`).join('')}</tr></thead>
      <tbody>${rs.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>
      <script>window.print()</script></body></html>`)
    w.document.close()
  }
  const printIdWise = () => {
    if (selectedIds.length === 0) { alert('Please select at least one product.'); return }
    window.open(`/custom-products/print?ids=${selectedIds.join(',')}`, '_blank')
  }

  return (
    <>
      {toast && <Toast message={toast.message} type={toast.type} onClose={clearToast} />}

      {/* Title row */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-4 gap-3">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 dark:text-white">Custom Products</h1>
        <div className="flex flex-col sm:flex-row gap-2">
          <Link
            href="/custom-products/new"
            className="inline-flex items-center justify-center gap-2 bg-[#3874ff] hover:bg-[#2563eb] text-white font-bold px-4 py-2.5 rounded-lg transition text-sm shadow-sm"
          >
            <Plus className="w-4 h-4" /> Add Custom Product
          </Link>
          <Tooltip text="Download an Excel price-list of every custom product">
            <button
              type="button"
              onClick={() => downloadExcel(true)}
              className="inline-flex items-center justify-center gap-2 bg-[#3874ff] hover:bg-[#2563eb] text-white font-bold px-4 py-2.5 rounded-lg transition text-sm shadow-sm w-full sm:w-auto"
            >
              <FileOutput className="w-4 h-4" /> Get Price List
            </button>
          </Tooltip>
        </div>
      </div>

      {/* Search by Product */}
      <div className="bg-white dark:bg-slate-800 rounded-2xl border border-gray-100 dark:border-slate-700 p-4 mb-4">
        <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">Search by Product:</label>
        <form
          onSubmit={(e) => { e.preventDefault(); submitSearch(searchInput) }}
          className="flex flex-col sm:flex-row gap-2"
        >
          <div className="relative flex-1 min-w-0">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
            <input
              value={searchInput}
              onChange={(e) => { setSearchInput(e.target.value); setShowSuggestions(true) }}
              onFocus={() => setShowSuggestions(true)}
              onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
              placeholder="Type or select product name"
              className="w-full pl-9 pr-3 py-2.5 text-sm border border-gray-200 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-900 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#3874ff]"
            />
            {suggestions.length > 0 && (
              <div className="absolute top-full left-0 right-0 mt-1 bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-600 rounded-lg shadow-lg z-30 max-h-72 overflow-y-auto">
                {suggestions.map(cp => (
                  <button
                    key={cp.id}
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault()
                      router.push(`/custom-products/${cp.id}`)
                      setShowSuggestions(false)
                    }}
                    className="w-full text-left px-3 py-2 hover:bg-orange-50 dark:hover:bg-slate-700 transition border-b border-gray-100 dark:border-slate-700 last:border-b-0 text-sm"
                  >
                    <span className="text-[#ef9454] font-bold">{cp.custom_no || '-'}</span>
                    <span className="text-gray-400 mx-1.5">·</span>
                    <span className="text-gray-800 dark:text-gray-200">{cp.product_name || '-'}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
          <button
            type="submit"
            className="px-6 py-2.5 bg-[#3874ff] hover:bg-[#2563eb] text-white font-bold rounded-lg transition text-sm shadow-sm"
          >
            Search
          </button>
          {searchQuery && (
            <button
              type="button"
              onClick={() => { setSearchInput(''); submitSearch('') }}
              className="px-4 py-2.5 bg-gray-100 dark:bg-slate-700 text-gray-700 dark:text-gray-300 font-bold rounded-lg hover:bg-gray-200 dark:hover:bg-slate-600 transition text-sm"
            >
              Clear
            </button>
          )}
        </form>
      </div>

      {/* Export buttons + table */}
      <div className="bg-white dark:bg-slate-800 rounded-2xl border border-gray-100 dark:border-slate-700 p-4 pb-2">
        <div className="flex flex-wrap gap-2 mb-3">
          <button onClick={() => downloadExcel(false)} className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-white bg-[#22c55e] hover:bg-[#16a34a] rounded transition shadow-sm">
            <FileSpreadsheet className="w-3.5 h-3.5" /> Excel
          </button>
          <button onClick={() => downloadPDF(false)} className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-white bg-[#ef4444] hover:bg-[#dc2626] rounded transition shadow-sm">
            <FileText className="w-3.5 h-3.5" /> PDF
          </button>
          <button onClick={() => printTable(false)} className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-white bg-[#3874ff] hover:bg-[#2563eb] rounded transition shadow-sm">
            <Printer className="w-3.5 h-3.5" /> Print
          </button>
          <button onClick={() => downloadExcel(true)} className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-white bg-[#22c55e] hover:bg-[#16a34a] rounded transition shadow-sm">
            <FileSpreadsheet className="w-3.5 h-3.5" /> Excel All
          </button>
          <button onClick={() => downloadPDF(true)} className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-white bg-[#ef4444] hover:bg-[#dc2626] rounded transition shadow-sm">
            <FileText className="w-3.5 h-3.5" /> PDF All
          </button>
          <button onClick={() => printTable(true)} className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-white bg-[#3874ff] hover:bg-[#2563eb] rounded transition shadow-sm">
            <Printer className="w-3.5 h-3.5" /> Print All
          </button>
          <Tooltip text="Print full invoice for each selected row">
            <button onClick={printIdWise} className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-white bg-[#f59e0b] hover:bg-[#d97706] rounded transition shadow-sm">
              <Printer className="w-3.5 h-3.5" /> Print All (Id wise-PDF)
            </button>
          </Tooltip>
        </div>

        {/* Page-size + result count */}
        <div className="flex items-center justify-between text-sm text-gray-600 dark:text-gray-400 mb-2">
          <div className="flex items-center gap-2">
            <span>Show</span>
            <select
              value={pageSize}
              onChange={(e) => navigate({ size: Number(e.target.value), page: 1 })}
              className="px-2 py-1.5 border border-gray-200 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-[#3874ff]"
            >
              {[10, 15, 25, 50, 100].map(s => <option key={s} value={s}>{s}</option>)}
            </select>
            <span>entries</span>
          </div>
          <span>
            {searchQuery
              ? `${totalCount} match${totalCount === 1 ? '' : 'es'} for "${searchQuery}"`
              : `${totalCount} total`}
          </span>
        </div>

        {/* Table */}
        <div className="overflow-x-auto rounded-xl border border-gray-200 dark:border-slate-700">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 dark:bg-slate-700">
              <tr>
                <th className="px-3 py-3 w-8">
                  <input type="checkbox" checked={rows.length > 0 && rows.every(p => selectedIds.includes(p.id))} onChange={toggleAllOnPage} className="rounded" />
                </th>
                <th className="px-3 py-3 text-left text-xs font-bold text-gray-500 dark:text-gray-400 uppercase">Sr No</th>
                <th className="px-3 py-3 text-left text-xs font-bold text-gray-500 dark:text-gray-400 uppercase">Product</th>
                <th className="px-3 py-3 text-right text-xs font-bold text-gray-500 dark:text-gray-400 uppercase">Total</th>
                <th className="px-3 py-3 text-left text-xs font-bold text-gray-500 dark:text-gray-400 uppercase">Date</th>
                <th className="px-3 py-3 text-left text-xs font-bold text-gray-500 dark:text-gray-400 uppercase">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-slate-700">
              {rows.length === 0 ? (
                <tr><td colSpan={6} className="px-4 py-8 text-center text-gray-400">No custom products found</td></tr>
              ) : rows.map((cp, i) => (
                <tr key={cp.id} className="hover:bg-orange-50 dark:hover:bg-slate-700/50 transition cursor-pointer" onClick={() => router.push(`/custom-products/${cp.id}`)}>
                  <td className="px-3 py-3" onClick={e => { e.stopPropagation(); toggleSelect(cp.id) }}>
                    <input type="checkbox" checked={selectedIds.includes(cp.id)} onChange={() => {}} className="rounded" />
                  </td>
                  <td className="px-3 py-3 text-gray-500 dark:text-gray-400">{offset + i + 1}</td>
                  <td className="px-3 py-3 text-gray-900 dark:text-gray-100 font-semibold uppercase">{cp.product_name || '-'}</td>
                  <td className="px-3 py-3 text-right font-semibold whitespace-nowrap">{formatCurrency(Number(cp.total))}</td>
                  <td className="px-3 py-3 text-gray-500 text-xs whitespace-nowrap">{formatDDMMYYYY(cp.createdAt)}</td>
                  <td className="px-3 py-3" onClick={e => e.stopPropagation()}>
                    <div className="flex items-center gap-1.5">
                      <ViewButton href={`/custom-products/${cp.id}`} tooltip="View invoice" />
                      <EditButton href={`/custom-products/${cp.id}/edit`} tooltip="Edit quotation" />
                      <ToggleButton
                        isActive={cp.is_active === 1}
                        onClick={() => setConfirmState({ action: 'toggle', id: cp.id, isActive: cp.is_active })}
                      />
                      <RemoveButton onClick={() => setConfirmState({ action: 'delete', id: cp.id })} tooltip="Delete quotation" />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mt-4">
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Showing {totalCount === 0 ? 0 : offset + 1} to {Math.min(offset + pageSize, totalCount)} of {totalCount} entries
          </p>
          {totalPages > 1 && (
            <div className="flex items-center gap-1">
              <button onClick={() => navigate({ page: Math.max(1, safePage - 1) })} disabled={safePage === 1} className="px-3 py-1.5 text-sm rounded-lg border border-gray-200 dark:border-slate-600 bg-white dark:bg-slate-800 text-gray-700 dark:text-gray-300 hover:bg-[#3874ff] hover:text-white hover:border-[#3874ff] disabled:opacity-50 disabled:hover:bg-white disabled:hover:text-gray-700 disabled:hover:border-gray-200 transition flex items-center gap-1">
                <ChevronLeft className="w-3.5 h-3.5" /> Previous
              </button>
              {pageNumbers.map((p, idx) =>
                p === '...' ? (
                  <span key={`e${idx}`} className="px-2 text-gray-400">…</span>
                ) : (
                  <button key={p} onClick={() => navigate({ page: p })} className={`min-w-[36px] px-2 py-1.5 text-sm rounded-lg border transition ${p === safePage ? 'bg-[#3874ff] text-white border-[#3874ff]' : 'bg-white dark:bg-slate-800 border-gray-200 dark:border-slate-600 text-gray-700 dark:text-gray-300 hover:bg-[#3874ff] hover:text-white hover:border-[#3874ff]'}`}>
                    {p}
                  </button>
                )
              )}
              <button onClick={() => navigate({ page: Math.min(totalPages, safePage + 1) })} disabled={safePage === totalPages} className="px-3 py-1.5 text-sm rounded-lg border border-gray-200 dark:border-slate-600 bg-white dark:bg-slate-800 text-gray-700 dark:text-gray-300 hover:bg-[#3874ff] hover:text-white hover:border-[#3874ff] disabled:opacity-50 disabled:hover:bg-white disabled:hover:text-gray-700 disabled:hover:border-gray-200 transition flex items-center gap-1">
                Next <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      </div>

      <ConfirmDialog
        isOpen={!!confirmState}
        title={confirmState?.action === 'delete' ? 'Delete Product' : 'Toggle Status'}
        message={confirmState?.action === 'delete' ? 'Delete this custom product?' : 'Change status?'}
        onConfirm={handleAction}
        onCancel={() => setConfirmState(null)}
        danger={confirmState?.action === 'delete'}
      />
    </>
  )
}
