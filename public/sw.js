/* Fakturo service worker — instalace appky a offline stránka.
 *
 * Záměrně konzervativní: stránky s daty (dashboard, faktury…) se nikdy neukládají do cache,
 * jdou vždy ze sítě, aby nikdo neviděl zastaralé nebo cizí údaje. Do cache jdou jen statické
 * soubory Next.js (mají v názvu hash, nemění se) a offline stránka pro výpadek připojení.
 */
const VERSION = 'fakturo-v1'
const STATIC_CACHE = `${VERSION}-static`
const OFFLINE_URL = '/offline.html'
const PRECACHE = [OFFLINE_URL, '/icons/icon-192.png']

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(STATIC_CACHE).then(cache => cache.addAll(PRECACHE)).then(() => self.skipWaiting()),
  )
})

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys()
    await Promise.all(keys.filter(k => !k.startsWith(VERSION)).map(k => caches.delete(k)))
    if (self.registration.navigationPreload) await self.registration.navigationPreload.enable()
    await self.clients.claim()
  })())
})

self.addEventListener('fetch', event => {
  const { request } = event
  if (request.method !== 'GET') return
  const url = new URL(request.url)
  if (url.origin !== self.location.origin) return

  // Stránky: vždy ze sítě, bez sítě offline stránka.
  if (request.mode === 'navigate') {
    event.respondWith((async () => {
      try {
        const preloaded = await event.preloadResponse
        return preloaded || (await fetch(request))
      } catch {
        const cache = await caches.open(STATIC_CACHE)
        return (await cache.match(OFFLINE_URL)) || Response.error()
      }
    })())
    return
  }

  // Statické soubory Next.js a ikony: z cache, jinak ze sítě a uložit.
  if (url.pathname.startsWith('/_next/static/') || url.pathname.startsWith('/icons/')) {
    event.respondWith((async () => {
      const cache = await caches.open(STATIC_CACHE)
      const cached = await cache.match(request)
      if (cached) return cached
      const response = await fetch(request)
      if (response.ok) cache.put(request, response.clone())
      return response
    })())
  }
  // Všechno ostatní (API, data, přihlášení) jde normálně přes síť bez zásahu.
})
