'use client'

/**
 * Lightweight CSS-based tooltip wrapper.
 * Wrap any element to show a styled tooltip on hover/focus.
 *
 * Usage:
 *   <Tooltip text="Edit material">
 *     <button>...</button>
 *   </Tooltip>
 */
export default function Tooltip({
  text,
  children,
  position = 'top',
}: {
  text: string
  children: React.ReactNode
  position?: 'top' | 'bottom' | 'left' | 'right'
}) {
  const arrowMap = {
    top: 'left-1/2 top-full -translate-x-1/2 -mt-1 border-t-gray-900 border-x-transparent border-b-transparent border-x-4 border-t-4',
    bottom: 'left-1/2 bottom-full -translate-x-1/2 -mb-1 border-b-gray-900 border-x-transparent border-t-transparent border-x-4 border-b-4',
    left: 'top-1/2 left-full -translate-y-1/2 -ml-1 border-l-gray-900 border-y-transparent border-r-transparent border-y-4 border-l-4',
    right: 'top-1/2 right-full -translate-y-1/2 -mr-1 border-r-gray-900 border-y-transparent border-l-transparent border-y-4 border-r-4',
  }
  const tipMap = {
    top: 'bottom-full left-1/2 -translate-x-1/2 mb-1.5',
    bottom: 'top-full left-1/2 -translate-x-1/2 mt-1.5',
    left: 'right-full top-1/2 -translate-y-1/2 mr-1.5',
    right: 'left-full top-1/2 -translate-y-1/2 ml-1.5',
  }

  return (
    <span className="relative inline-flex group">
      {children}
      <span
        role="tooltip"
        className={`pointer-events-none absolute ${tipMap[position]} z-50 px-2 py-1 text-[11px] font-medium text-white bg-gray-900 dark:bg-slate-700 rounded-md whitespace-nowrap opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity duration-150 shadow-lg`}
      >
        {text}
        <span className={`absolute w-0 h-0 ${arrowMap[position]}`} aria-hidden="true" />
      </span>
    </span>
  )
}
