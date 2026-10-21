import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { isLocale } from '@/lib/countries'

export async function generateMetadata({ params: paramsPromise }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const params = await paramsPromise
  const t = await getTranslations({ locale: isLocale(params.locale) ? params.locale : 'cs', namespace: 'auth' })
  return { title: `${t('signUpTitle')} – Fakturo`, robots: { index: false, follow: true } }
}

export default function SignUpLayout({ children }: { children: React.ReactNode }) {
  return children
}
