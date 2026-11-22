'use client'

import { useCallback, useEffect, useId, useRef, useState } from 'react'
import Image from 'next/image'
import { ChevronDown, Menu, X } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import { Link, usePathname } from '@/i18n/navigation'
import { useSignedIn } from '@/lib/useSignedIn'
import { CountrySwitcher } from '@/components/i18n/CountrySwitcher'
import { NAV_ITEMS, resolveNav, type NavItemId } from '@/lib/site-nav'
import { cn } from '@/lib/utils'

// Varianta B: plovoucí pilulka, po posunu se zúží a ztmavne, CTA je zelené na bílém.
const C = {
  cream: 'rgba(255,252,246,0.9)',
  ink: '#0c0c0e',
  muted: '#6b7280',
  primary: '#15803d',
  line: 'rgba(220,215,200,0.85)',
  dark: 'rgba(12,12,14,0.92)',
  darkLine: 'rgba(255,255,255,0.08)',
  lightText: 'rgba(255,255,255,0.72)',
}

type MenuId = 'features' | 'audience' | 'resources'
// Název menu Funkce je už přeložený do všech jazyků (nav.features), ostatní spadnou na angličtinu.
const MENU_LABEL: Record<MenuId, 'features' | 'menuAudience' | 'menuResources'> = {
  features: 'features', audience: 'menuAudience', resources: 'menuResources',
}

