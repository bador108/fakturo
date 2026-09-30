import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { isLocale } from '@/lib/countries'

export async function generateMetadata({ params }: { params: { locale: string } }): Promise<Metadata> {
  const t = await getTranslations({ locale: isLocale(params.locale) ? params.locale : 'cs', namespace: 'auth' })
  return { title: `${t('signUpTitle')} – Fakturo`, robots: { index: false, follow: true } }
}

export default function SignUpLayout({ children }: { children: React.ReactNode }) {
  return children
}
