'use client'

import { useState, useEffect } from 'react'
import Image from 'next/image'
import { useLocale, useTranslations } from 'next-intl'
import { Link, usePathname } from '@/i18n/navigation'
import { useSignedIn } from '@/lib/useSignedIn'
import { CountrySwitcher } from '@/components/i18n/CountrySwitcher'
import { cn } from '@/lib/utils'

// Stejné tokeny jako zbytek marketingu (viz page.tsx / PublicFooter) — appka
// vlastní bg-brand/ink/paper v tailwind.config je pro dashboard (skoro černá),
// sem nepatří.
const C = {
  surface: 'rgba(255,252,246,0.82)',
  pill: 'rgba(242,242,239,0.75)',
  chip: '#fffcf6',
  ink: '#0c0c0e',
  muted: '#6b7280',
  primary: '#15803d',
  border: 'rgba(220,215,200,0.7)',
}

const NAV_LINKS = [
  { id: 'funkce', href: '/funkce', label: 'features' },
  { id: 'generator', href: '/faktura-online-zdarma', label: 'generator' },
  { id: 'templates', href: '/blog/vzor-faktury', label: 'templates', csOnly: true },
  { id: 'guides', href: '/blog', label: 'guides', csOnly: true },
  { id: 'srovnani', href: '/#srovnani', label: 'compare', hideOnCompact: true },
  { id: 'cenik', href: '/cenik', label: 'pricing' },
  { id: 'faq', href: '/#faq', label: 'faq', hideOnCompact: true },
] as const

const MD_LABEL_CHARS = 46

