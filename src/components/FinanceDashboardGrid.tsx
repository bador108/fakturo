'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Responsive, WidthProvider } from 'react-grid-layout/legacy'
import type { Layout, LayoutItem, ResponsiveLayouts } from 'react-grid-layout/legacy'
import {
  TrendingUp, TrendingDown, Receipt, AlertCircle, Wallet, GripVertical, Pencil, Check, X,
  Users, Calculator, Percent, AlertTriangle, Crown, Clock3, CalendarClock, PieChart, Coins,
  BarChart3, Target, StickyNote, Sparkles,
} from 'lucide-react'
import { cn, formatCurrency } from '@/lib/utils'
import { RevenueExpensesChart, CategoryDonut, ValueBubble } from '@/components/FinanceCharts'
import 'react-grid-layout/css/styles.css'
import 'react-resizable/css/styles.css'
import { MobileWidgetList } from '@/components/dashboard/MobileWidgetList'
import { MobileLayoutEditor } from '@/components/dashboard/MobileLayoutEditor'
import { useMediaQuery } from '@/lib/useMediaQuery'

const ResponsiveGridLayout = WidthProvider(Responsive)

interface MonthRow {
  month: string
  label: string
  subtotal: number
  vatAmount: number
  total: number
  paidTotal: number
  invoiceCount: number
}

interface Slice { label: string; amount: number; color: string }
interface ClientTotal { name: string; amount: number }
interface OverdueItem { id: string; clientName: string; invoiceNumber: string; total: number; currency: string; daysOverdue: number }
interface RecentItem { id: string; clientName: string; invoiceNumber: string; total: number; currency: string; status: string }
interface DueSoonItem { id: string; clientName: string; invoiceNumber: string; total: number; currency: string; dueDate: string }

interface Props {
  stats: {
    totalRevenue: number
    totalExpenses: number
    netProfit: number
    totalVat: number
    totalPendingAndOverdue: number
    avgInvoiceValue: number
    marginPct: number
    clientCount: number
  }
  chartMonths: { label: string; revenue: number; expenses: number }[]
  catSlices: Slice[]
  statusSlices: Slice[]
  currencySlices: Slice[]
  weeklyRevenue: { label: string; revenue: number }[]
  topClients: ClientTotal[]
  overdueList: OverdueItem[]
  recentList: RecentItem[]
  dueSoonList: DueSoonItem[]
  monthRows: MonthRow[]
  invoiceCount: number
  initialLayout: DashboardLayout | null
}

interface DashboardLayout {
  layouts: ResponsiveLayouts
  colors: Record<string, string>
  widgets: string[]
  goal: number
  note: string
  // Vlastní pořadí na telefonu (null = stejné jako na počítači, shora dolů).
  mobileOrder?: string[] | null
  // 2 = užší rozložení (md/sm) se ukládají jen po ruční úpravě; starší záznamy mají uložené
  // automaticky vygenerované "schody" z react-grid-layout, ty se při načtení zahodí.
  v?: number
}

const LAYOUT_VERSION = 2

interface WidgetDef {
  id: string
  title: string
  desc: string
  icon: React.ComponentType<{ className?: string }>
  colorizable: boolean
  size: { w: number; h: number; minW: number; minH: number }
}

