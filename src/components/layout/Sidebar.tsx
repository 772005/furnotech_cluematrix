'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  Monitor,
  Layers,
  ShoppingBag,
  Archive,
  Package,
  Boxes,
  X,
} from 'lucide-react'
import { cn } from '@/lib/utils'

interface NavItem {
  label: string
  href: string
  icon: React.ElementType
  hint: string
}

interface NavSection {
  section: string
  items: NavItem[]
}

const navSections: NavSection[] = [
  {
    section: 'Home',
    items: [
      { label: 'Dashboard', href: '/dashboard', icon: Monitor, hint: 'Overview & quick add custom product' },
    ],
  },
  {
    section: 'Master',
    items: [
      { label: 'Material', href: '/master/material', icon: Layers, hint: 'Manage raw materials & foam stock' },
      { label: 'Taxes', href: '/master/taxes', icon: ShoppingBag, hint: 'Configure GST & tax rates' },
      { label: 'Density', href: '/master/density', icon: Archive, hint: 'Foam density catalogue & per-cu-in pricing' },
      { label: 'Products', href: '/master/products', icon: Package, hint: 'Product templates with labour charges' },
    ],
  },
  {
    section: 'Custom',
    items: [
      { label: 'Customize Products', href: '/custom-products', icon: Boxes, hint: 'Quotations: build, edit, print invoices' },
    ],
  },
]

interface SidebarProps {
  isOpen: boolean
  onClose: () => void
}

export default function Sidebar({ isOpen, onClose }: SidebarProps) {
  const pathname = usePathname()

  const isActive = (href: string) => {
    if (href === '/dashboard') return pathname === '/dashboard'
    return pathname.startsWith(href)
  }

  return (
    <>
      {/* Mobile overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={onClose}
        />
      )}

      {/* Sidebar — Phoenix navbar-vertical style */}
      <aside
        className={cn(
          'fixed top-0 left-0 h-full w-64 z-50 flex flex-col shadow-xl',
          'bg-white dark:bg-slate-800 border-r border-gray-200 dark:border-slate-700',
          'transition-transform duration-300',
          'lg:translate-x-0 lg:relative lg:z-auto lg:shadow-none',
          isOpen ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        {/* Logo area — FurnoTech logo with tagline (matches Phoenix navbar-logo) */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200 dark:border-slate-700">
          <div className="flex flex-col">
            <span className="text-xl font-extrabold tracking-tight">
              <span className="text-[#ef9454]">Furno</span>
              <span className="text-[#1e3a8a] dark:text-blue-300">Tech</span>
            </span>
            <span className="text-[8px] font-bold uppercase tracking-widest text-gray-400 dark:text-gray-500 mt-0.5">
              The Furniture that defines you
            </span>
          </div>
          <button
            onClick={onClose}
            className="lg:hidden p-1 rounded hover:bg-gray-100 dark:hover:bg-slate-700"
          >
            <X className="w-5 h-5 text-gray-500 dark:text-gray-400" />
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
          {navSections.map((section) => (
            <div key={section.section}>
              {/* Phoenix-style label + horizontal line */}
              <p className="px-3 mb-1 text-[11px] font-semibold uppercase tracking-wider text-gray-400 dark:text-gray-500">
                {section.section}
              </p>
              <hr className="mx-3 mb-2 border-t border-gray-200 dark:border-slate-700" />
              <div className="space-y-0.5">
                {section.items.map((item) => {
                  const Icon = item.icon
                  const active = isActive(item.href)
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={onClose}
                      title={item.hint}
                      className={cn(
                        'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-150',
                        active
                          ? 'bg-[#ef9454] text-white shadow-sm'
                          : 'text-gray-700 dark:text-gray-300 hover:bg-[#ef9454] hover:text-white'
                      )}
                    >
                      <Icon className="w-4 h-4 flex-shrink-0" />
                      {item.label}
                    </Link>
                  )
                })}
              </div>
            </div>
          ))}
        </nav>
      </aside>
    </>
  )
}
