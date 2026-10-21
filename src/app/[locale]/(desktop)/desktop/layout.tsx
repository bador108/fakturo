import type { Metadata } from 'next'
import Image from 'next/image'
import { AppClerkProvider } from '@/components/auth/AppClerkProvider'

export const metadata: Metadata = { title: 'Fakturo pro Windows', robots: { index: false, follow: false }, referrer: 'no-referrer' }

export default function DesktopLayout({ children }: { children: React.ReactNode }) {
  return (
    <AppClerkProvider>
      <main className="min-h-dvh bg-[#fffcf6] flex flex-col items-center justify-center p-6">
        <Image src="/logo.png" alt="Fakturo" width={150} height={30} className="mb-10" priority />
        <div className="w-full max-w-md rounded-3xl border border-slate-200/70 bg-white p-8 shadow-sm">{children}</div>
      </main>
    </AppClerkProvider>
  )
}