const WIDGET_CATALOG: WidgetDef[] = [
  { id: 'stat-revenue', title: 'Celkové příjmy', desc: 'Součet zaplacených faktur', icon: TrendingUp, colorizable: true, size: { w: 2, h: 4, minW: 2, minH: 3 } },
  { id: 'stat-expenses', title: 'Celkové výdaje', desc: 'Součet evidovaných výdajů', icon: TrendingDown, colorizable: true, size: { w: 2, h: 4, minW: 2, minH: 3 } },
  { id: 'stat-profit', title: 'Čistý zisk', desc: 'Příjmy minus výdaje', icon: Wallet, colorizable: false, size: { w: 2, h: 4, minW: 2, minH: 3 } },
  { id: 'stat-vat', title: 'DPH k odvodu', desc: 'DPH ze zaplacených faktur', icon: Receipt, colorizable: true, size: { w: 2, h: 4, minW: 2, minH: 3 } },
  { id: 'stat-pending', title: 'Čeká na platbu', desc: 'Odeslané a po splatnosti', icon: AlertCircle, colorizable: true, size: { w: 2, h: 4, minW: 2, minH: 3 } },
  { id: 'stat-clients', title: 'Počet klientů', desc: 'Kolik klientů máš v evidenci', icon: Users, colorizable: true, size: { w: 2, h: 4, minW: 2, minH: 3 } },
  { id: 'stat-avg-invoice', title: 'Průměrná faktura', desc: 'Průměrná hodnota faktury', icon: Calculator, colorizable: true, size: { w: 2, h: 4, minW: 2, minH: 3 } },
  { id: 'stat-margin', title: 'Zisková marže', desc: 'Marže v % z příjmů', icon: Percent, colorizable: true, size: { w: 2, h: 4, minW: 2, minH: 3 } },
  { id: 'chart-revenue', title: 'Příjmy vs. výdaje', desc: 'Sloupcový graf posledních měsíců', icon: BarChart3, colorizable: true, size: { w: 6, h: 7, minW: 4, minH: 6 } },
  { id: 'chart-category', title: 'Výdaje podle kategorií', desc: 'Donut graf kategorií výdajů', icon: PieChart, colorizable: false, size: { w: 6, h: 6, minW: 4, minH: 5 } },
  { id: 'chart-status', title: 'Stav faktur', desc: 'Rozložení podle stavu', icon: PieChart, colorizable: false, size: { w: 6, h: 8, minW: 4, minH: 5 } },
  { id: 'chart-currency', title: 'Rozložení měn', desc: 'Fakturováno v CZK/EUR/USD', icon: Coins, colorizable: false, size: { w: 6, h: 8, minW: 4, minH: 5 } },
  { id: 'chart-weekly', title: 'Týdenní příjmy', desc: 'Posledních 8 týdnů', icon: BarChart3, colorizable: true, size: { w: 6, h: 6, minW: 4, minH: 4 } },
  { id: 'list-overdue', title: 'Po splatnosti', desc: 'Faktury čekající na úhradu', icon: AlertTriangle, colorizable: false, size: { w: 4, h: 6, minW: 3, minH: 4 } },
  { id: 'list-top-clients', title: 'Top klienti', desc: '5 klientů s nejvyšším obratem', icon: Crown, colorizable: false, size: { w: 4, h: 6, minW: 3, minH: 4 } },
  { id: 'list-recent', title: 'Poslední faktury', desc: '5 nejnovějších faktur', icon: Clock3, colorizable: false, size: { w: 4, h: 6, minW: 3, minH: 4 } },
  { id: 'list-due-soon', title: 'Splatnost brzy', desc: 'Faktury splatné do 7 dní', icon: CalendarClock, colorizable: false, size: { w: 4, h: 6, minW: 3, minH: 4 } },
  { id: 'widget-goal', title: 'Měsíční cíl', desc: 'Nastav si cílový obrat', icon: Target, colorizable: true, size: { w: 4, h: 4, minW: 3, minH: 3 } },
  { id: 'widget-note', title: 'Poznámka', desc: 'Volná poznámka / to-do', icon: StickyNote, colorizable: false, size: { w: 4, h: 5, minW: 3, minH: 3 } },
  { id: 'widget-clock', title: 'Datum a čas', desc: 'Dekorativní widget', icon: Clock3, colorizable: false, size: { w: 2, h: 4, minW: 2, minH: 3 } },
  { id: 'widget-quote', title: 'Motivace', desc: 'Citát na dobré ráno', icon: Sparkles, colorizable: false, size: { w: 4, h: 4, minW: 3, minH: 3 } },
  { id: 'table-monthly', title: 'Měsíční přehled', desc: 'Tabulka fakturace po měsících', icon: BarChart3, colorizable: false, size: { w: 12, h: 7, minW: 6, minH: 4 } },
]

const CATALOG_MAP = new Map(WIDGET_CATALOG.map(w => [w.id, w]))

const DEFAULT_WIDGETS = ['stat-revenue', 'stat-expenses', 'stat-profit', 'stat-vat', 'stat-pending', 'chart-revenue', 'chart-category', 'table-monthly']

const DEFAULT_LAYOUT: ResponsiveLayouts = {
  lg: [
    // Příjmy jsou hlavní číslo — širší karta, zbytek menší a tišší.
    { i: 'stat-revenue', x: 0, y: 0, w: 4, h: 4, minW: 2, minH: 3 },
    { i: 'stat-expenses', x: 4, y: 0, w: 2, h: 4, minW: 2, minH: 3 },
    { i: 'stat-profit', x: 6, y: 0, w: 2, h: 4, minW: 2, minH: 3 },
    { i: 'stat-vat', x: 8, y: 0, w: 2, h: 4, minW: 2, minH: 3 },
    { i: 'stat-pending', x: 10, y: 0, w: 2, h: 4, minW: 2, minH: 3 },
    { i: 'chart-revenue', x: 0, y: 4, w: 6, h: 7, minW: 4, minH: 6 },
    { i: 'chart-category', x: 6, y: 4, w: 6, h: 6, minW: 4, minH: 5 },
    { i: 'table-monthly', x: 0, y: 11, w: 12, h: 7, minW: 6, minH: 4 },
  ],
}

// Jeden akcent (zelená = peníze přišly), červená jen pro to, co čeká na zaplacení, zbytek neutrální.
const DEFAULT_COLORS: Record<string, string> = {
  'stat-revenue': '#16a34a',
  'stat-expenses': '#64748b',
  'stat-vat': '#64748b',
  'stat-pending': '#dc2626',
  'stat-clients': '#64748b',
  'stat-avg-invoice': '#64748b',
  'stat-margin': '#64748b',
  'chart-revenue': '#16a34a',
  'chart-weekly': '#16a34a',
  'widget-goal': '#16a34a',
}

