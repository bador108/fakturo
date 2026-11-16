import { clerkMiddleware, createRouteMatcher } from '@clerk/nextjs/server'
import { NextResponse, type NextFetchEvent, type NextRequest } from 'next/server'
import createIntlMiddleware from 'next-intl/middleware'
import { routing } from '@/i18n/routing'
import { COUNTRIES, COUNTRY_COOKIE, LOCALE_COOKIE, DEFAULT_LOCALE, LOCALES, isCountryCode, isLocale } from '@/lib/countries'
import { LANDING_LOCALES, LANDING_SLUGS } from '@/lib/seo/landing-routes'
import { consolidationDestination } from '@/lib/seo/consolidations'
import { safeAuthReturnTo } from '@/lib/auth/return-to'

const intl = createIntlMiddleware(routing)

// Injected from post filenames during the build, without bundling article text
// into middleware. Outside Next's bundler, keep existing routing as a fallback.
declare const __FAKTURO_BLOG_SLUGS__: readonly string[]
const blogSlugs = typeof __FAKTURO_BLOG_SLUGS__ === 'undefined' ? null : new Set(__FAKTURO_BLOG_SLUGS__)

function isUnknownBlogPost(pathname: string): boolean {
  const match = /^\/blog\/([^/]+)\/?$/.exec(pathname)
  if (!match || !blogSlugs) return false
  try {
    return !blogSlugs.has(decodeURIComponent(match[1]))
  } catch {
    return true
  }
}

// Stránky appky jsou pod jazykem (/dashboard, /en/dashboard) — matcher musí brát obojí.
const L = `/:locale(${LOCALES.join('|')})`
const appPaths = ['/dashboard', '/invoices', '/clients', '/expenses', '/dane', '/finance', '/recurring', '/settings', '/zpravy', '/import', '/checkout']
const authPaths = ['/sign-in', '/sign-up']
const isDesktopPage = createRouteMatcher(['/desktop/(.*)', `${L}/desktop/(.*)`])
const isProtectedPage = createRouteMatcher(appPaths.flatMap(p => [`${p}(.*)`, `${L}${p}(.*)`]))
const isAuthPage = createRouteMatcher(authPaths.flatMap(p => [`${p}(.*)`, `${L}${p}(.*)`]))

const isPublicApi = createRouteMatcher([
  '/api/desktop/status',
  '/api/pdf/public/(.*)',
  '/api/inbound/(.*)',
  '/api/cron/(.*)',
  '/api/contact(.*)',
  '/api/clerk(.*)',
  '/api/stripe/webhook(.*)',
  '/api/ares(.*)',
  '/api/vies(.*)',
  '/api/assistant/chat',
  '/api/assistant/session',
  '/api/pdf/generate(.*)',
  '/api/cnb-rates(.*)',
  // exporty stahuje i účetní přes odkaz (?ucetni=token) — přihlášení / token si ověřují samy
  '/api/export/csv(.*)',
  '/api/export/pohoda(.*)',
  '/api/export/accounting(.*)',
])

function localeOf(pathname: string): string | null {
  const seg = pathname.split('/')[1]
  return (LOCALES as readonly string[]).includes(seg) ? seg : null
}

function preserveEncodedClientPath(req: NextRequest, res: NextResponse, barePath: string): void {
  if (!barePath.includes('%25') || !/^\/clients\/[^/]+\/?$/.test(barePath)) return
  try { decodeURIComponent(barePath) } catch { return }
  const header = res.headers.has('x-middleware-rewrite') ? 'x-middleware-rewrite' : 'location'
  const destination = res.headers.get(header)
  if (!destination) return
  const target = new URL(destination)
  const targetLocale = localeOf(target.pathname)
  const targetBarePath = targetLocale ? target.pathname.slice(targetLocale.length + 1) : target.pathname
  if (target.origin !== req.nextUrl.origin || !/^\/clients\/[^/]+\/?$/.test(targetBarePath)) return
  if (header === 'x-middleware-rewrite' && !targetLocale) return
  // next-intl decodes %25 before constructing its rewrite or redirect. A client's
  // literal % then becomes an invalid escape (or decodes twice in the page).
  // Keep this one segment encoded until Next.js resolves the route parameter.
  target.pathname = targetLocale ? `/${targetLocale}${barePath}` : barePath
  res.headers.set(header, target.toString())
}

