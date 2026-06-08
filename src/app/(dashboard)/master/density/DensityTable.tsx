'use client'

import { useState, useTransition } from 'react'
import { type ColumnDef } from '@tanstack/react-table'
import DataTable from '@/components/ui/DataTable'
import ConfirmDialog from '@/components/ui/ConfirmDialog'
import { EditButton, ToggleButton, RemoveButton } from '@/components/ui/ActionButtons'
import { Toast, useToast } from '@/components/ui/Toast'
import { activateDensity, deactivateDensity, deleteDensity } from '@/app/actions/density'
import { formatCurrency, formatDDMMYYYY } from '@/lib/utils'

type Density = {
  id: number
  name: string
  price: number
  is_active: number
  createdAt: string | null
}

export default function DensityTable({ densities }: { densities: Density[] }) {
  const [confirmState, setConfirmState] = useState<{ action: 'delete' | 'toggle'; id: number; isActive?: number } | null>(null)
  const [, startTransition] = useTransition()
  const { toast, showToast, clearToast } = useToast()

  const handleAction = () => {
    if (!confirmState) return
    startTransition(async () => {
      if (confirmState.action === 'delete') {
        await deleteDensity(confirmState.id)
        showToast('Density deleted')
      } else {
        confirmState.isActive === 1 ? await deactivateDensity(confirmState.id) : await activateDensity(confirmState.id)
        showToast('Status updated')
      }
      setConfirmState(null)
    })
  }

  // Columns match PHP density.php exactly: Sr No | NAME | PRICE | DATE | ACTION
  const columns: ColumnDef<Density>[] = [
    { id: 'srno', header: 'Sr No', cell: ({ row }) => row.index + 1, enableSorting: false },
    { accessorKey: 'name', header: 'Name', cell: ({ getValue }) => <span className="font-semibold uppercase">{(getValue() as string) || '-'}</span> },
    { accessorKey: 'price', header: 'Price', cell: ({ getValue }) => formatCurrency(Number(getValue())) },
    {
      accessorKey: 'createdAt',
      header: 'Date',
      cell: ({ getValue }) => <span className="text-gray-500 text-xs whitespace-nowrap">{formatDDMMYYYY(getValue() as string | null)}</span>,
    },
    {
      id: 'actions', header: 'Action', enableSorting: false,
      cell: ({ row }) => (
        <div className="flex items-center gap-1.5">
          <EditButton href={`/master/density/${row.original.id}/edit`} tooltip="Edit density (cascades to linked foam materials)" />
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
      <DataTable data={densities} columns={columns} searchPlaceholder="Search densities..." exportName="Density" />
      <ConfirmDialog isOpen={!!confirmState} title={confirmState?.action === 'delete' ? 'Delete Density' : 'Toggle Status'} message={confirmState?.action === 'delete' ? 'Delete this density record?' : 'Change status of this density?'} onConfirm={handleAction} onCancel={() => setConfirmState(null)} danger={confirmState?.action === 'delete'} />
    </>
  )
}