const QUOTES = [
  'Malé kroky každý den vedou k velkým výsledkům.',
  'Faktura vystavená včas je faktura zaplacená včas.',
  'Nejlepší čas začít byl včera. Druhý nejlepší je teď.',
  'Kázeň v účetnictví = klid v hlavě.',
  'Klienti si pamatují, jak snadné bylo s tebou platit.',
]

function findNextY(layout: readonly LayoutItem[]): number {
  return layout.reduce((max, item) => Math.max(max, item.y + item.h), 0)
}

// Šířka widgetu na užší mřížce ve čtvrtinách (8 sloupců) / polovinách (4 sloupce) místo prostého
// přepočtu: statistiky nezůstanou úzké a grafy se na tabletu nemačkají vedle sebe.
function scaleWidth(w: number, cols: number): number {
  if (cols >= 12) return w
  const f = w / 12
  if (cols >= 8) return f <= 0.25 ? 2 : f <= 0.5 ? 4 : f <= 0.75 ? 6 : 8
  return f <= 0.25 ? 2 : 4
}

// Užší rozložení odvozené z desktopového: stejné pořadí, každý widget jde na nejvyšší volné místo.
// Díry pod grafy a seznamy se dorovnají protažením; u statistik ne, ty by vysoké vypadaly divně.
function packLayout(lg: readonly LayoutItem[], cols: number): LayoutItem[] {
  const heights = new Array<number>(cols).fill(0)
  const placed = [...lg].sort((a, b) => a.y - b.y || a.x - b.x).map(item => {
    const w = Math.min(cols, scaleWidth(item.w, cols))
    let best = { x: 0, y: Infinity }
    for (let x = 0; x + w <= cols; x++) {
      const y = Math.max(...heights.slice(x, x + w))
      if (y < best.y) best = { x, y }
    }
    for (let x = best.x; x < best.x + w; x++) heights[x] = best.y + item.h
    return { ...item, x: best.x, y: best.y, w, minW: Math.min(w, scaleWidth(item.minW ?? 1, cols)) }
  })
  return placed.map(item => {
    if (item.i.startsWith('stat-')) return item
    const below = placed.filter(o => o.y >= item.y + item.h && o.x < item.x + item.w && o.x + o.w > item.x)
    return below.length === 0 ? item : { ...item, h: Math.min(...below.map(o => o.y)) - item.y }
  })
}

function initialLayouts(saved: DashboardLayout | null): ResponsiveLayouts {
  if (!saved?.layouts?.lg) return saved?.layouts ?? DEFAULT_LAYOUT
  return saved.v === LAYOUT_VERSION ? saved.layouts : { lg: saved.layouts.lg }
}

