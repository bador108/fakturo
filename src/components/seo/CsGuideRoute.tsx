import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { setRequestLocale } from 'next-intl/server'
import { OG_IMAGE } from '@/i18n/seo'
import { CsGuidePage } from '@/components/seo/CsGuidePage'
import { getPrechodPage } from '@/lib/seo/prechod-pages'

export function prechodMetadata(slug: string): Metadata {
  const page = getPrechodPage(slug)
  if (!page) return {}
  const url = `https://fakturo.online${page.slug}`
  return {
    title: page.title,
    description: page.description,
    alternates: { canonical: url },
    openGraph: {
      title: page.h1,
      description: page.description,
      url,
      type: 'website',
      locale: 'cs_CZ',
      siteName: 'Fakturo',
      images: [OG_IMAGE],
    },
  }
}

export async function PrechodRoute({ locale, slug }: { locale: string; slug: string }) {
  if (locale !== 'cs') notFound()
  setRequestLocale(locale)
  const page = getPrechodPage(slug)
  if (!page) notFound()
  return <CsGuidePage page={page} />
}