export function SiteNav() {
  const t = useTranslations('nav')
  const tc = useTranslations('common')
  const locale = useLocale()
  // Srovnání s českými konkurenty je jen v české verzi webu.
  const links = NAV_LINKS.filter(l => (!('csOnly' in l && l.csOnly) || locale === 'cs') && (l.id !== 'srovnani' || locale === 'cs'))
  // Krátké překlady se vejdou do lišty už od md (malé okno na PC), dlouhé (es, pl…) až od lg — pod tím je druhý řádek.
  const fitsMd = [...links.map(l => t(l.label)), t('signIn'), t('signUp')].join('').length <= MD_LABEL_CHARS
  const pathname = usePathname()
  const isSignedIn = useSignedIn()
  const [scrolled, setScrolled] = useState(false)
  const [active, setActive] = useState<string | null>(null)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // Scroll-spy jede jen tam, kde sekce fakt jsou (homepage) — na podstránkách
  // observer nenajde nic a active zůstane null, což je v pořádku.
  useEffect(() => {
    if (pathname !== '/') { setActive(null); return }
    const els = links.filter(l => l.href.startsWith('/#')).map(l => document.getElementById(l.id)).filter((el): el is HTMLElement => !!el)
    if (!els.length) return
    const observer = new IntersectionObserver(
      entries => {
        const hit = entries.find(e => e.isIntersecting)
        if (hit) setActive(hit.target.id)
      },
      { rootMargin: '-40% 0px -50% 0px' },
    )
    els.forEach(el => observer.observe(el))
    return () => observer.disconnect()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname])

  const shadow = scrolled ? '0 8px 30px -14px rgba(20,23,17,0.5)' : '0 8px 30px -18px rgba(20,23,17,0.45)'
  // compact = druhý řádek na mobilu (menší písmo a okraje, ať se čeština vejde na jeden řádek);
  // v liště je písmo menší jen pod lg, aby se odkazy vešly i do malého okna
  const linkItems = (compact = false) => links.filter(l => !(compact && 'hideOnCompact' in l && l.hideOnCompact)).map(l => {
    const isCurrentPage = pathname === l.href
    const isActive = isCurrentPage || (pathname === '/' && active === l.id)
    return (
      <Link
        key={l.id}
        href={l.href}
        aria-current={isCurrentPage ? 'page' : undefined}
        className={cn(
          'shrink-0 whitespace-nowrap rounded-full py-1.5 font-medium transition-colors duration-150',
          compact ? 'px-2.5 text-[13px] sm:px-3.5 sm:text-sm' : 'px-2.5 text-[13px] lg:px-3.5 lg:text-sm',
        )}
        style={{ color: isActive ? C.ink : C.muted, background: isActive ? C.chip : 'transparent', boxShadow: isActive ? '0 1px 4px rgba(20,23,17,0.1)' : 'none' }}
      >
        {t(l.label)}
      </Link>
    )
  })

  return (
    <header className="sticky top-0 z-40 px-3 transition-[padding-top] duration-200" style={{ paddingTop: scrolled ? 8 : 12 }}>
      <nav
        className="mx-auto flex max-w-5xl items-center justify-between gap-2 rounded-full border backdrop-blur-md transition-shadow duration-200"
        style={{ background: C.surface, borderColor: C.border, boxShadow: shadow, padding: '6px 6px 6px 16px' }}
      >
        <Link href="/" className="flex shrink-0 items-center" style={{ textDecoration: 'none' }} aria-label={tc('homeAria')}>
          <Image src="/logo.png" alt="Fakturo" width={130} height={26} className="hidden h-6 w-auto min-[420px]:block" />
          <Image src="/icon.png" alt="Fakturo" width={28} height={28} className="h-7 w-7 min-[420px]:hidden" />
        </Link>

        <div className={cn('hidden items-center gap-0.5 rounded-full p-1', fitsMd ? 'md:flex' : 'lg:flex')} style={{ background: C.pill }}>
          {linkItems()}
        </div>

        <div className="flex items-center gap-1.5">
          {/* Jazyk a země vždy nahoře — na mobilu jen vlajka */}
          <CountrySwitcher className="sm:hidden" compact />
          <CountrySwitcher className="hidden sm:block" />
          {isSignedIn ? (
            <Link
              href="/dashboard"
              className="inline-flex items-center whitespace-nowrap rounded-full px-3.5 py-2 text-sm font-semibold text-white transition-transform duration-150 ease-out hover:-translate-y-0.5 sm:px-4"
              style={{ background: C.primary, boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.15)' }}
            >
              {t('dashboard')}
            </Link>
          ) : (
            <>
              <Link href="/sign-in" className="hidden whitespace-nowrap px-3 py-2 text-sm font-medium transition-colors duration-150 sm:inline-block" style={{ color: C.muted }}>
                {t('signIn')}
              </Link>
              <Link
                href="/sign-up"
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-2 text-sm font-semibold text-white transition-transform duration-150 ease-out hover:-translate-y-0.5 sm:px-4"
                style={{ background: C.primary, boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.15)' }}
              >
                {t('signUp')}
              </Link>
            </>
          )}
        </div>
      </nav>

      {/* Když se odkazy nevejdou vedle loga — místo hamburgeru druhý řádek, vše vidět hned.
          Dlouhé překlady (pl, es…) se zalomí do dvou řádků, nic se neschová. Na úzkém displeji tu je i přihlášení. */}
      <div className={cn('mx-auto mt-2 flex max-w-5xl justify-center', fitsMd ? 'md:hidden' : 'lg:hidden')}>
        <div
          className="flex max-w-full flex-wrap items-center justify-center gap-0.5 rounded-[22px] border p-1 backdrop-blur-md"
          style={{ background: C.surface, borderColor: C.border, boxShadow: shadow }}
        >
          {linkItems(true)}
          {!isSignedIn && (
            <Link href="/sign-in" className="shrink-0 whitespace-nowrap rounded-full px-2.5 py-1.5 text-[13px] font-semibold sm:hidden" style={{ color: C.ink }}>
              {t('signIn')}
            </Link>
          )}
        </div>
      </div>
    </header>
  )
}
