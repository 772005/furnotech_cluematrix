'use client'

import { useState, useTransition } from 'react'
import { type ColumnDef } from '@tanstack/react-table'
import DataTable from '@/components/ui/DataTable'
import Badge from '@/components/ui/Badge'
import ConfirmDialog from '@/components/ui/ConfirmDialog'
import { EditButton, ToggleButton, RemoveButton } from '@/components/ui/ActionButtons'
import { Toast, useToast } from '@/components/ui/Toast'
import { activateMaterial, deactivateMaterial, deleteMaterial } from '@/app/actions/material'
import { formatCurrency, formatDDMMYYYY } from '@/lib/utils'

type Material = {
  id: number
  name: string
  type: string | null
  unit: string | null
  size: string | null
  price: number
  is_foam: number
  is_active: number
  densityName: string | null
  createdAt: string | null
}

export default function MaterialTable({ materials }: { materials: Material[] }) {
  const [confirmState, setConfirmState] = useState<{ action: 'delete' | 'toggle'; id: number; isActive?: number } | null>(null)
  const [, startTransition] = useTransition()
  const { toast, showToast, clearToast } = useToast()

  const handleAction = () => {
    if (!confirmState) return
    startTransition(async () => {
      if (confirmState.action === 'delete') {
        await deleteMaterial(confirmState.id)
        showToast('Material deleted successfully')
      } else {
        if (confirmState.isActive === 1) {
          await deactivateMaterial(confirmState.id)
          showToast('Material deactivated')
        } else {
          await activateMaterial(confirmState.id)
          showToast('Material activated')
        }
      }
      setConfirmState(null)
    })
  }

  // Column order + field mapping matches the PHP material.php exactly:
  // The "NAME" header actually displays the `type` field, and the "CATEGORY"
  // header displays the `name` field. (Yes — the PHP author swapped the labels.)
  const columns: ColumnDef<Material>[] = [
    { id: 'srno', header: 'Sr No', cell: ({ row }) => row.index + 1, enableSorting: false },
    { accessorKey: 'type', header: 'Name', cell: ({ getValue }) => <span className="font-semibold uppercase">{(getValue() as string) || '-'}</span> },
    { accessorKey: 'size', header: 'Size', cell: ({ getValue }) => (getValue() as string) || '-' },
    { accessorKey: 'name', header: 'Category', cell: ({ getValue }) => <span className="whitespace-pre-line">{(getValue() as string) || '-'}</span> },
    { accessorKey: 'unit', header: 'Unit', cell: ({ getValue }) => (getValue() as string) || '-' },
    {
      accessorKey: 'densityName',
      header: 'Density',
      cell: ({ getValue }) => {
        const name = getValue() as string | null
        return name
          ? <span className="text-[#3874ff] font-semibold">{name}</span>
          : <span className="text-gray-400">None</span>
      },
    },
    {
      accessorKey: 'price',
      header: 'Price',
      cell: ({ getValue }) => formatCurrency(Number(getValue())),
    },
    {
      accessorKey: 'createdAt',
      header: 'Date',
      cell: ({ getValue }) => <span className="text-gray-500 text-xs whitespace-nowrap">{formatDDMMYYYY(getValue() as string | null)}</span>,
    },
    {
      id: 'actions',
      header: 'Action',
      enableSorting: false,
      cell: ({ row }) => (
        <div className="flex items-center gap-1.5">
          <EditButton href={`/master/material/${row.original.id}/edit`} tooltip="Edit material" />
          <ToggleButton
            isActive={row.original.is_active === 1}
            onClick={() => setConfirmState({ action: 'toggle', id: row.original.id, isActive: row.original.is_active })}
          />
          <RemoveButton onClick={() => setConfirmState({ action: 'delete', id: row.original.id })} tooltip="Delete material permanently" />
        </div>
      ),
    },
  ]

  return (
    <>
      {toast && <Toast message={toast.message} type={toast.type} onClose={clearToast} />}
      <DataTable data={materials} columns={columns} searchPlaceholder="Search materials..." exportName="Materials" />
      <ConfirmDialog
        isOpen={!!confirmState}
        title={confirmState?.action === 'delete' ? 'Delete Material' : 'Toggle Status'}
        message={
          confirmState?.action === 'delete'
            ? 'Are you sure you want to delete this material? This action cannot be undone.'
            : `Are you sure you want to ${confirmState?.isActive === 1 ? 'deactivate' : 'activate'} this material?`
        }
        onConfirm={handleAction}
        onCancel={() => setConfirmState(null)}
        confirmLabel={confirmState?.action === 'delete' ? 'Delete' : 'Confirm'}
        danger={confirmState?.action === 'delete'}
      />
    </>
  )
}
