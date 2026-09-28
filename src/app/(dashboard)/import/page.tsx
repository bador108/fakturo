import type { Metadata } from 'next'
import { ImportPageClient } from '@/components/import/ImportPageClient'

export const metadata: Metadata = { title: 'Převod dat – Fakturo' }

export default function ImportPage() {
  return <ImportPageClient />
}
