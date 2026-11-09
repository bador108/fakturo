'use client'

import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react'
import { AnimatePresence, motion, useInView, useScroll, useTransform } from 'framer-motion'
import { useTranslations } from 'next-intl'
import { useMediaQuery } from '@/lib/useMediaQuery'
import { cn } from '@/lib/utils'
import { useLoopClock, usePageVisible } from '../demo/useLoopClock'
import { APP, BrowserBar, DesktopSidebar, AccountBar } from './DesktopChrome'
import { DashboardPage } from './DashboardPage'
import { InvoicesPage, ClientsPage } from './ListPages'
import { ExpensesPage, ExpenseModal } from './ExpensesPage'
import { RecurringPage, RemindersPage } from './SettingsPages'
import { ImportPage } from './ImportPage'
import { Cursor, cursorAt, type Key } from './Cursor'
import { LOOP, PAGES, T, pageAt, seg } from './timeline'
import { MobilePreview } from './MobilePreview'
import { demoPlaying, demoTime, tabFromKey } from './demo-state'

// místa, kam kurzor jezdí (okno appky 1120×700, px)
const P = {
  rest: [760, 470], navInvoices: [88, 218], navClients: [86, 256], navExpenses: [86, 294], navRecurring: [100, 410], navSettings: [92, 526],
  tabOverdue: [659, 172], clientSearch: [340, 171], clientCard: [396, 291], quickInput: [822, 239], parse: [1021, 239],
  save: [712, 534], toggle: [1025, 328], toneFormal: [979, 77], day30: [542, 538], saveReminders: [593, 594],
  navImport: [100, 448], pick: [548, 303], convert: [353, 631],
} as const
const KEYS: Key[] = [
  [0, P.rest], [3.9, P.rest], [4.8, P.navInvoices, true], [5.9, P.navInvoices, true], [7.2, P.tabOverdue, true], [8.8, P.tabOverdue, true],
  [10.0, P.navClients, true], [10.9, P.navClients], [11.6, P.clientSearch], [12.9, P.clientSearch], [13.4, P.clientCard, true], [14.0, P.clientCard, true],
  [14.6, P.navExpenses, true], [15.3, P.navExpenses], [15.8, P.quickInput], [17.45, P.quickInput], [17.75, P.parse, true], [18.6, P.parse],
  [19.55, P.save, true], [20.1, P.save], [20.9, P.navRecurring, true], [21.8, P.navRecurring], [22.8, P.toggle, true], [24.1, P.toggle],
  [25.1, P.navSettings, true], [26.3, P.navSettings], [26.8, P.toneFormal, true], [27.4, P.toneFormal], [27.9, P.day30, true], [28.4, P.day30],
  [28.9, P.saveReminders, true], [29.6, P.saveReminders], [29.95, P.navImport, true], [30.6, P.navImport],
  [31.2, P.pick, true], [31.9, P.pick], [33.05, P.convert, true], [33.9, P.convert], [34.9, P.rest],
]
const CLICKS = [4.95, T.filterOverdue, 10.15, 11.7, 14.75, 15.85, 17.8, T.save, 21.0, T.toggleOn, 25.35, T.toneFormal, T.checkDay, T.saveReminders, 30.05, T.importPick, T.importConvert]
const NAV_AT: Record<string, string> = { navInvoices: 'invoices', navClients: 'clients', navExpenses: 'expenses', navRecurring: 'recurring', navSettings: 'settings', navImport: 'import' }
// s omezeným pohybem, na mobilu a po výběru stránky: klidový (hotový) stav každé stránky
const STILL = [2, 6.2, 11.2, 21.1, 24.5, 29.6, 35]

function Page({ id, t }: { id: string; t: number }) {
  if (id === 'invoices') return <InvoicesPage t={t} />
  if (id === 'clients') return <ClientsPage t={t} />
  if (id === 'expenses') return <ExpensesPage t={t} />
  if (id === 'recurring') return <RecurringPage t={t} />
  if (id === 'reminders') return <RemindersPage t={t} />
  if (id === 'import') return <ImportPage t={t} />
  return <DashboardPage t={t} />
}

