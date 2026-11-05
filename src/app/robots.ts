import type { MetadataRoute } from 'next'

import { LOCALES } from '@/lib/countries'

// Appka a přihlášení jsou pod jazykem (/dashboard i /en/dashboard) — blokujeme obě varianty.
const PRIVATE_PATHS = ['/dashboard', '/invoices', '/clients', '/expenses', '/dane', '/finance', '/recurring', '/settings', '/zpravy', '/import', '/checkout', '/sign-in', '/sign-up']

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: [
        ...PRIVATE_PATHS,
        ...LOCALES.flatMap(locale => PRIVATE_PATHS.map(path => `/${locale}${path}`)),
        '/api/',
      ],
    },
    sitemap: 'https://fakturo.online/sitemap.xml',
  }
}