export function FinanceDashboardGrid(props: Props) {
  const { stats, chartMonths, catSlices, statusSlices, currencySlices, weeklyRevenue, topClients, overdueList, recentList, dueSoonList, monthRows, invoiceCount, initialLayout } = props

  const [editing, setEditing] = useState(false)
  const [layouts, setLayouts] = useState<ResponsiveLayouts>(() => initialLayouts(initialLayout))
  const [colors, setColors] = useState<Record<string, string>>({ ...DEFAULT_COLORS, ...initialLayout?.colors })
  const [activeWidgets, setActiveWidgets] = useState<string[]>(initialLayout?.widgets ?? DEFAULT_WIDGETS)
  const [goal, setGoal] = useState<number>(initialLayout?.goal ?? 100000)
  const [note, setNote] = useState<string>(initialLayout?.note ?? '')
  const [mobileOrder, setMobileOrder] = useState<string[] | null>(initialLayout?.mobileOrder ?? null)
  const mobileTop = useRef<HTMLDivElement>(null)
  const saveTimeout = useRef<ReturnType<typeof setTimeout> | null>(null)

  const persist = useCallback((next: Partial<DashboardLayout>) => {
    if (saveTimeout.current) clearTimeout(saveTimeout.current)
    const payload = { v: LAYOUT_VERSION, layouts, colors, widgets: activeWidgets, goal, note, mobileOrder, ...next }
    saveTimeout.current = setTimeout(() => {
      fetch('/api/dashboard-layout', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      }).catch(() => {})
    }, 500)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [layouts, colors, activeWidgets, goal, note, mobileOrder])

  useEffect(() => () => { if (saveTimeout.current) clearTimeout(saveTimeout.current) }, [])

  // Ukládá se jen ruční úprava a jen rozložení, které uživatel právě vidí. Změny, které react-grid-layout
  // dělá sám (načtení, přepnutí šířky), by jinak uložily vygenerované rozložení a zamrazily ho.
  function handleLayoutChange(current: Layout) {
    if (!editing || !gridBreakpoint) return
    const next = { ...layouts, [gridBreakpoint]: [...current] }
    setLayouts(next)
    persist({ layouts: next })
  }

  function handleColorChange(widgetId: string, color: string) {
    const next = { ...colors, [widgetId]: color }
    setColors(next)
    persist({ colors: next })
  }

  function addWidget(id: string) {
    if (activeWidgets.includes(id)) return
    const def = CATALOG_MAP.get(id)
    if (!def) return
    const lgLayout = layouts.lg ?? []
    const y = findNextY(lgLayout)
    const newItem: LayoutItem = { i: id, x: 0, y, w: def.size.w, h: def.size.h, minW: def.size.minW, minH: def.size.minH }
    const nextLayouts: ResponsiveLayouts = { ...layouts, lg: [...lgLayout, newItem] }
    // Ručně upravená užší rozložení dostanou widget na konec v přepočtené šířce.
    for (const [bp, cols] of [['md', 8], ['sm', 4]] as const) {
      const bpLayout = layouts[bp]
      if (!bpLayout) continue
      const w = scaleWidth(def.size.w, cols)
      nextLayouts[bp] = [...bpLayout, { ...newItem, x: 0, y: findNextY(bpLayout), w, minW: Math.min(w, scaleWidth(def.size.minW, cols)) }]
    }
    const nextWidgets = [...activeWidgets, id]
    setLayouts(nextLayouts)
    setActiveWidgets(nextWidgets)
    persist({ layouts: nextLayouts, widgets: nextWidgets })
  }

  function removeWidget(id: string) {
    const nextWidgets = activeWidgets.filter(w => w !== id)
    const nextLayouts: ResponsiveLayouts = {}
    for (const bp of Object.keys(layouts)) {
      nextLayouts[bp] = (layouts[bp] ?? []).filter(item => item.i !== id)
    }
    const nextOrder = mobileOrder?.filter(w => w !== id) ?? null
    setLayouts(nextLayouts)
    setActiveWidgets(nextWidgets)
    setMobileOrder(nextOrder)
    persist({ layouts: nextLayouts, widgets: nextWidgets, mobileOrder: nextOrder })
  }

  function handleMobileReorder(ids: string[]) {
    setMobileOrder(ids)
    persist({ mobileOrder: ids })
  }

  function finishMobileEditing() {
    setEditing(false)
    requestAnimationFrame(() => mobileTop.current?.scrollIntoView({ block: 'start', behavior: 'smooth' }))
  }

  function handleGoalChange(value: number) {
    setGoal(value)
    persist({ goal: value })
  }

  function handleNoteChange(value: string) {
    setNote(value)
    persist({ note: value })
  }

  function resetLayout() {
    setLayouts(DEFAULT_LAYOUT)
    setColors(DEFAULT_COLORS)
    setActiveWidgets(DEFAULT_WIDGETS)
    setMobileOrder(null)
    persist({ layouts: DEFAULT_LAYOUT, colors: DEFAULT_COLORS, widgets: DEFAULT_WIDGETS, mobileOrder: null })
  }

  const availableToAdd = useMemo(() => WIDGET_CATALOG.filter(w => !activeWidgets.includes(w.id)), [activeWidgets])
  // Mobil: bez přetahovací mřížky (na úzkém displeji si sama přepočítá rozložení a rozhází karty).
  const isDesktop = useMediaQuery('(min-width: 768px)')
  // Pořadí widgetů pro mobil: vlastní pořadí z telefonu, jinak pořadí na počítači (shora dolů, zleva doprava).
  // Nově přidané widgety, které ve vlastním pořadí ještě nejsou, jdou na konec.
  const orderedIds = useMemo(() => {
    const pos = new Map((layouts.lg ?? []).map(item => [item.i, item]))
    const byDesktop = [...activeWidgets].sort((a, b) => {
      const pa = pos.get(a), pb = pos.get(b)
      if (!pa || !pb) return pa ? -1 : pb ? 1 : 0
      return pa.y - pb.y || pa.x - pb.x
    })
    if (!mobileOrder) return byDesktop
    const known = mobileOrder.filter(id => activeWidgets.includes(id))
    return [...known, ...byDesktop.filter(id => !known.includes(id))]
  }, [layouts, activeWidgets, mobileOrder])
  const renderBody = (id: string) => (
    <WidgetBody
      id={id}
      stats={stats}
      chartMonths={chartMonths}
      catSlices={catSlices}
      statusSlices={statusSlices}
      currencySlices={currencySlices}
      weeklyRevenue={weeklyRevenue}
      topClients={topClients}
      overdueList={overdueList}
      recentList={recentList}
      dueSoonList={dueSoonList}
      monthRows={monthRows}
      invoiceCount={invoiceCount}
      color={colors[id]}
      goal={goal}
      onGoalChange={handleGoalChange}
      note={note}
      onNoteChange={handleNoteChange}
    />
  )
  // Breakpoint mřížky podle šířky celého řádku (mřížka + panel úprav), ne jen mřížky: jinak ji panel
  // v úpravách zúží, přepne na jiný počet sloupců a přesuny by se uložily do rozložení, které po Hotovo není vidět.
  const rowRef = useRef<HTMLDivElement>(null)
  const [rowWidth, setRowWidth] = useState<number | null>(null)
  useEffect(() => {
    const el = rowRef.current
    if (!el) return
    const ro = new ResizeObserver(([entry]) => setRowWidth(entry.contentRect.width))
    ro.observe(el)
    return () => ro.disconnect()
  }, [isDesktop])
  const gridBreakpoint = rowWidth === null ? null : rowWidth >= 1024 ? 'lg' : rowWidth >= 768 ? 'md' : 'sm'
  // Užší mřížky, které si uživatel neupravil ručně, se vždy skládají z aktuálního desktopového rozložení.
  const gridLayouts = useMemo<ResponsiveLayouts>(() => {
    const lg = layouts.lg ?? []
    return { ...layouts, md: layouts.md ?? packLayout(lg, 8), sm: layouts.sm ?? packLayout(lg, 4) }
  }, [layouts])

  const colorizableActive = useMemo(() => WIDGET_CATALOG.filter(w => w.colorizable && activeWidgets.includes(w.id)), [activeWidgets])

  return (
    <div>
      {/* Softer, animated drop placeholder instead of a stark grid box */}
      <style>{`
        .react-grid-item.react-grid-placeholder {
          background: rgba(22, 163, 74, 0.12) !important;
          border: 1.5px dashed rgba(22, 163, 74, 0.4);
          border-radius: 16px;
          transition: all 200ms cubic-bezier(0.16, 1, 0.3, 1);
          opacity: 1;
        }
        .react-grid-item {
          transition: transform 200ms cubic-bezier(0.16, 1, 0.3, 1), width 200ms, height 200ms;
        }
        .react-grid-item.react-draggable-dragging {
          transition: none;
          z-index: 20;
        }
      `}</style>

      {/* Na telefonu v úpravách tlačítko nahoře schované, Hotovo je dole na dosah palce. */}
      <div ref={mobileTop} className={cn('mb-3 flex scroll-mt-24 justify-end', editing && 'hidden md:flex')}>
        <button
          onClick={() => setEditing(e => !e)}
          className={cn(
            'inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-medium transition md:px-3 md:py-1.5',
            editing ? 'bg-brand text-white' : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50',
          )}
        >
          {editing ? <Check className="h-3.5 w-3.5" /> : <Pencil className="h-3.5 w-3.5" />}
          {editing ? 'Hotovo' : 'Upravit rozložení'}
        </button>
      </div>

      {isDesktop !== true && (
        <div className="md:hidden">
          {editing ? (
            <MobileLayoutEditor
              active={orderedIds.flatMap(id => CATALOG_MAP.get(id) ?? [])}
              available={availableToAdd}
              colors={colors}
              onReorder={handleMobileReorder}
              onAdd={addWidget}
              onRemove={removeWidget}
              onColorChange={handleColorChange}
              onReset={resetLayout}
              onDone={finishMobileEditing}
            />
          ) : (
            <MobileWidgetList ids={orderedIds} titleOf={id => CATALOG_MAP.get(id)?.title ?? id} renderBody={renderBody} />
          )}
        </div>
      )}

      {isDesktop !== false && (
      <div ref={rowRef} className="hidden md:flex gap-5 items-start">
        <div className="flex-1 min-w-0">
          {!isDesktop || !gridBreakpoint ? (
            <div className="grid grid-cols-4 gap-4" aria-hidden>
              {[0, 1, 2, 3].map(i => <div key={i} className="skeleton h-36 rounded-2xl" />)}
            </div>
          ) : (
          <ResponsiveGridLayout
            className="layout"
            layouts={gridLayouts}
            breakpoints={{ lg: 1024, md: 768, sm: 480 }}
            breakpoint={gridBreakpoint}
            cols={{ lg: 12, md: 8, sm: 4 }}
            rowHeight={32}
            margin={[16, 16]}
            isDraggable={editing}
            isResizable={editing}
            draggableHandle=".widget-drag-handle"
            onLayoutChange={handleLayoutChange}
          >
            {activeWidgets.map(id => (
              <div key={id} className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden flex flex-col">
                <WidgetHeader
                  id={id}
                  editing={editing}
                  onRemove={() => removeWidget(id)}
                />
                <div className="flex-1 overflow-auto px-4 pb-4">
                  {renderBody(id)}
                </div>
              </div>
            ))}
          </ResponsiveGridLayout>
          )}
        </div>

        {editing && (
          <div className="w-72 shrink-0 space-y-4 sticky top-4">
            {colorizableActive.length > 0 && (
              <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4">
                <h3 className="text-sm font-semibold text-slate-800 mb-3">Barvy</h3>
                <div className="space-y-2.5">
                  {colorizableActive.map(w => (
                    <div key={w.id} className="flex items-center justify-between gap-2">
                      <span className="text-xs text-slate-600 truncate">{w.title}</span>
                      <label
                        className="relative h-6 w-6 rounded-full border border-slate-200 shrink-0 cursor-pointer overflow-hidden"
                        style={{ backgroundColor: colors[w.id] }}
                      >
                        <input
                          type="color"
                          value={colors[w.id] ?? '#16a34a'}
                          onChange={e => handleColorChange(w.id, e.target.value)}
                          className="absolute inset-0 opacity-0 cursor-pointer"
                        />
                      </label>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-semibold text-slate-800">Přidat widget</h3>
                <button onClick={resetLayout} className="text-[11px] text-slate-400 hover:text-slate-600">Výchozí</button>
              </div>
              {availableToAdd.length === 0 ? (
                <p className="text-xs text-slate-400">Všechny widgety jsou už na nástěnce.</p>
              ) : (
                <div className="space-y-2 max-h-[70vh] overflow-y-auto pr-1">
                  {availableToAdd.map(w => {
                    const Icon = w.icon
                    return (
                      <button
                        key={w.id}
                        onClick={() => addWidget(w.id)}
                        className="w-full flex items-start gap-2.5 text-left p-2.5 rounded-xl border border-slate-100 hover:border-brand-soft hover:bg-brand-soft/40 transition"
                      >
                        <div className="h-7 w-7 rounded-lg bg-slate-50 flex items-center justify-center shrink-0">
                          <Icon className="h-3.5 w-3.5 text-slate-500" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-medium text-slate-800">{w.title}</p>
                          <p className="text-[11px] text-slate-400 truncate">{w.desc}</p>
                        </div>
                      </button>
                    )
                  })}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
      )}
    </div>
  )
}

function WidgetHeader({ id, editing, onRemove }: { id: string; editing: boolean; onRemove: () => void }) {
  const def = CATALOG_MAP.get(id)
  return (
    <div className="flex items-center justify-between px-4 pt-3 pb-2 shrink-0">
      <div className="flex items-center gap-2 min-w-0">
        {editing && <GripVertical className="widget-drag-handle h-4 w-4 text-slate-300 cursor-move shrink-0" />}
        <h3 className="font-semibold text-slate-800 text-sm truncate">{def?.title ?? id}</h3>
      </div>
      {editing && (
        <button onClick={onRemove} className="text-slate-300 hover:text-red-500 transition shrink-0" title="Odebrat widget">
          <X className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  )
}

// Číslo roste se šířkou karty (container query) — širší karta = hlavní číslo, úzké zůstanou tiché.
function StatBody({ value, icon, tint, valueClass = 'text-slate-900' }: { value: string; icon: React.ReactNode; tint?: string; valueClass?: string }) {
  return (
    <div className="h-full flex flex-col justify-center [container-type:inline-size]">
      <div className="mb-1.5" style={{ color: tint ?? '#94a3b8' }}>{icon}</div>
      <p
        className={`text-lg font-semibold leading-tight tracking-[-0.02em] tabular-nums truncate ${valueClass}`}
        style={{ fontSize: 'clamp(1.125rem, 10.5cqi, 2.75rem)' }}
      >
        {value}
      </p>
    </div>
  )
}

function WeeklyBarChart({ data, color = '#16a34a' }: { data: { label: string; revenue: number }[]; color?: string }) {
  const max = Math.max(...data.map(d => d.revenue), 1)
  const H = 100
  const TOP_PAD = 24
  const barW = 20
  const gap = 12
  const W = data.length * (barW + gap)
  return (
    <svg width={W} height={H + 24 + TOP_PAD} className="max-w-full">
      {data.map((d, i) => {
        const h = Math.max(Math.round((d.revenue / max) * H), d.revenue > 0 ? 3 : 0)
        const x = i * (barW + gap)
        const label = `${d.revenue.toLocaleString('cs-CZ')} Kč`
        return (
          <g key={i} className="group cursor-default">
            <rect x={x} y={TOP_PAD + H - h} width={barW} height={h} rx={4} fill={color} opacity={0.85} />
            <ValueBubble x={x + barW / 2} y={TOP_PAD + H - h} text={label} />
            <text x={x + barW / 2} y={TOP_PAD + H + 16} textAnchor="middle" style={{ fontSize: 9, fill: '#94a3b8' }}>{d.label}</text>
          </g>
        )
      })}
    </svg>
  )
}

function ListRow({ primary, secondary, right, rightSub }: { primary: string; secondary?: string; right: string; rightSub?: string }) {
  return (
    <div className="flex items-center justify-between gap-2 py-2 border-b border-slate-50 last:border-0">
      <div className="min-w-0">
        <p className="text-xs font-medium text-slate-700 truncate">{primary}</p>
        {secondary && <p className="text-[11px] text-slate-400 truncate">{secondary}</p>}
      </div>
      <div className="text-right shrink-0">
        <p className="text-xs font-semibold text-slate-800 tabular-nums">{right}</p>
        {rightSub && <p className="text-[11px] text-slate-400">{rightSub}</p>}
      </div>
    </div>
  )
}

function EmptyState({ text }: { text: string }) {
  return <p className="text-xs text-slate-400 py-6 text-center">{text}</p>
}

interface WidgetBodyProps {
  id: string
  stats: Props['stats']
  chartMonths: Props['chartMonths']
  catSlices: Slice[]
  statusSlices: Slice[]
  currencySlices: Slice[]
  weeklyRevenue: { label: string; revenue: number }[]
  topClients: ClientTotal[]
  overdueList: OverdueItem[]
  recentList: RecentItem[]
  dueSoonList: DueSoonItem[]
  monthRows: MonthRow[]
  invoiceCount: number
  color?: string
  goal: number
  onGoalChange: (v: number) => void
  note: string
  onNoteChange: (v: string) => void
}

function WidgetBody(p: WidgetBodyProps) {
  const { id, stats, chartMonths, catSlices, statusSlices, currencySlices, weeklyRevenue, topClients, overdueList, recentList, dueSoonList, monthRows, invoiceCount, color, goal, onGoalChange, note, onNoteChange } = p

  switch (id) {
    case 'stat-revenue':
      return <StatBody value={formatCurrency(stats.totalRevenue, 'CZK')} tint={color} icon={<TrendingUp className="h-4 w-4" />} />
    case 'stat-expenses':
      return <StatBody value={formatCurrency(stats.totalExpenses, 'CZK')} tint={color} icon={<TrendingDown className="h-4 w-4" />} />
    case 'stat-profit': {
      const positive = stats.netProfit >= 0
      return (
        <StatBody
          value={`${positive ? '+' : ''}${formatCurrency(stats.netProfit, 'CZK')}`}
          tint={positive ? '#16a34a' : '#dc2626'}
          valueClass={positive ? 'text-emerald-700' : 'text-red-600'}
          icon={<Wallet className="h-4 w-4" />}
        />
      )
    }
    case 'stat-vat':
      return <StatBody value={formatCurrency(stats.totalVat, 'CZK')} tint={color} icon={<Receipt className="h-4 w-4" />} />
    case 'stat-pending':
      return <StatBody value={formatCurrency(stats.totalPendingAndOverdue, 'CZK')} tint={color} icon={<AlertCircle className="h-4 w-4" />} />
    case 'stat-clients':
      return <StatBody value={String(stats.clientCount)} tint={color} icon={<Users className="h-4 w-4" />} />
    case 'stat-avg-invoice':
      return <StatBody value={formatCurrency(stats.avgInvoiceValue, 'CZK')} tint={color} icon={<Calculator className="h-4 w-4" />} />
    case 'stat-margin':
      return <StatBody value={`${stats.marginPct.toFixed(1)} %`} tint={color} icon={<Percent className="h-4 w-4" />} />

    case 'chart-revenue':
      return <RevenueExpensesChart months={chartMonths} color={color} />
    case 'chart-category':
      return catSlices.length === 0 ? <EmptyState text="Žádné výdaje" /> : <CategoryDonut slices={catSlices} />
    case 'chart-status':
      return statusSlices.length === 0 ? <EmptyState text="Žádné faktury" /> : <CategoryDonut slices={statusSlices} />
    case 'chart-currency':
      return currencySlices.length === 0 ? <EmptyState text="Žádné faktury" /> : <CategoryDonut slices={currencySlices} />
    case 'chart-weekly':
      return <WeeklyBarChart data={weeklyRevenue} color={color} />

    case 'list-overdue':
      return overdueList.length === 0 ? <EmptyState text="Nic po splatnosti" /> : (
        <div>{overdueList.map(i => (
          <ListRow key={i.id} primary={i.clientName} secondary={`#${i.invoiceNumber}`} right={formatCurrency(i.total, i.currency)} rightSub={`${i.daysOverdue} dní`} />
        ))}</div>
      )
    case 'list-top-clients':
      return topClients.length === 0 ? <EmptyState text="Zatím žádná data" /> : (
        <div>{topClients.map((c, i) => (
          <ListRow key={c.name} primary={`${i + 1}. ${c.name}`} right={formatCurrency(c.amount, 'CZK')} />
        ))}</div>
      )
    case 'list-recent':
      return recentList.length === 0 ? <EmptyState text="Zatím žádné faktury" /> : (
        <div>{recentList.map(i => (
          <ListRow key={i.id} primary={i.clientName} secondary={`#${i.invoiceNumber}`} right={formatCurrency(i.total, i.currency)}
            rightSub={i.status === 'paid' ? 'Zaplaceno' : i.status === 'sent' ? 'Odesláno' : i.status === 'draft' ? 'Koncept' : 'Storno'} />
        ))}</div>
      )
    case 'list-due-soon':
      return dueSoonList.length === 0 ? <EmptyState text="Nic splatného tento týden" /> : (
        <div>{dueSoonList.map(i => (
          <ListRow key={i.id} primary={i.clientName} secondary={`#${i.invoiceNumber}`} right={formatCurrency(i.total, i.currency)} rightSub={i.dueDate} />
        ))}</div>
      )

    case 'widget-goal': {
      const pct = goal > 0 ? Math.min(100, Math.round((stats.totalRevenue / goal) * 100)) : 0
      return (
        <div className="h-full flex flex-col justify-center gap-2">
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-500">{formatCurrency(stats.totalRevenue, 'CZK')}</span>
            <span className="text-slate-400">cíl {formatCurrency(goal, 'CZK')}</span>
          </div>
          <div className="h-2.5 rounded-full bg-slate-100 overflow-hidden">
            <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, backgroundColor: color ?? '#16a34a' }} />
          </div>
          <div className="flex items-center justify-between">
            <span className="text-lg font-bold text-slate-900">{pct}%</span>
            <input
              type="number"
              defaultValue={goal}
              onBlur={e => onGoalChange(Number(e.target.value) || 0)}
              className="w-24 text-xs text-right rounded-lg border border-slate-200 bg-white px-2 py-1 text-slate-700 focus:outline-none focus:ring-2 focus:ring-brand-soft"
            />
          </div>
        </div>
      )
    }
    case 'widget-note':
      return (
        <textarea
          defaultValue={note}
          onBlur={e => onNoteChange(e.target.value)}
          placeholder="Napiš si poznámku…"
          className="w-full h-full min-h-[80px] resize-none rounded-lg border-0 bg-transparent text-sm text-slate-700 placeholder:text-slate-300 focus:outline-none"
        />
      )
    case 'widget-clock':
      return <ClockWidget />
    case 'widget-quote': {
      const quote = QUOTES[new Date().getDate() % QUOTES.length]
      return (
        <div className="h-full flex items-center">
          <p className="text-sm text-slate-600 italic leading-relaxed">&ldquo;{quote}&rdquo;</p>
        </div>
      )
    }

    case 'table-monthly':
      return monthRows.length === 0 ? (
        <EmptyState text="Žádná data" />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-50">
                <th className="py-2 text-left text-xs font-medium text-slate-400">Měsíc</th>
                <th className="px-3 py-2 text-right text-xs font-medium text-slate-400">Faktur</th>
                <th className="px-3 py-2 text-right text-xs font-medium text-slate-400">Základ DPH</th>
                <th className="px-3 py-2 text-right text-xs font-medium text-slate-400">DPH</th>
                <th className="px-3 py-2 text-right text-xs font-medium text-slate-400">Fakturováno</th>
                <th className="py-2 text-right text-xs font-medium text-slate-400">Zaplaceno</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {monthRows.map(row => (
                <tr key={row.month} className="hover:bg-slate-50/50">
                  <td className="py-3 font-medium text-slate-800 capitalize">{row.label}</td>
                  <td className="px-3 py-3 text-right text-slate-500">{row.invoiceCount}</td>
                  <td className="px-3 py-3 text-right text-slate-600 tabular-nums">{formatCurrency(row.subtotal, 'CZK')}</td>
                  <td className="px-3 py-3 text-right text-amber-600 tabular-nums">{formatCurrency(row.vatAmount, 'CZK')}</td>
                  <td className="px-3 py-3 text-right text-slate-700 font-medium tabular-nums">{formatCurrency(row.total, 'CZK')}</td>
                  <td className="py-3 text-right text-emerald-600 font-semibold tabular-nums">{formatCurrency(row.paidTotal, 'CZK')}</td>
                </tr>
              ))}
            </tbody>
            <tfoot className="border-t border-slate-100 bg-slate-50/50">
              <tr>
                <td className="py-3 font-semibold text-slate-700">Celkem</td>
                <td className="px-3 py-3 text-right text-slate-600">{invoiceCount}</td>
                <td className="px-3 py-3 text-right font-semibold text-slate-700 tabular-nums">
                  {formatCurrency(monthRows.reduce((s, r) => s + r.subtotal, 0), 'CZK')}
                </td>
                <td className="px-3 py-3 text-right font-semibold text-amber-700 tabular-nums">
                  {formatCurrency(monthRows.reduce((s, r) => s + r.vatAmount, 0), 'CZK')}
                </td>
                <td className="px-3 py-3 text-right font-semibold text-slate-700 tabular-nums">
                  {formatCurrency(monthRows.reduce((s, r) => s + r.total, 0), 'CZK')}
                </td>
                <td className="py-3 text-right font-bold text-emerald-700 tabular-nums">
                  {formatCurrency(stats.totalRevenue, 'CZK')}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      )
    default:
      return null
  }
}

function ClockWidget() {
  const [now, setNow] = useState<Date | null>(null)
  useEffect(() => {
    setNow(new Date())
    const t = setInterval(() => setNow(new Date()), 1000 * 30)
    return () => clearInterval(t)
  }, [])
  if (!now) return null
  return (
    <div className="h-full flex flex-col justify-center">
      <p className="text-2xl font-bold text-slate-900 tabular-nums">{now.toLocaleTimeString('cs-CZ', { hour: '2-digit', minute: '2-digit' })}</p>
      <p className="text-xs text-slate-400 mt-0.5 capitalize">{now.toLocaleDateString('cs-CZ', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
    </div>
  )
}

