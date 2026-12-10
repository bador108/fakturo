'use client'

import { useState, useCallback, useEffect, useRef, type ComponentProps } from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { Plus, Trash2, FileDown, Search } from 'lucide-react'
import { Link, useRouter } from '@/i18n/navigation'
import { Input } from '@/components/ui/input'
import { DecimalInput } from '@/components/ui/decimal-input'
import { Select } from '@/components/ui/select'
import { DatePicker } from '@/components/ui/date-picker'
import { addDays, todayIso } from '@/components/ui/calendar-utils'
import { useToast } from '@/components/Toast'
import { useCountry } from '@/components/i18n/useCountry'
import { useInvoiceCountry } from '@/components/invoice/useInvoiceCountry'
import { calcTotals, cn, formatCurrency } from '@/lib/utils'
import { COUNTRIES, type CountryCode } from '@/lib/countries'
import type { InvoiceFormData, InvoiceItemDraft, Currency, VatRate } from '@/types'
import { DRAFT_EVENT, applyInvoiceDraft, consumePendingDraft, parseInvoiceDraft } from '@/lib/assistant/draft'
import { assistantCopy } from '@/lib/assistant/copy'
import type { AssistantLocale } from '@/lib/assistant/types'
import { authReturnHref, invoiceTransferTarget } from '@/lib/auth/return-to'
import { clearGeneratorDraft, createInvoiceTransfer, readGeneratorDraft, saveGeneratorDraft } from '@/lib/forms/invoice-transfer'
import { generatorCopy } from '@/lib/forms/generator-copy'
import { useGeneratorSession } from '@/lib/forms/use-generator-session'
import { applyClientQuery } from '@/lib/forms/client-query'
import { trackProductEvent } from '@/lib/analytics/product-events'
import { SavePrompt, useSavePrompt } from '@/components/generator/SavePrompt'
import type { SavePromptAnchor } from '@/lib/forms/save-prompt'

const CURRENCIES: Currency[] = ['CZK', 'EUR', 'USD', 'GBP', 'PLN']
// Sdílená pole appky zůstávají beze změny; v generátoru dostanou tokeny veřejného webu (fk-*),
// aby formulář ladil s homepage (teplá neutrální škála místo slate).
const fieldTone = 'border-fk-line-strong bg-fk-surface text-fk-ink placeholder:text-fk-subtle'
const labelTone = 'text-fk-body'
function Field({ className, labelClassName, ...props }: ComponentProps<typeof Input>) {
  return <Input {...props} className={cn(fieldTone, className)} labelClassName={cn(labelTone, labelClassName)} />
}
function Choice({ className, ...props }: ComponentProps<typeof Select>) {
  return <Select {...props} className={cn(fieldTone, className)} labelClassName={labelTone} />
}
function DateField(props: ComponentProps<typeof DatePicker>) {
  return <DatePicker {...props} labelClassName={labelTone} triggerClassName="border-fk-line-strong bg-fk-surface text-fk-ink hover:border-fk-subtle" />
}
const decimalClass = 'block w-full rounded-lg border border-fk-line-strong bg-fk-surface px-3 py-2 text-sm text-fk-ink placeholder:text-fk-subtle focus:outline-none focus:ring-2 focus:ring-brand focus:border-transparent transition aria-[invalid=true]:border-red-400'

// Prázdná faktura pro zemi návštěvníka: měna, základní sazba DPH, jednotka v jazyce stránky.
// Stránka je statická (vykreslená při buildu) — první render proto bez data (today = ''), jinak by se
// datum z buildu neshodovalo s dnešním v prohlížeči (chyby hydratace #418/#425). Datum doplní efekt níže.
function emptyForm(code: CountryCode, unit: string, today: string): InvoiceFormData {
  const c = COUNTRIES[code]
  return {
    invoice_type: 'faktura',
    sender_name: '', sender_address: '', sender_city: '', sender_zip: '', sender_country: code,
    sender_ico: '', sender_dic: '', sender_bank: '', sender_iban: '', sender_email: '', sender_phone: '',
    sender_logo_url: '', sender_business_registry: '', sender_web: '',
    client_name: '', client_address: '', client_city: '', client_zip: '', client_country: code, client_ico: '',
    client_dic: '', client_email: '',
    invoice_number: today ? `${today.slice(0, 4)}0001` : '', issue_date: today, duzp: today, due_date: today ? addDays(today, 14) : '',
    variable_symbol: '', payment_method: 'bank_transfer',
    currency: c.currency, vat_payer: c.vatIdLabel !== null, reverse_charge: false, notes: '',
    items: [{ description: '', quantity: 1, unit, unit_price: 0, vat_rate: c.vatRates[0] }],
  }
}