// Jazyk podle vybrané země + next-intl. Společné pro veřejný web i appku.
function localize(req: NextRequest): NextResponse {
  const SEO_CRAWLER_UA = /Googlebot|bingbot|GPTBot|PerplexityBot|ClaudeBot|Google-Extended|SeznamBot/i
  const { pathname } = req.nextUrl
  const pageLocale = localeOf(pathname)
  const isSeoCrawler = SEO_CRAWLER_UA.test(req.headers.get('user-agent') ?? '')
  const barePath = pageLocale ? pathname.slice(pageLocale.length + 1) || '/' : pathname
  // Preference jazyka čteme před sloučením, ať /faktura-online-zdarma s cookie en skončí jedním skokem na /en/faktura-online-zdarma.
  const country = req.cookies.get(COUNTRY_COOKIE)?.value
  const savedLocale = req.cookies.get(LOCALE_COOKIE)?.value
  const wanted = isLocale(savedLocale) ? savedLocale : isCountryCode(country) ? COUNTRIES[country].locale : null
  const consolidated = consolidationDestination(pathname, { wantedLocale: wanted, isCrawler: isSeoCrawler })
  if (consolidated) {
    const url = req.nextUrl.clone()
    url.pathname = consolidated
    return NextResponse.redirect(url, 301)
  }
  // Čeština je bez prefixu. /cs a /cs/cenik musí jít trvale na / a /cenik, ne dočasně (307).
  if (pageLocale === DEFAULT_LOCALE) {
    const url = req.nextUrl.clone()
    url.pathname = barePath
    return NextResponse.redirect(url, 308)
  }
  const czechGuide = barePath === '/blog' || barePath.startsWith('/blog/') || barePath === '/kalkulacka-dph' || barePath === '/jak-pisu-navody'
  const landing = LANDING_SLUGS.some(slug => barePath === `/${slug}`)
  // Český blog nemá překlady. Nové vstupní stránky existují jen česky a anglicky.
  // Přepnutí země nesmí poslat návštěvníka na neexistující jazykovou verzi.
  // Tyto jazykové verze neexistují nikdy, proto trvalé přesměrování i pro crawlery (místo 404).
  if (czechGuide && pageLocale && pageLocale !== DEFAULT_LOCALE) {
    const url = req.nextUrl.clone()
    url.pathname = barePath
    return NextResponse.redirect(url, 301)
  }
  if (landing && pageLocale && !LANDING_LOCALES.some(locale => locale === pageLocale)) {
    const url = req.nextUrl.clone()
    url.pathname = `/en${barePath}`
    return NextResponse.redirect(url, 301)
  }
  // An unknown slug still matches blog/[slug], whose late notFound() can stream
  // HTTP 200. Dispatch it to the existing response-only 404 before rendering.
  // Foreign-language blog URLs above retain their Czech canonical redirect.
  if (isUnknownBlogPost(barePath)) {
    const url = req.nextUrl.clone()
    url.pathname = `/${DEFAULT_LOCALE}/__missing-blog-post`
    url.search = ''
    return NextResponse.rewrite(url)
  }
  // Explicitně zvolený jazyk má přednost před výchozím jazykem země.
  // Odkazy na faktury (/f/…) necháváme, jak jsou: otevírá je klient dodavatele, ne on sám.
  // Bots must see the requested public URL, regardless of visitor preference cookies.
  // People get at most one redirect: only URLs without a locale prefix are prefixed
  // (an already prefixed /en/… must never become /en/en/…). Czech guides and /f/ stay.
  if (!isSeoCrawler && wanted && !pageLocale && !czechGuide && !pathname.startsWith('/f/')) {
    if (wanted !== DEFAULT_LOCALE && (!landing || LANDING_LOCALES.some(locale => locale === wanted))) {
      const url = req.nextUrl.clone()
      url.pathname = `/${wanted}${pathname === '/' ? '' : pathname}`
      return NextResponse.redirect(url)
    }
  }

  const res = intl(req)
  preserveEncodedClientPath(req, res, barePath)
  // Země podle IP (Vercel) — výběr země ji při první návštěvě nabídne jako první.
  const geo = req.headers.get('x-vercel-ip-country')
  if (geo && !country) res.cookies.set('fakturo_geo', geo, { path: '/', maxAge: 60 * 60 * 24, sameSite: 'lax' })
  return res
}

