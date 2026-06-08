import Link from 'next/link'

export default function NotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-slate-900">
      <div className="text-center">
        <h1 className="text-6xl font-bold text-[#ef9454] mb-4">404</h1>
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Page Not Found</h2>
        <p className="text-gray-500 dark:text-gray-400 mb-6">The page you&apos;re looking for doesn&apos;t exist.</p>
        <Link href="/dashboard" className="px-5 py-2.5 bg-[#ef9454] text-white font-semibold rounded-xl hover:bg-[#d97f3e] transition">
          Back to Dashboard
        </Link>
      </div>
    </div>
  )
}