// Rozbalovací menu na počítači: otevře se najetím i kliknutím, ovládá se šipkami, Esc ho zavře
// a vrátí fokus na tlačítko. Odkazy uvnitř jsou obyčejné <a>, takže fungují i bez JavaScriptu v indexu.
function DesktopMenu({ id, items, open, onOpen, onClose, isCurrent, invert }: {
  id: MenuId
  items: NavItemId[]
  open: boolean
  onOpen: () => void
  onClose: () => void
  isCurrent: (href: string) => boolean
  invert: boolean
}) {
  const t = useTranslations('nav')
  const panelId = useId()
  const wrapRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const hasCurrent = items.some(i => isCurrent(NAV_ITEMS[i].href))

  const links = () => Array.from(wrapRef.current?.querySelectorAll<HTMLAnchorElement>('[data-menu-link]') ?? [])
  const cancelClose = () => { if (closeTimer.current) { clearTimeout(closeTimer.current); closeTimer.current = null } }

  useEffect(() => () => cancelClose(), [])

  const onKeyDown = (e: React.KeyboardEvent) => {
    const list = links()
    const index = list.indexOf(document.activeElement as HTMLAnchorElement)
    if (e.key === 'Escape' && open) {
      e.preventDefault(); onClose(); buttonRef.current?.focus()
    } else if (e.key === 'ArrowDown') {
      e.preventDefault()
      if (!open) { onOpen(); requestAnimationFrame(() => links()[0]?.focus()) }
      else list[(index + 1) % list.length]?.focus()
    } else if (e.key === 'ArrowUp' && open) {
      e.preventDefault()
      if (index <= 0) buttonRef.current?.focus()
      else list[index - 1]?.focus()
    } else if (e.key === 'Home' && open && index >= 0) {
      e.preventDefault(); list[0]?.focus()
    } else if (e.key === 'End' && open && index >= 0) {
      e.preventDefault(); list[list.length - 1]?.focus()
    }
  }

  const triggerColor = open || hasCurrent ? (invert ? '#fff' : C.ink) : (invert ? C.lightText : C.muted)

  return (
    <div
      ref={wrapRef}
      className="relative"
      onKeyDown={onKeyDown}
      onPointerEnter={e => { if (e.pointerType === 'mouse') { cancelClose(); onOpen() } }}
      onPointerLeave={e => { if (e.pointerType === 'mouse') { cancelClose(); closeTimer.current = setTimeout(onClose, 140) } }}
      onBlur={e => { if (!wrapRef.current?.contains(e.relatedTarget as Node | null)) onClose() }}
    >
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => (open ? onClose() : onOpen())}
        className={cn(
          'fk-nav-trigger inline-flex items-center gap-1 whitespace-nowrap rounded-full px-3 py-1.5 text-sm font-medium transition-colors duration-150',
          invert ? 'hover:bg-white/[0.12]' : 'hover:bg-black/[0.04]',
        )}
        style={{ color: triggerColor, background: open ? (invert ? 'rgba(255,255,255,0.12)' : 'rgba(255,252,246,1)') : undefined }}
      >
        {t(MENU_LABEL[id])}
        <ChevronDown size={14} aria-hidden="true" className="transition-transform duration-200" style={{ transform: open ? 'rotate(180deg)' : 'none' }} />
      </button>
      {open && (
        <div
          id={panelId}
          className="fk-nav-panel absolute left-1/2 top-full z-50 w-[22rem] -translate-x-1/2 pt-3"
        >
          <ul
            className="m-0 list-none rounded-2xl border bg-white p-2"
            style={{ borderColor: C.line, boxShadow: '0 24px 60px -24px rgba(20,23,17,0.45), 0 2px 8px rgba(20,23,17,0.06)' }}
          >
            {items.map(item => (
              <li key={item}>
                <Link
                  href={NAV_ITEMS[item].href}
                  data-menu-link=""
                  aria-current={isCurrent(NAV_ITEMS[item].href) ? 'page' : undefined}
                  onClick={onClose}
                  className="fk-nav-item block rounded-xl px-3.5 py-2.5 outline-none transition-colors duration-150 hover:bg-[#f4f2ec] focus-visible:bg-[#f4f2ec] focus-visible:ring-2 focus-visible:ring-[#15803d]"
                >
                  <span className="block text-sm font-semibold" style={{ color: C.ink }}>{t(`items.${item}.title`)}</span>
                  <span className="mt-0.5 block text-[13px] leading-snug" style={{ color: C.muted }}>{t(`items.${item}.desc`)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}

export function SiteNav() {
  const t = useTranslations('nav')
  const tc = useTranslations('common')
  const locale = useLocale()
  const pathname = usePathname()
  const isSignedIn = useSignedIn()
  const entries = resolveNav(locale)
  const [scrolled, setScrolled] = useState(false)
  const [openMenu, setOpenMenu] = useState<MenuId | null>(null)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [mobileSection, setMobileSection] = useState<MenuId | null>(null)
  const mobileId = useId()
  const mobileButtonRef = useRef<HTMLButtonElement>(null)
  const headerRef = useRef<HTMLElement>(null)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // Po přechodu na jinou stránku se všechno zavře.
  useEffect(() => { setOpenMenu(null); setMobileOpen(false); setMobileSection(null) }, [pathname])

  // Esc zavře mobilní menu a vrátí fokus na hamburger; klik mimo lištu zavře cokoli otevřeného.
  useEffect(() => {
    if (!mobileOpen && !openMenu) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      if (mobileOpen) { setMobileOpen(false); mobileButtonRef.current?.focus() }
      setOpenMenu(null)
    }
    const onDown = (e: PointerEvent) => {
      if (!headerRef.current?.contains(e.target as Node)) { setOpenMenu(null); setMobileOpen(false) }
    }
    document.addEventListener('keydown', onKey)
    document.addEventListener('pointerdown', onDown)
    return () => { document.removeEventListener('keydown', onKey); document.removeEventListener('pointerdown', onDown) }
  }, [mobileOpen, openMenu])

  const isCurrent = useCallback((href: string) => pathname === href, [pathname])
  const compact = scrolled
  const invert = compact

  const plainLink = (id: NavItemId) => (
    <Link
      key={id}
      href={NAV_ITEMS[id].href}
      aria-current={isCurrent(NAV_ITEMS[id].href) ? 'page' : undefined}
      className={cn(
        'whitespace-nowrap rounded-full px-3 py-1.5 text-sm font-medium transition-colors duration-150',
        invert ? 'hover:bg-white/[0.12]' : 'hover:bg-black/[0.04]',
      )}
      style={{ color: isCurrent(NAV_ITEMS[id].href) ? (invert ? '#fff' : C.ink) : (invert ? C.lightText : C.muted) }}
    >
      {t(id === 'pricing' ? 'pricing' : `items.${id}.title`)}
    </Link>
  )

  const ctaClass = cn(
    'inline-flex items-center justify-center whitespace-nowrap rounded-full font-semibold transition-[padding,font-size,background,color,transform] duration-200 ease-out',
    compact ? 'px-3 py-[7px] text-[13px]' : 'px-3.5 py-2 text-sm',
    !compact && 'hover:-translate-y-0.5',
  )
  const ctaStyle = compact
    ? { background: '#fff', color: C.primary }
    : { background: C.primary, color: '#fff', boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.15)' }

  return (
    <header
      ref={headerRef}
      data-nav="b"
      data-scrolled={compact || undefined}
      data-mobile-open={mobileOpen || undefined}
      className="sticky top-0 z-40"
      style={{
        padding: compact ? '6px 12px 8px' : '14px 16px 16px',
        transition: 'padding 220ms ease',
      }}
    >
      <nav
        aria-label={t('mainLabel')}
        className="mx-auto flex items-center justify-between gap-2 rounded-full border backdrop-blur-[18px]"
        style={{
          // Po posunu je lišta užší než v čistém náhledu (tam stačily 3 odkazy).
          // Tady musí zůstat i rozbalovací menu, přepínač jazyka a CTA, proto 860 / 1080.
          maxWidth: compact ? 860 : 1080,
          background: compact ? C.dark : C.cream,
          color: compact ? '#fff' : C.ink,
          borderColor: compact ? C.darkLine : C.line,
          boxShadow: compact ? '0 10px 30px -16px rgba(12,12,14,0.8)' : '0 10px 36px -20px rgba(20,23,17,0.45)',
          padding: compact ? '5px 6px 5px 14px' : '7px 8px 7px 18px',
          transition: 'max-width 220ms ease, background 220ms ease, padding 220ms ease, box-shadow 220ms ease, border-color 220ms ease',
        }}
      >
        <Link href="/" className="flex shrink-0 items-center" style={{ textDecoration: 'none' }} aria-label={tc('homeAria')}>
          <Image
            src="/logo.png"
            alt="Fakturo"
            width={130}
            height={26}
            className="hidden w-auto min-[420px]:block"
            style={{ height: compact ? 20 : 26, width: 'auto', filter: invert ? 'brightness(0) invert(1)' : 'none', transition: 'height 220ms ease' }}
          />
          <Image
            src="/icon.png"
            alt="Fakturo"
            width={28}
            height={28}
            className="min-[420px]:hidden"
            style={{ height: compact ? 22 : 28, width: compact ? 22 : 28, filter: invert ? 'brightness(0) invert(1)' : 'none' }}
          />
        </Link>

        <div className="hidden items-center gap-0.5 min-[960px]:flex">
          {entries.map(entry => entry.kind === 'link'
            ? plainLink(entry.id)
            : (
              <DesktopMenu
                key={entry.id}
                id={entry.id}
                items={entry.items}
                open={openMenu === entry.id}
                onOpen={() => setOpenMenu(entry.id)}
                onClose={() => setOpenMenu(cur => (cur === entry.id ? null : cur))}
                isCurrent={isCurrent}
                invert={invert}
              />
            ))}
        </div>

        <div className="flex items-center gap-1.5">
          {/* Jazyk a země vždy nahoře — na mobilu jen vlajka */}
          <CountrySwitcher className={cn('fk-nav-switcher sm:hidden', invert && 'fk-nav-switcher-invert')} compact />
          <CountrySwitcher className={cn('fk-nav-switcher hidden sm:block', invert && 'fk-nav-switcher-invert')} />
          {isSignedIn ? (
            <Link href="/dashboard" className={ctaClass} style={ctaStyle}>{t('dashboard')}</Link>
          ) : (
            <>
              <Link
                href="/sign-in"
                className="hidden whitespace-nowrap px-2 py-2 text-[13px] font-medium transition-colors duration-150 min-[960px]:inline-block"
                style={{ color: invert ? C.lightText : C.muted }}
              >
                {t('signIn')}
              </Link>
              <Link href="/sign-up" className={ctaClass} style={ctaStyle}>{t('signUp')}</Link>
            </>
          )}
          <button
            ref={mobileButtonRef}
            type="button"
            aria-expanded={mobileOpen}
            aria-controls={mobileId}
            aria-label={mobileOpen ? t('closeMenu') : t('openMenu')}
            onClick={() => setMobileOpen(o => !o)}
            className="flex h-[38px] w-[38px] items-center justify-center rounded-full transition-colors duration-150 min-[960px]:hidden"
            style={{
              color: invert ? '#fff' : C.ink,
              background: invert ? 'rgba(255,255,255,0.08)' : 'transparent',
            }}
          >
            {mobileOpen ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
          </button>
        </div>
      </nav>

      {mobileOpen && (
        <div
          id={mobileId}
          className="fk-nav-panel nav-b-mobile mx-auto mt-2 max-h-[calc(100dvh-84px)] overflow-y-auto overscroll-contain rounded-3xl border bg-white p-2 min-[960px]:hidden"
          style={{
            maxWidth: compact ? 860 : 1080,
            borderColor: C.line,
            boxShadow: '0 24px 60px -24px rgba(20,23,17,0.45)',
          }}
        >
          <ul className="m-0 list-none p-0">
            {entries.map(entry => (
              <li key={entry.id}>
                {entry.kind === 'link' ? (
                  <Link
                    href={NAV_ITEMS[entry.id].href}
                    aria-current={isCurrent(NAV_ITEMS[entry.id].href) ? 'page' : undefined}
                    className="block rounded-xl px-4 py-3.5 text-base font-semibold"
                    style={{ color: C.ink }}
                  >
                    {t(entry.id === 'pricing' ? 'pricing' : `items.${entry.id}.title`)}
                  </Link>
                ) : (
                  <>
                    <button
                      type="button"
                      aria-expanded={mobileSection === entry.id}
                      aria-controls={`${mobileId}-${entry.id}`}
                      onClick={() => setMobileSection(cur => (cur === entry.id ? null : entry.id))}
                      className="flex w-full items-center justify-between rounded-xl px-4 py-3.5 text-left text-base font-semibold"
                      style={{ color: C.ink }}
                    >
                      {t(MENU_LABEL[entry.id])}
                      <ChevronDown size={18} aria-hidden="true" className="transition-transform duration-200" style={{ transform: mobileSection === entry.id ? 'rotate(180deg)' : 'none', color: C.muted }} />
                    </button>
                    {mobileSection === entry.id && (
                      <ul id={`${mobileId}-${entry.id}`} className="fk-nav-section m-0 mb-2 list-none p-0">
                        {entry.items.map(item => (
                          <li key={item}>
                            <Link
                              href={NAV_ITEMS[item].href}
                              aria-current={isCurrent(NAV_ITEMS[item].href) ? 'page' : undefined}
                              className="block rounded-xl px-4 py-2.5 active:bg-[#f4f2ec]"
                            >
                              <span className="block text-[15px] font-medium" style={{ color: C.ink }}>{t(`items.${item}.title`)}</span>
                              <span className="block text-[13px] leading-snug" style={{ color: C.muted }}>{t(`items.${item}.desc`)}</span>
                            </Link>
                          </li>
                        ))}
                      </ul>
                    )}
                  </>
                )}
              </li>
            ))}
          </ul>
          <div className="flex flex-col gap-2 p-2 pt-2">
            {isSignedIn ? (
              <Link href="/dashboard" className={cn(ctaClass, 'justify-center py-3 text-sm')} style={{ background: C.primary, color: '#fff' }}>{t('dashboard')}</Link>
            ) : (
              <>
                <Link href="/sign-up" className={cn(ctaClass, 'justify-center py-3 text-sm')} style={{ background: C.primary, color: '#fff' }}>{t('signUp')}</Link>
                <Link href="/sign-in" className="block rounded-full border py-3 text-center text-sm font-semibold" style={{ borderColor: C.line, color: C.ink }}>{t('signIn')}</Link>
              </>
            )}
          </div>
        </div>
      )}

      <style>{`
        [data-nav="b"][data-scrolled] .fk-nav-switcher button {
          color: ${C.lightText};
        }
        [data-nav="b"][data-scrolled] .fk-nav-switcher button:hover {
          background: rgba(255,255,255,0.12);
        }
        [data-nav="b"][data-scrolled] .fk-nav-switcher button svg {
          color: ${C.lightText};
        }
        [data-nav="b"] a:focus-visible,
        [data-nav="b"] button:focus-visible {
          outline: 2px solid ${C.primary};
          outline-offset: 2px;
        }
      `}</style>
    </header>
  )
}
