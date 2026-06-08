'use client'

export default function Error({ error, reset }: { error: Error; reset: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center min-h-64 text-center">
      <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-2">Something went wrong</h2>
      <p className="text-gray-500 dark:text-gray-400 text-sm mb-4">{error.message}</p>
      <button onClick={reset} className="px-4 py-2 bg-[#ef9454] text-white rounded-lg hover:bg-[#d97f3e] transition">
        Try again
      </button>
    </div>
  )
}
