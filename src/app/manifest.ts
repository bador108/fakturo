import type { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/dashboard',
    name: 'Fakturo – fakturace pro OSVČ',
    short_name: 'Fakturo',
    description: 'Faktura za 30 vteřin, hlídání plateb a automatické upomínky. Fakturace pro OSVČ a freelancery.',
    start_url: '/dashboard',
    scope: '/',
    display: 'standalone',
    // Barvy shodné s horní lištou appky, ať úvodní obrazovka i titulek okna splynou s obsahem.
    background_color: '#fffcf6',
    theme_color: '#fffcf6',
    lang: 'cs',
    dir: 'ltr',
    categories: ['business', 'finance', 'productivity'],
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icons/icon-maskable-192.png', sizes: '192x192', type: 'image/png', purpose: 'maskable' },
      { src: '/icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
    // Dlouhé podržení ikony (Android) / pravé tlačítko (desktop) nabídne rovnou tyhle akce.
    shortcuts: [
      { name: 'Nová faktura', short_name: 'Nová faktura', url: '/invoices/new', icons: [{ src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' }] },
      { name: 'Faktury', url: '/invoices', icons: [{ src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' }] },
      { name: 'Výdaje', url: '/expenses', icons: [{ src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' }] },
    ],
  }
}
