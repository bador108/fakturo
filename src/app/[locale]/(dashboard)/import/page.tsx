import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { ImportPageClient } from '@/components/import/ImportPageClient'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('importPage')
  return { title: `${t('metaTitle')} – Fakturo` }
}

export default function ImportPage() {
  return <ImportPageClient />
}
