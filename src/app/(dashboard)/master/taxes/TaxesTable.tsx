'use client'

import { useState, useTransition } from 'react'
import { type ColumnDef } from '@tanstack/react-table'
import DataTable from '@/components/ui/DataTable'
import ConfirmDialog from '@/components/ui/ConfirmDialog'
import { EditButton, ToggleButton, RemoveButton } from '@/components/ui/ActionButtons'
import { Toast, useToast } from '@/components/ui/Toast'
import { activateTax, deactivateTax, deleteTax } from '@/app/actions/taxes'
import { formatDDMMYYYY } from '@/lib/utils'

type Tax = {
  id: number
  name: string
  percentage: number
  is_active: number
  createdAt: string | null
}

export default function TaxesTable({ taxes }: { taxes: Tax[] }) {
  const [confirmState, setConfirmState] = useState<{ action: 'delete' | 'toggle'; id: number; isActive?: number } | null>(null)
  const [, startTransition] = useTransition()
  const { toast, showToast, clearToast } = useToast()

  const handleAction = () => {
    if (!confirmState) return
    startTransition(async () => {
      if (confirmState.action === 'delete') { await deleteTax(confirmState.id); showToast('Tax deleted') }
      else { confirmState.isActive === 1 ? await deactivateTax(confirmState.id) : await activateTax(confirmState.id); showToast('Status updated') }
      setConfirmState(null)
    })
  }

  // Columns match PHP taxes.php exactly: Sr No | NAME | PERCENTAGE | DATE | ACTION
  const columns: ColumnDef<Tax>[] = [
    { id: 'srno', header: 'Sr No', cell: ({ row }) => row.index + 1, enableSorting: false },
    { accessorKey: 'name', header: 'Name', cell: ({ getValue }) => <span className="font-semibold uppercase">{(getValue() as string) || '-'}</span> },
    { accessorKey: 'percentage', header: 'Percentage', cell: ({ getValue }) => `${Number(getValue())}%` },
    {
      accessorKey: 'createdAt',
      header: 'Date',
      cell: ({ getValue }) => <span className="text-gray-500 text-xs whitespace-nowrap">{formatDDMMYYYY(getValue() as string | null)}</span>,
    },
    {
      id: 'actions', header: 'Action', enableSorting: false,
      cell: ({ row }) => (
        <div className="flex items-center gap-1.5">
          <EditButton href={`/master/taxes/${row.original.id}/edit`} tooltip="Edit tax" />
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
      <DataTable data={taxes} columns={columns} searchPlaceholder="Search taxes..." exportName="Taxes" />
      <ConfirmDialog isOpen={!!confirmState} title={confirmState?.action === 'delete' ? 'Delete Tax' : 'Toggle Status'} message={confirmState?.action === 'delete' ? 'Delete this tax record?' : 'Change status of this tax?'} onConfirm={handleAction} onCancel={() => setConfirmState(null)} danger={confirmState?.action === 'delete'} />
    </>
  )
}
