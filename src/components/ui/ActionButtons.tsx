'use client'

/**
 * Phoenix-style filled rectangular action buttons used inside data tables.
 * Matches the PHP UI: black "Edit", blue "Active"/gray "Inactive", red "Remove".
 *
 * Mobile: only the icon shows (label hidden via `hidden sm:inline`).
 */

import Link from 'next/link'
import { Pencil, Power, Trash2, Eye } from 'lucide-react'
import Tooltip from './Tooltip'

const base = 'inline-flex items-center gap-1 px-2 sm:px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide rounded transition shadow-sm whitespace-nowrap'

export function EditButton({ href, label = 'Edit', tooltip = 'Edit record' }: { href: string; label?: string; tooltip?: string }) {
  return (
    <Tooltip text={tooltip}>
      <Link href={href} className={`${base} text-white bg-[#1f2937] hover:bg-black`}>
        <Pencil className="w-3 h-3" /> <span className="hidden sm:inline">{label}</span>
      </Link>
    </Tooltip>
  )
}

export function ToggleButton({
  isActive,
  onClick,
  tooltip,
}: {
  isActive: boolean
  onClick: () => void
  tooltip?: string
}) {
  const t = tooltip ?? (isActive ? 'Click to deactivate' : 'Click to activate')
  return (
    <Tooltip text={t}>
      <button
        onClick={onClick}
        className={`${base} text-white ${isActive ? 'bg-[#3874ff] hover:bg-[#2563eb]' : 'bg-gray-400 hover:bg-gray-500'}`}
      >
        <Power className="w-3 h-3" /> <span className="hidden sm:inline">{isActive ? 'Active' : 'Inactive'}</span>
      </button>
    </Tooltip>
  )
}

export function RemoveButton({ onClick, tooltip = 'Delete permanently' }: { onClick: () => void; tooltip?: string }) {
  return (
    <Tooltip text={tooltip}>
      <button onClick={onClick} className={`${base} text-white bg-[#ef4444] hover:bg-[#dc2626]`}>
        <Trash2 className="w-3 h-3" /> <span className="hidden sm:inline">Remove</span>
      </button>
    </Tooltip>
  )
}

export function ViewButton({ href, tooltip = 'View details' }: { href: string; tooltip?: string }) {
  return (
    <Tooltip text={tooltip}>
      <Link href={href} className={`${base} text-white bg-[#22c55e] hover:bg-[#16a34a]`}>
        <Eye className="w-3 h-3" /> <span className="hidden sm:inline">View</span>
      </Link>
    </Tooltip>
  )
}
