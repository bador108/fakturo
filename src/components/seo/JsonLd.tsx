import { organizationJsonLd } from '@/lib/seo/product'

// Strukturovaná data (schema.org) pro vyhledávače a AI odpovědi. `<` escapujeme, aby text
// nemohl ukončit <script> a vložit do stránky vlastní HTML.

export function JsonLd({ data }: { data: object }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }}
    />
  )
}

const BASE = 'https://fakturo.online'

function breadcrumbUrl(path: string) {
  if (!path || path === '/') return BASE
  return `${BASE}${path}`
}

export function breadcrumbs(items: { name: string; path: string }[], homePath = '/') {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [{ name: 'Fakturo', path: homePath }, ...items].map((item, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: item.name,
      item: breadcrumbUrl(item.path),
    })),
  }
}

export function faqPage(items: [string, string][]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: items.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
  }
}

export function howTo(name: string, description: string, steps: { name: string; text: string; image?: string[] }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'HowTo',
    name,
    description,
    step: steps.map((step, i) => ({
      '@type': 'HowToStep',
      position: i + 1,
      name: step.name,
      text: step.text,
      ...(step.image?.length ? { image: step.image.map(src => (src.startsWith('http') ? src : `${BASE}${src}`)) } : {}),
    })),
  }
}

// Stránka „O nás“ popisuje provozovatele, proto nese celou entitu Organization (stejné @id jako homepage).
// Samotný odkaz { '@id' } by Google na této stránce nedohledal.
export function aboutPage(name: string, description: string, url: string) {
  return {
    '@context': 'https://schema.org',
    '@type': 'AboutPage',
    name,
    description,
    url: url.startsWith('http') ? url : `${BASE}${url}`,
    mainEntity: organizationJsonLd(),
  }
}

export function contactPage(name: string, description: string, url: string, email = 'support@fakturo.online') {
  return {
    '@context': 'https://schema.org',
    '@type': 'ContactPage',
    name,
    description,
    url: url.startsWith('http') ? url : `${BASE}${url}`,
    mainEntity: {
      ...organizationJsonLd(),
      contactPoint: {
        '@type': 'ContactPoint',
        contactType: 'customer support',
        email,
        availableLanguage: ['cs', 'en'],
      },
    },
  }
}
