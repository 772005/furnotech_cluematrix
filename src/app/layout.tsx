import type { Metadata } from 'next'
import './globals.css'
import SessionProvider from '@/components/providers/SessionProvider'

export const metadata: Metadata = {
  title: { default: 'FurnoTech Admin', template: '%s | FurnoTech' },
  description: 'FurnoTech Custom Furniture Pricing & Quotation Tool',
  icons: { icon: '/images/FURNO.ico' },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body suppressHydrationWarning>
        <SessionProvider>{children}</SessionProvider>
      </body>
    </html>
  )
}
