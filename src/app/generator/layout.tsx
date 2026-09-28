import type { Metadata } from 'next'
import { JsonLd, breadcrumbs } from '@/components/seo/JsonLd'

export const metadata: Metadata = {
  title: 'Generátor faktur zdarma bez registrace – Fakturo',
  description: 'Vystav fakturu online během pár minut a stáhni ji jako PDF. Bez registrace, s QR platbou a správným DPH. Pro OSVČ i firmy.',
  alternates: { canonical: '/generator' },
}

const generatorJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'WebApplication',
  name: 'Generátor faktur zdarma',
  url: 'https://fakturo.online/generator',
  applicationCategory: 'BusinessApplication',
  operatingSystem: 'Web',
  inLanguage: 'cs-CZ',
  isAccessibleForFree: true,
  description: 'Vystav fakturu online a stáhni ji jako PDF bez registrace. S QR platbou a DPH pro OSVČ i firmy.',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'CZK' },
  provider: { '@id': 'https://fakturo.online/#organization' },
}

export default function GeneratorLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <JsonLd data={generatorJsonLd} />
      <JsonLd data={breadcrumbs([{ name: 'Generátor faktur', path: '/generator' }])} />
      {children}
    </>
  )
}