export default function GeneratorPage() {
  const t = useTranslations('generator')
  const tf = useTranslations('invoiceForm')
  const locale = useLocale() as AssistantLocale
  const { country, ready } = useCountry()
  const [form, setForm] = useState<InvoiceFormData>(() => emptyForm(country, tf('defaultUnit'), ''))
  const [currentVatRate, setCurrentVatRate] = useState<VatRate>(COUNTRIES[country].vatRates[0])
  const [loading, setLoading] = useState(false)
  const [assistantDraftApplied, setAssistantDraftApplied] = useState(false)
  const initializedCountry = useRef<string | null>(null)
  const initializedScope = useRef<string | null | undefined>(undefined)
  const dirty = useRef(false)
  const skipSave = useRef(false)
  const currentForm = useRef(form)
  currentForm.current = form
  const started = useRef(false)
  const [restored, setRestored] = useState(false)
  const [cacheFailed, setCacheFailed] = useState(false)
  const [transferring, setTransferring] = useState(false)
  const router = useRouter()
  const copy = generatorCopy(locale)
  const resetSavePrompt = useRef<() => void>(() => {})
  const session = useGeneratorSession(() => {
    dirty.current = false
    initializedCountry.current = null
    initializedScope.current = undefined
    setAssistantDraftApplied(false)
    setRestored(false)
    setAresLoading(null)
    setAresError(null)
    resetSavePrompt.current()
    setForm(emptyForm(country, tf('defaultUnit'), todayIso()))
  })
  const savePrompt = useSavePrompt(session, locale)
  resetSavePrompt.current = savePrompt.reset
  const [aresLoading, setAresLoading] = useState<'sender' | 'client' | null>(null)
  const [aresError, setAresError] = useState<'sender' | 'client' | null>(null)
  const { showError, clearKind } = useToast()
  const { sender, hasVat, vatName, vatRates, senderIds, clientIds } = useInvoiceCountry(form.sender_country, form.client_country)
  const money = (n: number) => formatCurrency(n, form.currency, sender.formatLocale)

  // Země z cookie je známá až v prohlížeči — prázdný formulář přizpůsobit jí.
  // Odkazy z článků můžou rovnou předvolit typ dokladu (?typ=zalohova) nebo neplátce DPH (?neplatce=1).
  useEffect(() => {
    if (!ready || session.status !== 'ready' || session.scope === undefined || (initializedCountry.current === country && initializedScope.current === session.scope)) return
    initializedCountry.current = country
    initializedScope.current = session.scope
    const params = new URLSearchParams(window.location.search)
    const preset = emptyForm(country, tf('defaultUnit'), todayIso())
    if (params.get('typ') === 'zalohova') preset.invoice_type = 'zalohova'
    if (params.get('neplatce') === '1') preset.vat_payer = false
    const draft = params.get('faktikDraft') === '1' ? consumePendingDraft(session.scope ?? undefined) : null
    const cached = readGeneratorDraft(session.scope)
    const next = applyClientQuery(draft ? applyInvoiceDraft(preset, draft, tf('defaultUnit')) : cached ?? preset, params)
    dirty.current = !!draft || !!cached
    skipSave.current = !!draft || !!cached
    currentForm.current = next
    setForm(next)
    setCurrentVatRate(next.items[0]?.vat_rate ?? COUNTRIES[country].vatRates[0])
    setRestored(!draft && !!cached)
    setAssistantDraftApplied(!!draft)
    if (params.has('faktikDraft')) {
      params.delete('faktikDraft')
      const query = params.toString()
      window.history.replaceState(window.history.state, '', `${window.location.pathname}${query ? `?${query}` : ''}${window.location.hash}`)
    }
  }, [ready, country, tf, session.status, session.scope])

  useEffect(() => {
    if (!ready || session.status !== 'ready') return
    const receive = (event: Event) => {
      if ((event as CustomEvent).detail?.assistant_scope !== (session.scope ?? undefined)) return
      const draft = parseInvoiceDraft((event as CustomEvent).detail)
      if (!draft) return
      event.preventDefault()
      dirty.current = true
      setForm(f => applyInvoiceDraft(f, draft, tf('defaultUnit')))
      if (draft.items[0]?.vat_rate !== null) setCurrentVatRate(draft.items[0].vat_rate)
      setAssistantDraftApplied(true)
    }
    window.addEventListener(DRAFT_EVENT, receive)
    return () => window.removeEventListener(DRAFT_EVENT, receive)
  }, [ready, tf, session.status, session.scope])

  useEffect(() => {
    if (!dirty.current || session.status !== 'ready' || session.scope === undefined || initializedScope.current !== session.scope) return
    if (skipSave.current) { skipSave.current = false; return }
    setCacheFailed(!saveGeneratorDraft(form, session.scope))
  }, [form, session.scope, session.status])

  useEffect(() => {
    const flush = () => {
      // Flush only to the last verified account's key, including while a return
      // from the background is being verified. This never restores unverified data.
      if (dirty.current && session.scope !== undefined && initializedScope.current === session.scope) saveGeneratorDraft(currentForm.current, session.scope)
    }
    const hidden = () => { if (document.visibilityState === 'hidden') flush() }
    window.addEventListener('pagehide', flush)
    window.addEventListener('blur', flush)
    document.addEventListener('visibilitychange', hidden)
    return () => {
      window.removeEventListener('pagehide', flush)
      window.removeEventListener('blur', flush)
      document.removeEventListener('visibilitychange', hidden)
    }
  }, [session.scope])

  useEffect(() => {
    const resume = (event: PageTransitionEvent) => {
      if (event.persisted) {
        // An imported source may have been cleared while this page was frozen
        // in the browser's back/forward cache. Re-read storage after verification.
        initializedCountry.current = null
        dirty.current = false
      }
    }
    window.addEventListener('pageshow', resume)
    return () => window.removeEventListener('pageshow', resume)
  }, [])

  const markEdited = useCallback(() => {
    dirty.current = true
    if (!started.current) {
      started.current = true
      trackProductEvent('generator_started', { locale })
    }
  }, [locale])

  const set = useCallback(<K extends keyof InvoiceFormData>(key: K, value: InvoiceFormData[K]) => {
    markEdited()
    setForm(f => ({ ...f, [key]: value }))
  }, [markEdited])

  const setItem = useCallback((index: number, field: keyof InvoiceItemDraft, value: string | number) => {
    markEdited()
    setForm(f => {
      const items = f.items.map((item, i) =>
        i === index ? { ...item, [field]: field === 'description' || field === 'unit' ? value : Number(value) } : item
      )
      return { ...f, items }
    })
  }, [markEdited])

  function applyVatRateToAllItems(rate: VatRate) {
    markEdited()
    setCurrentVatRate(rate)
    setForm(f => ({ ...f, items: f.items.map(item => ({ ...item, vat_rate: rate })) }))
  }

  const addItem = () => { markEdited(); setForm(f => ({ ...f, items: [...f.items, { description: '', quantity: 1, unit: tf('defaultUnit'), unit_price: 0, vat_rate: currentVatRate }] })) }
  const removeItem = (i: number) => { markEdited(); setForm(f => ({ ...f, items: f.items.filter((_, idx) => idx !== i) })) }

  const { subtotal, total, vatBreakdown } = calcTotals(form.items, form.vat_payer, form.reverse_charge)
  // A disabled download button says exactly which name is still missing.
  const missingSender = !form.sender_name.trim()
  const missingClient = !form.client_name.trim()
  const missingName = missingSender && missingClient ? t('missingBoth') : missingSender ? t('missingSender') : missingClient ? t('missingClient') : ''
  const decimalSeparator: ',' | '.' = locale === 'en' ? '.' : ','
  const itemLabel = 'text-xs md:sr-only'

  async function lookupAres(type: 'sender' | 'client') {
    const ico = type === 'sender' ? form.sender_ico : form.client_ico
    if (!ico) return
    const requestScope = initializedScope.current
    markEdited()
    setAresLoading(type)
    setAresError(null)
    try {
      const res = await fetch(`/api/ares?ico=${encodeURIComponent(ico)}`)
      if (!res.ok) { setAresError(type); return }
      const data = await res.json()
      if (initializedScope.current !== requestScope) return
      if (type === 'sender') {
        setForm(f => ({ ...f, sender_name: data.name || f.sender_name, sender_address: data.address || f.sender_address, sender_city: data.city || f.sender_city, sender_zip: data.zip || f.sender_zip, sender_dic: data.dic || f.sender_dic }))
      } else {
        setForm(f => ({ ...f, client_name: data.name || f.client_name, client_address: data.address || f.client_address, client_city: data.city || f.client_city, client_zip: data.zip || f.client_zip }))
      }
    } catch { setAresError(type) }
    finally { setAresLoading(null) }
  }

  async function downloadPdf(anchor: SavePromptAnchor) {
    const requestScope = initializedScope.current
    setLoading(true)
    clearKind('error')
    try {
      // Jazyk PDF = jazyk stránky
      const res = await fetch('/api/pdf/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, language: locale }),
      })
      if (!res.ok) {
        const data = await res.json().catch(() => null)
        showError(data?.error ?? t('pdfFailed'))
        return
      }
      const blob = await res.blob()
      if (initializedScope.current !== requestScope) return
      const fileName = res.headers.get('content-disposition')?.match(/filename="([^"]+)"/)?.[1] ?? `${form.invoice_number}.pdf`
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = fileName
      a.click()
      URL.revokeObjectURL(url)
      trackProductEvent('generator_pdf_downloaded', { locale, invoice_type: form.invoice_type === 'zalohova' ? 'zalohova' : 'faktura' })
      savePrompt.downloaded(anchor, requestScope)
    } finally {
      setLoading(false)
    }
  }

  async function continueInAccount(placement?: 'save_prompt') {
    if (transferring) return
    setTransferring(true)
    try {
      const verifiedScope = await session.verify()
      // A focus/account change can invalidate the form while verification is pending.
      if (initializedScope.current !== verifiedScope) { showError(copy.sessionFailed); return }
      if (!saveGeneratorDraft(form, verifiedScope)) { showError(copy.storageFailed); return }
      const id = createInvoiceTransfer({ ...form, language: locale }, verifiedScope)
      if (!id) { showError(copy.storageFailed); return }
      trackProductEvent('generator_transfer_started', placement ? { locale, placement } : { locale })
      const target = invoiceTransferTarget(id)
      router.push(verifiedScope ? target : authReturnHref('/sign-up', target))
    } catch { showError(copy.sessionFailed) }
    finally { setTransferring(false) }
  }

  function forgetDraft() {
    if (session.scope === undefined || session.status !== 'ready') return
    clearGeneratorDraft(session.scope)
    dirty.current = false
    setRestored(false)
    setAssistantDraftApplied(false)
    setCacheFailed(false)
    savePrompt.reset()
    const reset = emptyForm(country, tf('defaultUnit'), todayIso())
    setCurrentVatRate(reset.items[0].vat_rate)
    setForm(reset)
  }

  const aresButton = (type: 'sender' | 'client', ico: string) => (
    <>
      <button type="button" onClick={() => lookupAres(type)} disabled={!ico || aresLoading === type} className="flex items-center gap-1 text-xs font-medium text-fk-accent-strong hover:underline disabled:opacity-40">
        <Search className="h-3 w-3" />{aresLoading === type ? tf('aresLoading') : tf('aresLookup')}
      </button>
      {aresError === type && <p className="text-xs text-red-500">{tf('aresNotFound')}</p>}
    </>
  )

  return (
    <div className="min-h-screen bg-fk-canvas text-fk-ink">
      <header className="bg-fk-canvas/90 backdrop-blur border-b border-fk-line sticky top-0 z-10">
        {/* Vpravo na mobilu zůstává místo pro Faktíka přichyceného k okraji, ať nepřekryje tlačítko. */}
        <div className="max-w-5xl mx-auto py-3 pl-4 pr-12 sm:px-4 flex items-center justify-between">
          <Link href="/" className="text-lg font-bold text-fk-ink tracking-tight">Fakturo</Link>
          <div className="flex items-center gap-3">
            <span className="hidden sm:inline text-sm text-fk-muted">{t('badge')}</span>
            <button type="button" onClick={() => continueInAccount()} disabled={transferring || session.status !== 'ready'} className="text-sm bg-fk-accent text-white px-3 py-1.5 rounded-fk-control hover:bg-fk-accent-strong transition font-medium disabled:opacity-50">
              {copy.continue}
            </button>
          </div>
        </div>
      </header>

      <section className="max-w-5xl mx-auto px-4 py-8 space-y-6">
        {session.status === 'unavailable' && <div role="alert" className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-fk-body"><p>{copy.sessionFailed}</p><button type="button" onClick={() => { void session.verify().catch(() => {}) }} className="mt-2 text-fk-accent-strong underline">{copy.continue}</button></div>}
        {/* Public page information is visible before session verification; only draft data needs the privacy boundary below. */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight text-fk-ink">{t('title')}</h2>
            <p className="text-sm text-fk-muted mt-0.5">{t('subtitle')}</p>
          </div>
          <div className="flex flex-col items-start gap-1.5 sm:items-end">
            <button
              onClick={() => downloadPdf('top')}
              disabled={session.status !== 'ready' || loading || !!missingName}
              aria-describedby={missingName ? 'pdf-missing-top' : undefined}
              className="inline-flex items-center gap-2 bg-fk-accent text-white px-4 py-2.5 rounded-xl text-sm font-medium hover:bg-fk-accent-strong transition shadow-sm shadow-fk-accent/20 disabled:opacity-50"
            >
              <FileDown className="h-4 w-4" />
              {loading ? t('generating') : t('download')}
            </button>
            {missingName && session.status === 'ready' && <p id="pdf-missing-top" className="text-xs text-amber-700">{missingName}</p>}
          </div>
        </div>
        {savePrompt.visible === 'top' && <SavePrompt copy={savePrompt.copy} busy={transferring} onSave={() => continueInAccount('save_prompt')} onClose={savePrompt.dismiss} />}

        <fieldset disabled={session.status !== 'ready'} className="min-w-0 space-y-6" style={session.status !== 'ready' ? { visibility: 'hidden' } : undefined}>
        <div className="rounded-fk-card border border-fk-line bg-fk-surface px-4 py-3 text-xs text-fk-muted space-y-2">
          <p>{copy.localDraft}</p>
          {restored && <p role="status" className="text-fk-accent-strong">{copy.restored}</p>}
          {cacheFailed && <p role="alert" className="text-amber-700">{copy.storageFailed}</p>}
          <button type="button" onClick={forgetDraft} className="text-fk-body underline underline-offset-2">{copy.clear}</button>
        </div>

        {assistantDraftApplied && <p role="status" className="rounded-fk-card border border-fk-line bg-fk-surface px-4 py-3 text-sm text-fk-body">{assistantCopy(locale).draftApplied}</p>}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4 p-5 bg-fk-surface rounded-fk-card border border-fk-line shadow-fk-card">
          <Choice label={tf('docType')} value={form.invoice_type} onChange={e => set('invoice_type', e.target.value as InvoiceFormData['invoice_type'])}>
            <option value="faktura">{tf('types.faktura')}</option>
            <option value="zalohova">{tf('types.zalohova')}</option>
          </Choice>
          <Field label={tf('invoiceNumber')} value={form.invoice_number} onChange={e => set('invoice_number', e.target.value)} />
          <Choice label={tf('currency')} value={form.currency} onChange={e => set('currency', e.target.value as Currency)}>
            {[sender.currency, ...CURRENCIES.filter(c => c !== sender.currency)].map(c => <option key={c} value={c}>{c}</option>)}
          </Choice>
          <DateField label={tf('issueDate')} value={form.issue_date} onChange={v => set('issue_date', v)}
            shortcuts={[{ label: tf('today'), value: todayIso() }, { label: tf('yesterday'), value: addDays(todayIso(), -1) }]} />
          <DateField label={tf('dueDate')} value={form.due_date} onChange={v => set('due_date', v)}
            shortcuts={[7, 14, 30].map(n => ({ label: tf('inDays', { n }), value: addDays(form.issue_date, n) }))} />
        </div>

        <div className="grid md:grid-cols-2 gap-5">
          <section className="p-5 bg-fk-surface rounded-fk-card border border-fk-line shadow-fk-card space-y-4">
            <h3 className="font-semibold text-fk-ink-2">{t('supplier')}</h3>
            <div className="space-y-1">
              <Field label={senderIds.company} value={form.sender_ico} onChange={e => set('sender_ico', e.target.value)} />
              {sender.registry === 'ares' && aresButton('sender', form.sender_ico)}
            </div>
            <Field label={tf('name')} value={form.sender_name} onChange={e => set('sender_name', e.target.value)} />
            <Field label={tf('address')} value={form.sender_address} onChange={e => set('sender_address', e.target.value)} />
            <div className="grid grid-cols-2 gap-3">
              <Field label={tf('city')} value={form.sender_city} onChange={e => set('sender_city', e.target.value)} />
              <Field label={tf('zip')} value={form.sender_zip} onChange={e => set('sender_zip', e.target.value)} />
            </div>
            {senderIds.vat && <Field label={senderIds.vat} value={form.sender_dic} onChange={e => set('sender_dic', e.target.value)} />}
            <Field label={tf('iban')} placeholder={tf('ibanPlaceholder')} value={form.sender_iban} onChange={e => set('sender_iban', e.target.value)} />
            <div className="grid grid-cols-2 gap-3">
              <Field label={tf('senderEmail')} type="email" value={form.sender_email} onChange={e => set('sender_email', e.target.value)} />
              <Field label={tf('phone')} value={form.sender_phone} onChange={e => set('sender_phone', e.target.value)} />
            </div>
          </section>

          <section className="p-5 bg-fk-surface rounded-fk-card border border-fk-line shadow-fk-card space-y-4">
            <h3 className="font-semibold text-fk-ink-2">{t('customer')}</h3>
            <div className="space-y-1">
              <Field label={clientIds.company} value={form.client_ico} onChange={e => set('client_ico', e.target.value)} />
              {sender.registry === 'ares' && aresButton('client', form.client_ico)}
            </div>
            <Field label={tf('name')} value={form.client_name} onChange={e => set('client_name', e.target.value)} />
            <Field label={tf('address')} value={form.client_address} onChange={e => set('client_address', e.target.value)} />
            <div className="grid grid-cols-2 gap-3">
              <Field label={tf('city')} value={form.client_city} onChange={e => set('client_city', e.target.value)} />
              <Field label={tf('zip')} value={form.client_zip} onChange={e => set('client_zip', e.target.value)} />
            </div>
          </section>
        </div>

        <section className="p-5 bg-fk-surface rounded-fk-card border border-fk-line shadow-fk-card space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-semibold text-fk-ink-2">{tf('items')}</h3>
            {hasVat ? (
              <div className="flex flex-wrap items-center gap-3">
                {/* Většina OSVČ plátci DPH nejsou — bez přepínače by generátor vystavil jen daňový doklad */}
                <label className="flex items-center gap-2 text-sm text-fk-body cursor-pointer select-none">
                  <input type="checkbox" checked={form.vat_payer} onChange={e => set('vat_payer', e.target.checked)} className="h-4 w-4 accent-brand" />
                  {tf('vatPayer', { vat: vatName })}
                </label>
                {form.vat_payer && (
                  <Choice label="" aria-label={tf('vatAllAria', { vat: vatName })} className="w-40" value={currentVatRate} onChange={e => applyVatRateToAllItems(Number(e.target.value))}>
                    {vatRates.map(r => <option key={r} value={r}>{tf('vatOption', { vat: vatName, rate: r })}</option>)}
                  </Choice>
                )}
              </div>
            ) : (
              <p className="text-xs text-fk-muted">{tf('noVat')}</p>
            )}
          </div>
          <div className="hidden md:grid grid-cols-[1fr_80px_90px_110px_40px] gap-3 text-xs font-medium text-fk-muted uppercase tracking-wider pb-1 border-b border-fk-line">
            <span>{tf('colDescription')}</span><span>{tf('colQty')}</span><span>{tf('colUnit')}</span><span className="text-right">{tf('colPrice')}</span><span />
          </div>
          {form.items.map((item, i) => (
            <div key={i} className="grid grid-cols-6 gap-3 items-end border-b border-fk-line pb-4 last:border-b-0 last:pb-0 md:grid-cols-[1fr_80px_90px_110px_40px] md:border-b-0 md:pb-0">
              <div className="col-span-5 row-start-1 md:col-span-1 md:row-start-auto">
                <Field label={tf('colDescription')} labelClassName={itemLabel} placeholder={tf('itemPlaceholder')} aria-label={tf('itemPlaceholder')} value={item.description} onChange={e => setItem(i, 'description', e.target.value)} />
              </div>
              <label className="col-span-2 flex flex-col gap-1 md:col-span-1">
                <span className={`font-medium text-fk-body ${itemLabel}`}>{tf('colQty')}</span>
                <DecimalInput aria-label={tf('colQty')} decimalSeparator={decimalSeparator} value={item.quantity} onValueChange={v => setItem(i, 'quantity', v)} className={decimalClass} />
              </label>
              <div className="col-span-2 md:col-span-1">
                <Field label={tf('unitLabel')} labelClassName={itemLabel} placeholder={tf('defaultUnit')} aria-label={tf('unitLabel')} value={item.unit} onChange={e => setItem(i, 'unit', e.target.value)} />
              </div>
              <label className="col-span-2 flex flex-col gap-1 md:col-span-1">
                <span className={`font-medium text-fk-body ${itemLabel}`}>{tf('colPrice')}</span>
                <DecimalInput aria-label={tf('priceAria')} decimalSeparator={decimalSeparator} value={item.unit_price} onValueChange={v => setItem(i, 'unit_price', v)} className={`${decimalClass} text-right`} />
              </label>
              <button type="button" onClick={() => removeItem(i)} disabled={form.items.length === 1} aria-label={tf('removeItem', { n: i + 1 })} className="col-start-6 row-start-1 grid h-10 w-10 place-items-center justify-self-end text-fk-subtle hover:text-red-500 transition disabled:opacity-30 md:col-start-auto md:row-start-auto md:justify-self-auto">
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
          <button type="button" onClick={addItem} className="flex items-center gap-1.5 text-sm font-medium text-fk-accent-strong hover:underline">
            <Plus className="h-4 w-4" />{tf('addItem')}
          </button>
          <div className="mt-4 flex flex-col items-end gap-1 text-sm">
            {form.vat_payer && (
              <>
                <div className="flex gap-8 text-fk-muted">
                  <span>{tf('vatBase', { vat: vatName })}</span>
                  <span className="w-32 text-right font-mono">{money(subtotal)}</span>
                </div>
                {vatBreakdown.map(b => (
                  <div key={b.rate} className="flex gap-8 text-fk-muted">
                    <span>{tf('vatRow', { vat: vatName, rate: b.rate })}</span>
                    <span className="w-32 text-right font-mono">{money(b.vat)}</span>
                  </div>
                ))}
              </>
            )}
            <div className="flex gap-8 font-bold text-fk-ink text-base border-t border-fk-line pt-2 mt-1">
              <span>{tf('total')}</span>
              <span className="w-32 text-right font-mono">{money(total)}</span>
            </div>
          </div>
        </section>

        <section className="p-5 bg-fk-surface rounded-fk-card border border-fk-line shadow-fk-card">
          <label className="block text-sm font-medium text-fk-body mb-2">{tf('notes')}</label>
          <textarea rows={3} value={form.notes} onChange={e => set('notes', e.target.value)}
            placeholder={tf('notesPlaceholder')}
            className="w-full rounded-lg border border-fk-line-strong bg-fk-surface px-3 py-2 text-sm text-fk-ink placeholder:text-fk-subtle focus:outline-none focus:ring-2 focus:ring-brand resize-none"
          />
        </section>

        <div className="bg-fk-accent-tint border border-fk-accent-soft rounded-fk-card p-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="font-semibold text-fk-ink">{t('ctaTitle')}</p>
            <p className="text-sm text-fk-accent-strong mt-1">{copy.transferNote}</p>
          </div>
          <button type="button" onClick={() => continueInAccount()} disabled={transferring} className="bg-fk-accent text-white px-5 py-2.5 rounded-xl text-sm font-medium hover:bg-fk-accent-strong transition shadow-sm disabled:opacity-50">
            {copy.continue}
          </button>
        </div>

        <div className="pb-8 flex flex-col items-center gap-2">
          <button
            onClick={() => downloadPdf('bottom')}
            disabled={loading || !!missingName}
            aria-describedby={missingName ? 'pdf-missing-bottom' : undefined}
            className="inline-flex items-center gap-2 bg-fk-accent text-white px-6 py-3 rounded-xl text-sm font-medium hover:bg-fk-accent-strong transition shadow-sm shadow-fk-accent/20 disabled:opacity-50"
          >
            <FileDown className="h-4 w-4" />
            {loading ? t('generatingPdf') : t('downloadFree')}
          </button>
          {missingName && <p id="pdf-missing-bottom" className="text-sm text-amber-700 text-center">{missingName}</p>}
        </div>
        {savePrompt.visible === 'bottom' && <div className="pb-8" style={{ marginTop: '-0.75rem' }}><SavePrompt copy={savePrompt.copy} busy={transferring} onSave={() => continueInAccount('save_prompt')} onClose={savePrompt.dismiss} /></div>}
        </fieldset>
      </section>
    </div>
  )
}
