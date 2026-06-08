'use client'

import { useState } from 'react'
import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  flexRender,
  type ColumnDef,
  type SortingState,
} from '@tanstack/react-table'
import { Search, ChevronUp, ChevronDown, ChevronsUpDown, ChevronLeft, ChevronRight, FileSpreadsheet, FileText, Printer } from 'lucide-react'
import * as XLSX from 'xlsx'
import jsPDF from 'jspdf'
import autoTable from 'jspdf-autotable'

// Walk a React-element tree and pull out plain text. Handles nested children
// and arrays. Used to serialise rendered cells into Excel/PDF/Print output.
function reactElementToText(node: unknown): string {
  if (node == null || node === false) return ''
  if (typeof node === 'string' || typeof node === 'number') return String(node)
  if (Array.isArray(node)) return node.map(reactElementToText).join('')
  if (typeof node === 'object' && node !== null && 'props' in node) {
    const props = (node as { props?: { children?: unknown } }).props
    return reactElementToText(props?.children)
  }
  return ''
}

interface DataTableProps<T> {
  data: T[]
  columns: ColumnDef<T>[]
  searchPlaceholder?: string
  /** Default rows per page (default: 10) */
  defaultPageSize?: number
  /** Export filename (no extension) — default "export" */
  exportName?: string
  /** Show Excel/PDF/Print buttons (default true) */
  showExportButtons?: boolean
}