// Clerk jen tam, kde je potřeba (appka, přihlášení, API) — veřejný web se tak načítá bez jeho handshaku.
const withClerk = clerkMiddleware(async (auth, req) => {
  const { pathname } = req.nextUrl

  if (pathname.startsWith('/api') || pathname.startsWith('/trpc')) {
    if (!isPublicApi(req)) await auth.protect()
    return
  }

  // Logged-in user visiting sign-in/sign-up → redirect to dashboard
  if (isAuthPage(req)) {
    const { userId } = await auth()
    if (userId) {
      const pathLocale = localeOf(pathname)
      const target = safeAuthReturnTo(req.nextUrl.searchParams.get('returnTo'))
      return NextResponse.redirect(new URL(pathLocale ? `/${pathLocale}${target}` : target, req.url))
    }
  }

  // Nepřihlášeného vždy přesměrovat na přihlášení v jeho jazyce. auth.protect() vracel u požadavků,
  // které nechtějí HTML (Accept */*, RSC), 404 stránku, kterou pak CDN servírovalo z cache.
  if (isProtectedPage(req) || /\/(?:desktop\/connect)$/.test(pathname)) {
    const { userId } = await auth()
    if (!userId) {
      const pathLocale = localeOf(pathname)
      const signIn = new URL(pathLocale ? `/${pathLocale}/sign-in` : '/sign-in', req.url)
      signIn.searchParams.set('redirect_url', req.url)
      const target = safeAuthReturnTo(`${pathname}${req.nextUrl.search}`)
      if (target !== '/dashboard') signIn.searchParams.set('returnTo', target)
      return NextResponse.redirect(signIn)
    }
  }
  return localize(req)
})

export default function middleware(req: NextRequest, ev: NextFetchEvent) {
  const { pathname } = req.nextUrl
  // Public, read-only campaign status; all other methods and API routes retain
  // their existing Clerk authorization boundary.
  if (pathname === '/api/promotions/pro-month' && req.method === 'GET') return NextResponse.next()
  // Machine monitor authenticates with its own secret in the route. It must still
  // diagnose Clerk outages; all other API routes retain the existing Clerk checks.
  if (pathname === '/api/health') return NextResponse.next()
  // Basic knowledge help works anonymously without a Clerk handshake. Authenticated
  // assistant requests still use verified Clerk middleware before account tools.
  if (['/api/assistant/chat', '/api/assistant/session'].includes(pathname) && !req.cookies.get('__session')?.value && !req.headers.get('authorization')) {
    return NextResponse.next()
  }
  const needsClerk = pathname.startsWith('/api') || pathname.startsWith('/trpc') || isProtectedPage(req) || isAuthPage(req) || isDesktopPage(req)
  // Neznámé adresy se nechrání — ať se ukáže skutečná 404 stránka, ne přesměrování na přihlášení.
  return needsClerk ? withClerk(req, ev) : localize(req)
}

export const config = {
  // _vercel = Vercel Web Analytics (/_vercel/insights/view), nemá co dělat v Clerku.
  matcher: ['/((?!.+\\.[\\w]+$|_next|_vercel).*)', '/', '/(api|trpc)(.*)', '/clients/:path*', '/:locale(cs|en|de|fr|es|it|pl|nl|pt|sk)/clients/:path*', '/blog/:slug', '/:locale(cs|en|de|fr|es|it|pl|nl|pt|sk)/blog/:slug'],
}
