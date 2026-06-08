'use client'

import { useState, useTransition } from 'react'
import { type ColumnDef } from '@tanstack/react-table'
import DataTable from '@/components/ui/DataTable'
import ConfirmDialog from '@/components/ui/ConfirmDialog'
import { EditButton, ToggleButton, RemoveButton } from '@/components/ui/ActionButtons'
import { Toast, useToast } from '@/components/ui/Toast'
import { activateProduct, deactivateProduct, deleteProduct } from '@/app/actions/products'
import { formatDDMMYYYY } from '@/lib/utils'

type Product = {
  id: number
  name: string
  labour_lines: string[]
  miscellaneous: number
  margin: number
  is_active: number
  createdAt: string | null
}

export default function ProductsTable({ products }: { products: Product[] }) {
  const [confirmState, setConfirmState] = useState<{ action: 'delete' | 'toggle'; id: number; isActive?: number } | null>(null)
  const [, startTransition] = useTransition()
  const { toast, showToast, clearToast } = useToast()

  const handleAction = () => {
    if (!confirmState) return
    startTransition(async () => {
      if (confirmState.action === 'delete') { await deleteProduct(confirmState.id); showToast('Product deleted') }
      else { confirmState.isActive === 1 ? await deactivateProduct(confirmState.id) : await activateProduct(confirmState.id); showToast('Status updated') }
      setConfirmState(null)
    })
  }

  // Columns match PHP products.php exactly:
  //   Sr No | NAME | ALL LABOUR CHARGES | MISCELLANEOUS CHARGES | MARGIN | DATE | ACTION
  const columns: ColumnDef<Product>[] = [
    { id: 'srno', header: 'Sr No', cell: ({ row }) => row.index + 1, enableSorting: false },
    { accessorKey: 'name', header: 'Name', cell: ({ getValue }) => <span className="font-semibold uppercase">{(getValue() as string) || '-'}</span> },
    {
      accessorKey: 'labour_lines',
      header: 'All Labour Charges',
      enableSorting: false,
      cell: ({ getValue }) => {
        const lines = (getValue() as string[]) || []
        if (lines.length === 0) return <span className="text-gray-400">-</span>
        return (
          <div className="text-[#3874ff] text-sm leading-snug whitespace-pre">
            {lines.join('\n')}
          </div>
        )
      },
    },
    {
      accessorKey: 'miscellaneous',
      header: 'Miscellaneous Charges',
      cell: ({ getValue }) => `${Number(getValue()) || 0}%`,
    },
    {
      accessorKey: 'margin',
      header: 'Margin',
      cell: ({ getValue }) => `${Number(getValue()) || 0}%`,
    },
    {
      accessorKey: 'createdAt',
      header: 'Date',
      cell: ({ getValue }) => <span className="text-gray-500 text-xs whitespace-nowrap">{formatDDMMYYYY(getValue() as string | null)}</span>,
    },
    {
      id: 'actions', header: 'Action', enableSorting: false,
      cell: ({ row }) => (
        <div className="flex items-center gap-1.5">
          <EditButton href={`/master/products/${row.original.id}/edit`} tooltip="Edit product template" />
          <ToggleButton
            isActive={row.original.is_active === 1}
            onClick={() => setConfirmState({ action: 'toggle', id: row.original.id, isActive: row.original.is_active })}
          />
          <RemoveButton onClick={() => setConfirmState({ action: 'delete', id: row.original.id })} />
        </div>
      ),
    },
  ]

  return (
    <>
      {toast && <Toast message={toast.message} type={toast.type} onClose={clearToast} />}
      <DataTable data={products} columns={columns} searchPlaceholder="Search products..." exportName="Products" />
      <ConfirmDialog isOpen={!!confirmState} title={confirmState?.action === 'delete' ? 'Delete Product' : 'Toggle Status'} message={confirmState?.action === 'delete' ? 'Delete this product template?' : 'Change status of this product?'} onConfirm={handleAction} onCancel={() => setConfirmState(null)} danger={confirmState?.action === 'delete'} />
    </>
  )
}
