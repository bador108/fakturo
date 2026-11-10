'use client'

import { useState, useEffect } from 'react'
import Image from 'next/image'
import { useLocale, useTranslations } from 'next-intl'
import { Link, usePathname } from '@/i18n/navigation'
import { useSignedIn } from '@/lib/useSignedIn'
import { CountrySwitcher } from '@/components/i18n/CountrySwitcher'
import { cn } from '@/lib/utils'
import { FK, FK_RADIUS } from '@/lib/design/tokens'

// Stejné tokeny jako zbytek marketingu (src/lib/design/tokens.ts) — appka
// vlastní bg-brand/ink/paper v tailwind.config je pro dashboard (skoro černá),
// sem nepatří. Plná lišta s linkou dole místo plovoucí skleněné „pilulky“ se stínem.
const C = {
  surface: FK.canvas,
  ink: FK.ink,
  muted: FK.muted,
  primary: FK.accent,
  border: FK.line,
}

const NAV_LINKS = [
  { id: 'funkce', href: '/funkce', label: 'features' },
  { id: 'srovnani', href: '/#srovnani', label: 'compare' },
  { id: 'cenik', href: '/cenik', label: 'pricing' },
  { id: 'faq', href: '/#faq', label: 'faq' },
] as const

const MD_LABEL_CHARS = 46

export function SiteNav() {
  const t = useTranslations('nav')
  const tc = useTranslations('common')
  const locale = useLocale()
  // Srovnání s českými konkurenty je jen v české verzi webu.
  const links = NAV_LINKS.filter(l => l.id !== 'srovnani' || locale === 'cs')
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

  // compact = druhý řádek na mobilu (menší písmo a okraje, ať se čeština vejde na jeden řádek);
  // v liště je písmo menší jen pod lg, aby se odkazy vešly i do malého okna
  const linkItems = (compact = false) => links.map(l => {
    const isCurrentPage = pathname === l.href
    const isActive = isCurrentPage || (pathname === '/' && active === l.id)
    return (
      <Link
        key={l.id}
        href={l.href}
        aria-current={isCurrentPage ? 'page' : undefined}
        className={cn(
          'shrink-0 whitespace-nowrap py-2 font-medium underline-offset-[6px] transition-colors duration-150 hover:text-fk-ink',
          compact ? 'px-2 text-[14px] sm:px-3' : 'px-2.5 text-[14px] lg:px-3',
          isActive && 'underline decoration-1',
        )}
        style={{ color: isActive ? C.ink : C.muted }}
      >
        {t(l.label)}
      </Link>
    )
  })

  return (
    <header className="sticky top-0 z-40 border-b transition-colors duration-200" style={{ background: C.surface, borderColor: scrolled ? FK.lineStrong : C.border }}>
      <nav
        className="mx-auto flex max-w-[1180px] items-center justify-between gap-2"
        style={{ padding: '10px clamp(16px, 5vw, 32px)' }}
      >
        <Link href="/" className="flex shrink-0 items-center" style={{ textDecoration: 'none' }} aria-label={tc('homeAria')}>
          <Image src="/logo.png" alt="Fakturo" width={130} height={26} className="hidden h-6 w-auto min-[420px]:block" />
          <Image src="/icon.png" alt="Fakturo" width={28} height={28} className="h-7 w-7 min-[420px]:hidden" />
        </Link>

        <div className={cn('hidden items-center gap-1', fitsMd ? 'md:flex' : 'lg:flex')}>
          {linkItems()}
        </div>

        <div className="flex items-center gap-1.5">
          {/* Jazyk a země vždy nahoře — na mobilu jen vlajka */}
          <CountrySwitcher className="sm:hidden" compact />
          <CountrySwitcher className="hidden sm:block" />
          {isSignedIn ? (
            <Link
              href="/dashboard"
              className="inline-flex items-center whitespace-nowrap px-3.5 py-2 text-sm font-semibold text-white transition-colors duration-150 hover:bg-fk-accent-strong sm:px-4"
              style={{ background: C.primary, borderRadius: FK_RADIUS.control }}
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
                className="inline-flex items-center gap-1.5 whitespace-nowrap px-3.5 py-2 text-sm font-semibold text-white transition-colors duration-150 hover:bg-fk-accent-strong sm:px-4"
                style={{ background: C.primary, borderRadius: FK_RADIUS.control }}
              >
                {t('signUp')}
              </Link>
            </>
          )}
        </div>
      </nav>

      {/* Když se odkazy nevejdou vedle loga — místo hamburgeru druhý řádek, vše vidět hned.
          Dlouhé překlady (pl, es…) se zalomí do dvou řádků, nic se neschová. Na úzkém displeji tu je i přihlášení. */}
      <div className={cn('border-t', fitsMd ? 'md:hidden' : 'lg:hidden')} style={{ borderColor: C.border }}>
        <div
          className="mx-auto flex max-w-[1180px] flex-wrap items-center gap-x-1"
          style={{ padding: '2px clamp(8px, 4vw, 24px)' }}
        >
          {linkItems(true)}
          {!isSignedIn && (
            <Link href="/sign-in" className="ml-auto shrink-0 whitespace-nowrap px-2 py-2 text-[14px] font-semibold sm:hidden" style={{ color: C.ink }}>
              {t('signIn')}
            </Link>
          )}
        </div>
      </div>
    </header>
  )
}