export function AppDemo() {
  const tr = useTranslations('appDemo')
  const texts = tr.raw('pages') as { title: string; desc: string }[]
  const uid = useId()
  const ref = useRef<HTMLDivElement>(null)
  const frame = useRef<HTMLDivElement>(null)
  const chips = useRef<HTMLDivElement>(null)
  const mobilePanel = useRef<HTMLDivElement>(null)
  const reveal = useRef(false)
  const [scale, setScale] = useState(0.7)
  const inView = useInView(ref, { margin: '-15% 0px' })
  const reduced = useMediaQuery('(prefers-reduced-motion: reduce)') !== false
  // Do 767 px čitelný mobilní náhled místo zmenšeného desktopu; dokud šířku neznáme, platí desktop (SSR).
  const compact = useMediaQuery('(min-width: 768px)') === false
  // Stránka, kterou návštěvník sám vybral: autoplay se zastaví a volbu už nepřepíše.
  const [pinned, setPinned] = useState<number | null>(null)
  const pageVisible = usePageVisible()
  const state = { inView, pageVisible, reduced, compact, pinned }
  const playing = demoPlaying(state)
  const { t: clock } = useLoopClock(playing, LOOP)
  const t = demoTime({ ...state, clock }, STILL)
  const page = pinned ?? pageAt(t)
  // kurzor, zvýraznění a průběh jen při automatické prohlídce (ne po výběru ani s omezeným pohybem)
  const animated = pinned === null && !reduced
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] })
  const rotateX = useTransform(scrollYProgress, [0, 0.5, 1], [9, 0, -4])

  useEffect(() => {
    const el = frame.current
    if (!el) return
    el.setAttribute('inert', '') // jen ukázka — nic uvnitř se nedá ovládat ani fokusovat
    const ro = new ResizeObserver(([e]) => { if (e.contentRect.width > 0) setScale(e.contentRect.width / APP.w) })
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  // Na mobilu po klepnutí: vybraná záložka v liště a celý náhled pod ní musí být vidět, ne pod hlavičkou.
  useEffect(() => {
    if (!reveal.current) return
    reveal.current = false
    const bar = chips.current
    const panel = mobilePanel.current
    if (!bar || !panel || !compact) return
    const chip = bar.querySelector<HTMLElement>('[aria-selected="true"]')
    if (chip) bar.scrollTo({ left: Math.max(0, chip.offsetLeft - 16), behavior: reduced ? 'auto' : 'smooth' })
    const headerBottom = Math.max(0, document.querySelector('header')?.getBoundingClientRect().bottom ?? 0)
    const top = bar.getBoundingClientRect().top
    const bottom = panel.getBoundingClientRect().bottom
    if (top < headerBottom + 8 || bottom > window.innerHeight) {
      window.scrollTo({ top: window.scrollY + top - headerBottom - 12, behavior: reduced ? 'auto' : 'smooth' })
    }
  }, [pinned, compact, reduced])

  const cur = cursorAt(KEYS, t)
  const hoverKey = Object.keys(P).find(k => P[k as keyof typeof P] === cur.target)
  const choose = (i: number) => { reveal.current = true; setPinned(i) }
  const onKey = (variant: 'm' | 'd') => (e: KeyboardEvent<HTMLDivElement>) => {
    const next = tabFromKey(e.key, page, PAGES.length)
    if (next === null) return
    e.preventDefault()
    choose(next)
    document.getElementById(`${uid}-${variant}-tab-${next}`)?.focus()
  }
  const tabProps = (variant: 'm' | 'd', i: number) => ({
    id: `${uid}-${variant}-tab-${i}`,
    role: 'tab' as const,
    type: 'button' as const,
    'aria-selected': i === page,
    'aria-controls': `${uid}-${variant}-panel`,
    tabIndex: i === page ? 0 : -1,
    onClick: () => choose(i),
  })

  return (
    <div ref={ref}>
      {/* Mobil: záložky v jedné řadě a hned pod nimi čitelný náhled, takže změna je vždy v zorném poli. */}
      <div className="md:hidden">
        <div ref={chips} role="tablist" aria-label={tr('navMain')} onKeyDown={onKey('m')} style={{ scrollMarginTop: 96 }}
          className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {PAGES.map((p, i) => {
            const on = i === page
            const Icon = p.icon
            return (
              <button key={p.id} {...tabProps('m', i)}
                className={cn('flex min-h-11 shrink-0 items-center gap-2 rounded-full border px-3.5 text-[14px] font-medium transition-colors',
                  on ? 'border-fk-ink bg-fk-ink text-white' : 'border-fk-line-strong bg-fk-surface text-fk-body')}>
                <Icon aria-hidden className="h-4 w-4" />{texts[i].title}
              </button>
            )
          })}
        </div>
        <div ref={mobilePanel} id={`${uid}-m-panel`} role="tabpanel" aria-labelledby={`${uid}-m-tab-${page}`}>
          <AnimatePresence initial={false} mode="wait">
            <motion.div key={PAGES[page].id} initial={reduced ? false : { opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={reduced ? undefined : { opacity: 0 }} transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}>
              <p className="mb-3 text-[14px] leading-relaxed text-fk-muted">{texts[page].desc}</p>
              <div aria-hidden data-nosnippet="">
                <MobilePreview id={PAGES[page].id} path={PAGES[page].path} />
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      {/* Desktop: seznam vlevo, živá ukázka vpravo. Po kliknutí na stránku autoplay stojí. */}
      <div className="hidden gap-6 md:grid md:grid-cols-[260px_minmax(0,1fr)] md:items-start">
        <div role="tablist" aria-orientation="vertical" aria-label={tr('navMain')} onKeyDown={onKey('d')} className="space-y-1">
          {PAGES.map((p, i) => {
            const on = i === page
            const Icon = p.icon
            const next = PAGES[i + 1]?.from ?? LOOP
            return (
              <button key={p.id} {...tabProps('d', i)} className={cn('relative w-full text-left flex items-start gap-3 px-4 py-3.5 rounded-xl transition-colors overflow-hidden', on ? 'bg-fk-surface ring-1 ring-fk-line shadow-fk-card' : 'hover:bg-fk-surface/60')}>
                <span className={cn('h-8 w-8 rounded-lg flex items-center justify-center shrink-0', on ? 'bg-fk-ink' : 'bg-fk-sunken')}><Icon className={cn('h-4 w-4', on ? 'text-white' : 'text-fk-muted')} /></span>
                <span className="min-w-0">
                  <span className={cn('block text-sm font-semibold leading-tight mt-1.5', on ? 'text-fk-ink' : 'text-fk-muted')}>{texts[i].title}</span>
                  {on && <span className="block text-xs text-fk-muted mt-1 leading-relaxed">{texts[i].desc}</span>}
                </span>
                {on && animated && <span className="absolute left-0 bottom-0 h-[2px] bg-fk-ink" style={{ width: `${seg(t, [p.from, next]) * 100}%` }} />}
              </button>
            )
          })}
        </div>

        <div id={`${uid}-d-panel`} role="tabpanel" aria-labelledby={`${uid}-d-tab-${page}`} className="min-w-0" style={{ perspective: 2000 }}>
          <motion.div ref={frame} aria-hidden data-nosnippet="" style={reduced ? undefined : { rotateX, transformOrigin: '50% 100%' }}
            className="relative w-full rounded-2xl overflow-hidden border border-fk-line bg-fk-surface shadow-[0_2px_8px_rgba(41,37,36,0.04),0_30px_80px_rgba(41,37,36,0.14)]">
            <div className="relative" style={{ height: (APP.h + APP.bar) * scale }}>
              <div className="absolute left-0 top-0 origin-top-left" style={{ width: APP.w, transform: `scale(${scale})` }}>
                <BrowserBar path={PAGES[page].path} />
                <div className="relative flex overflow-hidden bg-paper" style={{ height: APP.h }}>
                  <DesktopSidebar active={PAGES[page].path} hover={animated && hoverKey ? NAV_AT[hoverKey] : null} />
                  <main className="relative flex-1 px-8 pt-5 overflow-hidden" style={{ opacity: animated ? seg(t, [0, 0.25]) * (1 - seg(t, T.fadeOut)) : 1 }}>
                    <AccountBar />
                    <AnimatePresence initial={false} mode="wait">
                      <motion.div key={PAGES[page].id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}>
                        <Page id={PAGES[page].id} t={t} />
                      </motion.div>
                    </AnimatePresence>
                  </main>
                  {PAGES[page].id === 'expenses' && <ExpenseModal t={t} />}
                  {animated && <Cursor keys={KEYS} clicks={CLICKS} t={t} />}
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  )
}
