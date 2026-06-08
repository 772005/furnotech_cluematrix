'use client'

import { useState, useEffect, useRef } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { signOut } from 'next-auth/react'
import { Menu, Moon, Sun, ChevronDown, KeyRound, LogOut } from 'lucide-react'
import Tooltip from '@/components/ui/Tooltip'

interface NavbarProps {
  onMenuToggle: () => void
}

export default function Navbar({ onMenuToggle }: NavbarProps) {
  const [isDark, setIsDark] = useState(false)
  const [dropdownOpen, setDropdownOpen] = useState(false)
  const dropdownRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const stored = localStorage.getItem('furnotech-theme')
    if (stored === 'dark' || (!stored && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
      document.documentElement.classList.add('dark')
      setIsDark(true)
    }
  }, [])

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const toggleTheme = () => {
    const next = !isDark
    setIsDark(next)
    if (next) {
      document.documentElement.classList.add('dark')
      localStorage.setItem('furnotech-theme', 'dark')
    } else {
      document.documentElement.classList.remove('dark')
      localStorage.setItem('furnotech-theme', 'light')
    }
  }

  const handleSignOut = async () => {
    await signOut({ callbackUrl: '/login' })
  }

  return (
    <header className="h-14 bg-white dark:bg-slate-800 border-b border-gray-200 dark:border-slate-700 flex items-center justify-between px-4 z-30 no-print flex-shrink-0">
      <div className="flex items-center gap-3">
        {/* Hamburger - mobile */}
        <Tooltip text="Open menu" position="bottom">
          <button
            onClick={onMenuToggle}
            className="lg:hidden p-1.5 rounded hover:bg-gray-100 dark:hover:bg-slate-700 transition"
            aria-label="Toggle menu"
          >
            <Menu className="w-5 h-5 text-gray-600 dark:text-gray-400" />
          </button>
        </Tooltip>

        {/* Logo */}
        <Link href="/dashboard" className="flex items-center" title="Go to Dashboard">
          <Image
            src="/images/JWpanfn8KNnh.png"
            alt="FurnoTech"
            width={135}
            height={40}
            className="object-contain h-8 w-auto"
            onError={(e) => {
              const el = e.target as HTMLImageElement
              el.style.display = 'none'
              const fallback = document.createElement('span')
              fallback.className = 'text-lg font-bold text-[#ef9454]'
              fallback.textContent = 'FurnoTech'
              el.parentNode?.appendChild(fallback)
            }}
          />
        </Link>
      </div>

      <div className="flex items-center gap-2">
        {/* Theme toggle */}
        <Tooltip text={isDark ? 'Switch to light mode' : 'Switch to dark mode'} position="bottom">
          <button
            onClick={toggleTheme}
            className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-slate-700 transition"
            aria-label="Toggle theme"
          >
            {isDark ? (
              <Sun className="w-4 h-4 text-yellow-400" />
            ) : (
              <Moon className="w-4 h-4 text-gray-600" />
            )}
          </button>
        </Tooltip>

        {/* User dropdown */}
        <div className="relative" ref={dropdownRef}>
          <button
            onClick={() => setDropdownOpen(!dropdownOpen)}
            className="flex items-center gap-2 p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-slate-700 transition"
            title="Account menu"
          >
            <Image
              src="/images/YOv8cflYsSdA.png"
              alt="Admin"
              width={32}
              height={32}
              className="rounded-full object-cover"
              onError={(e) => {
                const el = e.target as HTMLImageElement
                el.src = 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><circle cx="20" cy="20" r="20" fill="%23ef9454"/><text x="50%" y="55%" text-anchor="middle" fill="white" font-size="16" font-family="sans-serif">A</text></svg>'
              }}
            />
            <span className="hidden sm:block text-sm font-medium text-gray-700 dark:text-gray-300">
              Admin FurnoTech
            </span>
            <ChevronDown className="w-3 h-3 text-gray-500" />
          </button>

          {dropdownOpen && (
            /* Phoenix card-style profile dropdown — avatar centered, name, then footer links */
            <div className="absolute right-0 mt-2 w-64 bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl shadow-xl z-50 overflow-hidden">
              {/* Avatar + name (card body) */}
              <div className="flex flex-col items-center pt-5 pb-3 px-4">
                <Image
                  src="/images/YOv8cflYsSdA.png"
                  alt="Admin"
                  width={64}
                  height={64}
                  className="rounded-full object-cover"
                />
                <h6 className="mt-2 text-base font-semibold text-gray-900 dark:text-white">Admin FurnoTech</h6>
              </div>

              {/* Change Password — card footer */}
              <div className="border-t border-gray-200 dark:border-slate-700">
                <Link
                  href="/change-password"
                  onClick={() => setDropdownOpen(false)}
                  className="flex items-center gap-2 px-4 py-2.5 text-sm text-gray-800 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-slate-700 transition"
                >
                  <KeyRound className="w-4 h-4" /> Change Password
                </Link>
              </div>

              {/* Sign out — card footer button (phoenix-secondary style) */}
              <div className="border-t border-gray-200 dark:border-slate-700 px-3 py-2">
                <button
                  onClick={handleSignOut}
                  className="w-full flex items-center justify-center gap-2 px-3 py-2 text-sm font-semibold rounded-lg border border-gray-300 dark:border-slate-600 text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-slate-700 transition"
                >
                  <LogOut className="w-4 h-4" /> Sign out
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}