export default function DataTable<T>({
  data,
  columns,
  searchPlaceholder = 'Search...',
  defaultPageSize = 10,
  exportName = 'export',
  showExportButtons = true,
}: DataTableProps<T>) {
  const [sorting, setSorting] = useState<SortingState>([])
  const [globalFilter, setGlobalFilter] = useState('')
  const [pagination, setPagination] = useState({ pageIndex: 0, pageSize: defaultPageSize })

  const table = useReactTable({
    data,
    columns,
    state: { sorting, globalFilter, pagination },
    onSortingChange: setSorting,
    onGlobalFilterChange: setGlobalFilter,
    onPaginationChange: setPagination,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
  })

  const totalRows = table.getFilteredRowModel().rows.length
  const pageStart = totalRows === 0 ? 0 : pagination.pageIndex * pagination.pageSize + 1
  const pageEnd = Math.min((pagination.pageIndex + 1) * pagination.pageSize, totalRows)
  const pageCount = table.getPageCount()
  const currentPage = pagination.pageIndex

  // ── Export helpers ──────────────────────────────────────────
  // Serialise headers + each rendered cell to plain text (skipping the Actions column).
  const flatHeaders = () => {
    const heads: string[] = []
    table.getHeaderGroups().forEach(group => {
      group.headers.forEach(h => {
        if (h.column.id === 'actions') return
        const def = h.column.columnDef.header
        if (typeof def === 'function') heads.push(reactElementToText(flexRender(def, h.getContext())))
        else heads.push(String(def ?? h.column.id))
      })
    })
    return heads
  }
  const flatRows = () =>
    table.getFilteredRowModel().rows.map(row => {
      const cells: string[] = []
      row.getVisibleCells().forEach(cell => {
        if (cell.column.id === 'actions') return
        // Use the column's cell renderer when present (so dates, percentages, etc. come through formatted)
        const def = cell.column.columnDef.cell
        if (typeof def === 'function') cells.push(reactElementToText(def(cell.getContext())))
        else {
          const v = cell.getValue()
          cells.push(v === null || v === undefined ? '' : String(v))
        }
      })
      return cells
    })

  // Real .xlsx via SheetJS
  const exportExcel = () => {
    const headers = flatHeaders()
    const rows = flatRows()
    const ws = XLSX.utils.aoa_to_sheet([headers, ...rows])
    // Auto-size columns based on content length
    ws['!cols'] = headers.map((h, i) => ({
      wch: Math.min(60, Math.max(h.length, ...rows.map(r => (r[i] ?? '').length)) + 2),
    }))
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, exportName.substring(0, 31))
    XLSX.writeFile(wb, `${exportName}.xlsx`)
  }

  // Real .pdf via jsPDF + autotable
  const exportPDF = () => {
    const headers = flatHeaders()
    const rows = flatRows()
    const orientation = headers.length > 6 ? 'landscape' : 'portrait'
    const doc = new jsPDF({ orientation, unit: 'pt', format: 'a4' })
    doc.setFontSize(14)
    doc.text(exportName, 40, 30)
    autoTable(doc, {
      head: [headers],
      body: rows,
      startY: 45,
      theme: 'grid',
      headStyles: { fillColor: [56, 116, 255], textColor: 255, fontStyle: 'bold' },
      styles: { fontSize: 9, cellPadding: 4 },
      alternateRowStyles: { fillColor: [248, 250, 252] },
    })
    doc.save(`${exportName}.pdf`)
  }

  // Print uses an HTML window matching DataTables Print — clean, then window.print()
  const printTable = () => {
    const w = window.open('', '_blank')
    if (!w) return
    const headers = flatHeaders()
    const rows = flatRows()
    const html = `
      <html><head><title>${exportName}</title>
      <style>
        body{font-family:Nunito Sans,Arial,sans-serif;padding:20px;color:#333}
        h2{margin-top:0}
        table{width:100%;border-collapse:collapse;font-size:12px}
        th,td{border:1px solid #ccc;padding:6px 10px;text-align:left}
        th{background:#3874ff;color:#fff;font-weight:600}
        tr:nth-child(even){background:#fafafa}
      </style></head><body>
      <h2>${exportName}</h2>
      <table><thead><tr>${headers.map(h => `<th>${h}</th>`).join('')}</tr></thead>
      <tbody>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>
      <script>window.print()</script>
      </body></html>`
    w.document.open(); w.document.write(html); w.document.close()
  }

  // Build page-number list with ellipsis (DataTables-style)
  const pageNumbers: (number | '...')[] = []
  if (pageCount <= 7) {
    for (let i = 0; i < pageCount; i++) pageNumbers.push(i)
  } else {
    pageNumbers.push(0)
    if (currentPage > 3) pageNumbers.push('...')
    const start = Math.max(1, currentPage - 1)
    const end = Math.min(pageCount - 2, currentPage + 1)
    for (let i = start; i <= end; i++) pageNumbers.push(i)
    if (currentPage < pageCount - 4) pageNumbers.push('...')
    pageNumbers.push(pageCount - 1)
  }

  return (
    <div className="space-y-3">
      {/* Export buttons (Excel / PDF / Print) — DataTables dt-buttons row */}
      {showExportButtons && (
        <div className="flex flex-wrap gap-2">
          <button
            onClick={exportExcel}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-white bg-[#22c55e] hover:bg-[#16a34a] rounded transition shadow-sm"
            title="Download as Excel (.xlsx)"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" /> Excel
          </button>
          <button
            onClick={exportPDF}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-white bg-[#ef4444] hover:bg-[#dc2626] rounded transition shadow-sm"
            title="Download PDF"
          >
            <FileText className="w-3.5 h-3.5" /> PDF
          </button>
          <button
            onClick={printTable}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-white bg-[#3874ff] hover:bg-[#2563eb] rounded transition shadow-sm"
            title="Print this table"
          >
            <Printer className="w-3.5 h-3.5" /> Print
          </button>
        </div>
      )}

      {/* Top controls — page size + search (DataTables layout) */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
          <span>Show</span>
          <select
            value={pagination.pageSize}
            onChange={(e) => table.setPageSize(Number(e.target.value))}
            className="px-2 py-1.5 text-sm border border-gray-200 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#ef9454]"
          >
            {[10, 15, 25, 50, 100].map((size) => (
              <option key={size} value={size}>
                {size}
              </option>
            ))}
          </select>
          <span>entries</span>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            value={globalFilter}
            onChange={(e) => setGlobalFilter(e.target.value)}
            placeholder={searchPlaceholder}
            className="w-full pl-9 pr-3 py-2 text-sm border border-gray-200 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#ef9454]"
          />
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-xl border border-gray-200 dark:border-slate-700">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 dark:bg-slate-700">
            {table.getHeaderGroups().map((headerGroup) => (
              <tr key={headerGroup.id}>
                {headerGroup.headers.map((header) => (
                  <th
                    key={header.id}
                    className="px-4 py-3 text-left text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider"
                    onClick={header.column.getToggleSortingHandler()}
                    style={{ cursor: header.column.getCanSort() ? 'pointer' : 'default' }}
                  >
                    <div className="flex items-center gap-1">
                      {flexRender(header.column.columnDef.header, header.getContext())}
                      {header.column.getCanSort() && (
                        <span className="text-gray-400">
                          {header.column.getIsSorted() === 'asc' ? (
                            <ChevronUp className="w-3 h-3" />
                          ) : header.column.getIsSorted() === 'desc' ? (
                            <ChevronDown className="w-3 h-3" />
                          ) : (
                            <ChevronsUpDown className="w-3 h-3" />
                          )}
                        </span>
                      )}
                    </div>
                  </th>
                ))}
              </tr>
            ))}
          </thead>
          <tbody className="divide-y divide-gray-100 dark:divide-slate-700">
            {table.getRowModel().rows.length === 0 ? (
              <tr>
                <td
                  colSpan={columns.length}
                  className="px-4 py-8 text-center text-gray-400 dark:text-gray-500"
                >
                  No records found
                </td>
              </tr>
            ) : (
              table.getRowModel().rows.map((row, i) => (
                <tr
                  key={row.id}
                  className={`hover:bg-orange-50 dark:hover:bg-slate-700/50 transition ${
                    i % 2 === 0 ? 'bg-white dark:bg-slate-800' : 'bg-gray-50/50 dark:bg-slate-800/60'
                  }`}
                >
                  {row.getVisibleCells().map((cell) => (
                    <td key={cell.id} className="px-4 py-3 text-gray-700 dark:text-gray-300">
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Bottom controls — info + pagination (DataTables-style) */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <p className="text-sm text-gray-500 dark:text-gray-400">
          Showing {pageStart} to {pageEnd} of {totalRows} entries
          {totalRows !== data.length && ` (filtered from ${data.length} total)`}
        </p>

        {pageCount > 1 && (
          <div className="flex items-center gap-1">
            <button
              onClick={() => table.previousPage()}
              disabled={!table.getCanPreviousPage()}
              className="px-3 py-1.5 text-sm rounded-lg border border-gray-200 dark:border-slate-600 bg-white dark:bg-slate-800 text-gray-700 dark:text-gray-300 hover:bg-[#ef9454] hover:text-white hover:border-[#ef9454] disabled:opacity-50 disabled:hover:bg-white disabled:hover:text-gray-700 disabled:hover:border-gray-200 transition flex items-center gap-1"
            >
              <ChevronLeft className="w-3.5 h-3.5" /> Previous
            </button>
            {pageNumbers.map((p, idx) =>
              p === '...' ? (
                <span key={`e${idx}`} className="px-2 text-gray-400">…</span>
              ) : (
                <button
                  key={p}
                  onClick={() => table.setPageIndex(p)}
                  className={`min-w-[36px] px-2 py-1.5 text-sm rounded-lg border transition ${
                    p === currentPage
                      ? 'bg-[#ef9454] text-white border-[#ef9454]'
                      : 'bg-white dark:bg-slate-800 border-gray-200 dark:border-slate-600 text-gray-700 dark:text-gray-300 hover:bg-[#ef9454] hover:text-white hover:border-[#ef9454]'
                  }`}
                >
                  {p + 1}
                </button>
              )
            )}
            <button
              onClick={() => table.nextPage()}
              disabled={!table.getCanNextPage()}
              className="px-3 py-1.5 text-sm rounded-lg border border-gray-200 dark:border-slate-600 bg-white dark:bg-slate-800 text-gray-700 dark:text-gray-300 hover:bg-[#ef9454] hover:text-white hover:border-[#ef9454] disabled:opacity-50 disabled:hover:bg-white disabled:hover:text-gray-700 disabled:hover:border-gray-200 transition flex items-center gap-1"
            >
              Next <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
