export default function Footer() {
  return (
    <footer className="py-3 px-4 border-t border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-center no-print flex-shrink-0">
      <p className="text-xs text-gray-500 dark:text-gray-400">
        ©{' '}{new Date().getFullYear()}{' '}
        <span className="font-semibold">
          <span className="text-[#ef9454]">Furno</span>
          <span className="text-[#1e3a8a] dark:text-blue-300">Tech</span>
        </span>
        {' '}— The Furniture that defines you. All rights reserved.
      </p>
    </footer>
  )
}
