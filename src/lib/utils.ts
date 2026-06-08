import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatCurrency(amount: number | string): string {
  const num = typeof amount === 'string' ? parseFloat(amount) : amount
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
  }).format(num)
}

export function formatDate(date: Date | string | null): string {
  if (!date) return ''
  const d = typeof date === 'string' ? new Date(date) : date
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' })
}

/**
 * Format a stored MySQL timestamp as DD-MM-YYYY using its UTC components.
 *
 * Why UTC?  PHP uses date('d-m-Y', strtotime($timestamp)) which ignores the
 * timezone shift baked into Prisma's Date object — it just renders whatever
 * date string MySQL returned. Mimic that by ignoring the local-time shift,
 * so 26-04-2026 in our UI lines up with 25-04-2026 in the PHP UI when the
 * record was saved late evening IST.
 */
export function formatDDMMYYYY(input: Date | string | null | undefined): string {
  if (!input) return '-'
  const d = typeof input === 'string' ? new Date(input) : input
  if (isNaN(d.getTime())) return '-'
  const dd = String(d.getUTCDate()).padStart(2, '0')
  const mm = String(d.getUTCMonth() + 1).padStart(2, '0')
  const yy = d.getUTCFullYear()
  return `${dd}-${mm}-${yy}`
}
