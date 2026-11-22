'use client'

import { useState, useCallback, useEffect, useMemo, useRef, type ReactNode } from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { Check, Plus, Trash2, Save, Send, FileDown, Search, Mail, Copy, FileText, User, Download, Link2, TriangleAlert, ShieldCheck } from 'lucide-react'
import { Link, useRouter } from '@/i18n/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { DatePicker } from '@/components/ui/date-picker'
import { addDays, todayIso } from '@/components/ui/calendar-utils'
import { ItemTemplatesPicker } from '@/components/ItemTemplatesPicker'
import { ClientPicker } from '@/components/ClientPicker'
import { useToast } from '@/components/Toast'
import { useConfirmDialog } from '@/components/ui/confirm-dialog'
import { useFormat } from '@/components/i18n/AppCountry'
import { calcTotals } from '@/lib/utils'
import { invoiceIssues } from '@/lib/invoiceValidation'
import { COUNTRY_CODES, LOCALES, LOCALE_NATIVE_NAMES, getCountry, isLocale, type Locale } from '@/lib/countries'
import { InvoiceSummary } from './InvoiceSummary'
import { SendInvoiceModal } from './SendInvoiceModal'
import { InvoiceLockBanner } from './InvoiceLockBanner'
import { useInvoiceCountry } from './useInvoiceCountry'
import { DRAFT_EVENT, applyInvoiceDraft, parseInvoiceDraft, consumePendingDraft } from '@/lib/assistant/draft'
import { assistantCopy } from '@/lib/assistant/copy'
import { browserFormStorage, clearFormCache, formFingerprint, readFormCache, sanitizeInvoiceFormData, saveFormCache } from '@/lib/forms/form-cache'
import { useAccountFormSession } from '@/lib/forms/use-account-form-session'
import { formDraftCopy } from '@/lib/forms/form-copy'
import { LocalDraftNotice, type LocalDraftNoticeState } from '@/components/forms/LocalDraftNotice'
import { claimInvoiceTransfer, completeInvoiceTransfer } from '@/lib/forms/invoice-transfer'
import { generatorCopy } from '@/lib/forms/generator-copy'
import { trackProductEvent } from '@/lib/analytics/product-events'
import { FirstInvoiceCelebration } from '@/components/onboarding/FirstInvoiceCelebration'
import { markFirstInvoiceCelebration, readOnboardingPreference, takeFirstInvoiceCelebration, writeOnboardingPreference } from '@/lib/onboarding'
import { SAVED_FEEDBACK_MS, markJustSaved, savedToastDetail, takeJustSaved } from '@/lib/invoices/save-feedback'
import type { InvoiceFormData, InvoiceItemDraft, Currency, VatRate, InvoiceType, InvoiceStatus, SenderProfile, Client } from '@/types'

interface InvoiceFormProps {
  defaultValues?: Partial<InvoiceFormData>
  invoiceId?: string
  publicToken?: string
  nextInvoiceNumber: string
  plan?: string
  assistantScope?: string
  generatorTransferId?: string
  /** panel pod hlavičkou (např. časová osa upomínek u odeslané faktury) */
  aside?: ReactNode
  /** stav uloženého dokladu — vystavený je uzamčený */
  status?: InvoiceStatus
  /** původní doklad u opravného dokladu / zálohová faktura u DDPP */
  related?: { id: string; number: string } | null
}

const CURRENCIES: Currency[] = ['CZK', 'EUR', 'USD', 'GBP', 'PLN']

// Při změně země dodavatele: sazby DPH, které tam neplatí, přepnout na základní sazbu,
// v USA bez DPH a měnu posunout na tamní, pokud byla domácí měna předchozí země.
function adaptToSender(f: InvoiceFormData, code: string, allowCurrency: (c: Currency) => boolean): InvoiceFormData {
  const prev = getCountry(f.sender_country)
  const next = getCountry(code)
  const switchCurrency = f.currency === prev.currency && allowCurrency(next.currency)
  return {
    ...f,
    sender_country: code,
    currency: switchCurrency ? next.currency : f.currency,
    vat_payer: next.vatIdLabel === null ? false : f.vat_payer,
    items: f.items.map(i => (next.vatRates.includes(i.vat_rate) ? i : { ...i, vat_rate: next.vatRates[0] })),
  }
}

export function InvoiceForm({ defaultValues, invoiceId, publicToken, nextInvoiceNumber, plan = 'free', assistantScope, generatorTransferId, aside, status = 'draft', related = null }: InvoiceFormProps) {
  const t = useTranslations('invoiceForm')
  const tCountry = useTranslations('country')
  const locale = useLocale() as Locale
  const { country: home, date } = useFormat()
  const router = useRouter()
  const { showError, showSuccess } = useToast()
  const { askText } = useConfirmDialog()

  const isProPlan = plan === 'pro'
  const isPaidPlan = plan === 'start' || plan === 'pro'
  // Free plán fakturuje jen v domácí měně země uživatele (stejně hlídá API)
  // Měnu, kterou upravovaná faktura už má, nechat vždy povolenou (např. staré faktury v Kč po změně země)
  const originalCurrency = invoiceId ? defaultValues?.currency : undefined
  const currencyAllowed = useCallback(
    (c: Currency) => isPaidPlan || c === home.currency || c === originalCurrency,
    [isPaidPlan, home.currency, originalCurrency],
  )

  const [linkCopied, setLinkCopied] = useState(false)
  const [saving, setSaving] = useState(false)
  const [copying, setCopying] = useState(false)
  const [converting, setConverting] = useState(false)
  const [generatingPdf, setGeneratingPdf] = useState(false)
  const [sendModal, setSendModal] = useState(false)
  const [aresLoading, setAresLoading] = useState<'sender' | 'client' | null>(null)
  const [aresError, setAresError] = useState<'sender' | 'client' | null>(null)
  const [viesLoading, setViesLoading] = useState(false)
  const [viesResult, setViesResult] = useState<null | {
    status: 'valid' | 'invalid' | 'invalid_input' | 'unavailable'
    name?: string
    forVat: string
  }>(null)
  const viesRequestId = useRef(0)
  const [senderProfiles, setSenderProfiles] = useState<SenderProfile[]>([])
  const [cnbRates, setCnbRates] = useState<Record<string, number>>({})
  // Dokud se kurzy načítají, varování o chybějícím kurzu ČNB neukazujeme
  const [cnbLoaded, setCnbLoaded] = useState(false)
  const [vatHint, setVatHint] = useState<Record<number, string>>({})
  // Chybějící údaje se ukazují u polí až po pokusu o vystavení, pak se přepočítávají při psaní
  const [showIssues, setShowIssues] = useState(false)
  const [assistantDraftApplied, setAssistantDraftApplied] = useState(false)
  // „✓ Uloženo“ na tlačítku konceptu krátce po úspěšném uložení; pochvala po první faktuře
  const [savedFlash, setSavedFlash] = useState(false)
  const savedFlashTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const [celebrate, setCelebrate] = useState(false)

  const [form, setForm] = useState<InvoiceFormData>(() => {
    const base: InvoiceFormData = {
      invoice_type: 'faktura',
      sender_name: '', sender_address: '', sender_city: '', sender_zip: '',
      sender_country: home.code,
      sender_ico: '', sender_dic: '', sender_bank: '', sender_iban: '',
      sender_email: '', sender_phone: '', sender_logo_url: '', sender_business_registry: '', sender_web: '',
      client_name: '', client_address: '', client_city: '', client_zip: '',
      client_country: home.code,
      client_ico: '', client_dic: '', client_email: '',
      invoice_number: nextInvoiceNumber,
      issue_date: todayIso(),
      duzp: todayIso(),
      due_date: addDays(todayIso(), 14),
      variable_symbol: '',
      payment_method: 'bank_transfer',
      currency: home.currency,
      vat_payer: home.vatIdLabel !== null,
      reverse_charge: false,
      notes: '',
      items: [{ description: '', quantity: 1, unit: t('defaultUnit'), unit_price: 0, vat_rate: home.vatRates[0] }],
      accent_color: '#0c0c0e',
      language: null,
      ...defaultValues,
    }
    // Profil dodavatele může být z jiné země než uživatel — sazby a měna podle něj
    return base.sender_country === home.code || invoiceId ? base : adaptToSender(base, base.sender_country, currencyAllowed)
  })

  const rules = useInvoiceCountry(form.sender_country, form.client_country)
  const { sender, hasVat, vatName, vatRates, senderIds, clientIds, regionName } = rules
  const [currentVatRate, setCurrentVatRate] = useState<VatRate>(form.items[0]?.vat_rate ?? vatRates[0])
  const docLocale: Locale = isLocale(form.language) ? form.language : locale
  const locked = !!invoiceId && status !== 'draft' && form.invoice_type !== 'nabidka'

  const initialForm = useRef(form)
  const latestForm = useRef(form)
  latestForm.current = form
  const baseline = useMemo(() => invoiceId ? formFingerprint(sanitizeInvoiceFormData({ ...initialForm.current, ...defaultValues })) : '', [invoiceId, defaultValues])
  const cacheRecord = `invoice:${invoiceId ?? 'new'}`
  const cacheInitialized = useRef(false)
  const assistantPriority = useRef(false)
  const source = useRef<'invoice_form' | 'generator' | 'faktik'>('invoice_form')
  const persisted = useRef<string | null>(null)
  const savingComplete = useRef(false)
  const savingLock = useRef(false)
  const persistenceGeneration = useRef(0)
  const [draftNotice, setDraftNotice] = useState<LocalDraftNoticeState>(null)
  const [transferNotice, setTransferNotice] = useState<'transferred' | 'invalidTransfer' | 'planRestriction' | null>(null)
  const session = useAccountFormSession(assistantScope, () => {
    if (assistantScope) clearFormCache(browserFormStorage(), assistantScope, cacheRecord)
    setForm(initialForm.current)
    setSenderProfiles([])
    setSendModal(false)
    setAssistantDraftApplied(false)
    setDraftNotice(null)
    setTransferNotice(null)
    cacheInitialized.current = false
  })
  const persist = useCallback((value: InvoiceFormData) => {
    if (!assistantScope || locked || !session.canPersist() || savingComplete.current || !cacheInitialized.current) return false
    const fingerprint = formFingerprint(value)
    if (fingerprint === formFingerprint(initialForm.current)) {
      if (persisted.current !== null) { clearFormCache(browserFormStorage(), assistantScope, cacheRecord); persisted.current = null; setDraftNotice(null) }
      return true
    }
    if (fingerprint === persisted.current) return true
    const saved = saveFormCache(browserFormStorage(), assistantScope, cacheRecord, baseline, value, sanitizeInvoiceFormData, Date.now(), source.current)
    if (saved) persisted.current = fingerprint
    // This callback also runs during effect cleanup while typing. Do not queue
    // another React update when the visible cache status has not changed.
    const nextNotice = saved ? draftNotice === 'restored' ? 'restored' : 'saved' : 'unavailable'
    if (nextNotice !== draftNotice) setDraftNotice(nextNotice)
    return saved
  }, [assistantScope, locked, cacheRecord, baseline, session, draftNotice])

  useEffect(() => {
    if (session.status !== 'ready' || cacheInitialized.current || !assistantScope || locked) return
    cacheInitialized.current = true
    // A fresh assistant command wins over an older local or generator draft.
    const incomingAssistant = new URLSearchParams(window.location.search).get('faktikDraft') === '1'
    if (assistantPriority.current || incomingAssistant) return
    if (generatorTransferId && !invoiceId) {
      const transferred = claimInvoiceTransfer(generatorTransferId, assistantScope)
      if (transferred) {
        if (!currencyAllowed(transferred.currency) || (transferred.invoice_type === 'nabidka' && !isPaidPlan)) {
          setTransferNotice('planRestriction')
          return
        }
        setForm(transferred)
        setCurrentVatRate(transferred.items[0]?.vat_rate ?? currentVatRate)
        source.current = 'generator'
        setTransferNotice('transferred')
        if (saveFormCache(browserFormStorage(), assistantScope, cacheRecord, baseline, transferred, sanitizeInvoiceFormData, Date.now(), 'generator')) {
          persisted.current = formFingerprint(transferred)
          completeInvoiceTransfer(generatorTransferId, assistantScope)
          const url = new URL(window.location.href)
          url.searchParams.delete('generatorTransfer')
          window.history.replaceState(null, '', `${url.pathname}${url.search}${url.hash}`)
          setDraftNotice('restored')
        } else setDraftNotice('unavailable')
        return
      }
      // A successful previous import can already be in this account's cache.
      setTransferNotice('invalidTransfer')
    }
    const cached = readFormCache(browserFormStorage(), assistantScope, cacheRecord, baseline, sanitizeInvoiceFormData)
    if (cached?.state === 'conflict') { setDraftNotice('conflict'); return }
    if (!cached) return
    if (!currencyAllowed(cached.value.currency) || (cached.value.invoice_type === 'nabidka' && !isPaidPlan)) { setTransferNotice('planRestriction'); return }
    source.current = cached.source ?? 'invoice_form'
    setForm(cached.value)
    setCurrentVatRate(cached.value.items[0]?.vat_rate ?? currentVatRate)
    persisted.current = formFingerprint(cached.value)
    if (generatorTransferId) { source.current = 'generator'; setTransferNotice('transferred') }
    setDraftNotice('restored')
  }, [session.status, assistantScope, locked, generatorTransferId, invoiceId, currencyAllowed, isPaidPlan, cacheRecord, baseline, currentVatRate])

  useEffect(() => {
    if (session.status !== 'ready' || !cacheInitialized.current || locked) return
    const epoch = persistenceGeneration.current
    const flush = () => { if (epoch === persistenceGeneration.current) persist(latestForm.current) }
    const timer = window.setTimeout(flush, 300)
    window.addEventListener('pagehide', flush)
    document.addEventListener('visibilitychange', flush)
    return () => { clearTimeout(timer); window.removeEventListener('pagehide', flush); document.removeEventListener('visibilitychange', flush); flush() }
  }, [form, persist, locked, session.status])

  const flashSaved = useCallback(() => {
    setSavedFlash(true)
    if (savedFlashTimer.current) clearTimeout(savedFlashTimer.current)
    savedFlashTimer.current = setTimeout(() => setSavedFlash(false), SAVED_FEEDBACK_MS)
  }, [])
  useEffect(() => () => { if (savedFlashTimer.current) clearTimeout(savedFlashTimer.current) }, [])

  // Po přesměrování z nové faktury na její detail: krátké „✓ Uloženo“ a jednorázová pochvala po první faktuře.
  useEffect(() => {
    if (session.status !== 'ready' || !invoiceId) return
    let storage: Storage | null = null, session_: Storage | null = null
    try { storage = window.localStorage; session_ = window.sessionStorage } catch { /* blocked storage = no extras */ }
    if (takeJustSaved(invoiceId, session_)) flashSaved()
    if (!assistantScope || !takeFirstInvoiceCelebration(assistantScope, invoiceId, storage)) return
    setCelebrate(true)
    // Onboarding končí první fakturou; přehled pak už událost znovu neodešle.
    const preference = readOnboardingPreference(assistantScope, storage)
    if (preference.enrolled && !preference.completed) {
      writeOnboardingPreference(assistantScope, { ...preference, completed: true }, storage)
      trackProductEvent('onboarding_completed', { source: 'onboarding', locale })
    }
  }, [session.status, invoiceId, assistantScope, flashSaved, locale])

  function discardLocalDraft() {
    persistenceGeneration.current++
    if (assistantScope) clearFormCache(browserFormStorage(), assistantScope, cacheRecord)
    setForm(initialForm.current)
    setCurrentVatRate(initialForm.current.items[0]?.vat_rate ?? currentVatRate)
    persisted.current = null
    setDraftNotice(null)
    setTransferNotice(null)
    setAssistantDraftApplied(false)
    assistantPriority.current = false
    source.current = 'invoice_form'
  }

  useEffect(() => {
    if (session.status !== 'ready') return
    const receive = (event: Event) => {
      if (assistantScope && (event as CustomEvent).detail?.assistant_scope !== assistantScope) return
      const draft = parseInvoiceDraft((event as CustomEvent).detail)
      if (!draft || locked) return
      // A free account must retain the same currency restrictions as manual entry.
      if (!currencyAllowed(draft.currency)) {
        event.preventDefault()
        showError(t('paidSuffix', { label: draft.currency }))
        return
      }
      event.preventDefault()
      assistantPriority.current = true
      source.current = 'faktik'
      setForm(f => applyInvoiceDraft(f, draft, t('defaultUnit')))
      if (draft.items[0]?.vat_rate !== null) setCurrentVatRate(draft.items[0].vat_rate)
      setAssistantDraftApplied(true)
    }
    window.addEventListener(DRAFT_EVENT, receive)
    if (!invoiceId && new URLSearchParams(window.location.search).get('faktikDraft') === '1') {
      const draft = consumePendingDraft(assistantScope)
      if (draft) receive(new CustomEvent(DRAFT_EVENT, { detail: { ...draft, assistant_scope: assistantScope }, cancelable: true }))
      const url = new URL(window.location.href)
      url.searchParams.delete('faktikDraft')
      window.history.replaceState(null, '', `${url.pathname}${url.search}${url.hash}`)
    }
    return () => window.removeEventListener(DRAFT_EVENT, receive)
  }, [locked, currencyAllowed, t, showError, invoiceId, assistantScope, session.status])

  useEffect(() => {
    if (session.status !== 'ready') return
    let active = true
    fetch('/api/sender-profiles')
      .then(r => r.json())
      .then(d => { if (active && session.ready() && Array.isArray(d)) setSenderProfiles(d) })
      .catch(() => {})
    fetch('/api/cnb-rates')
      .then(r => r.json())
      .then(d => { if (active && d && typeof d === 'object') setCnbRates(d) })
      .catch(() => {})
      .finally(() => { if (active) setCnbLoaded(true) })
    return () => { active = false }
  }, [session])

  // Země seřazené podle názvu v jazyce rozhraní; neznámý kód z uložených dat zůstane v nabídce
  const countryOptions = useMemo(
    () => [...COUNTRY_CODES].sort((a, b) => regionName(a).localeCompare(regionName(b), locale)),
    [regionName, locale],
  )
  const countrySelectOptions = (value: string) => (
    <>
      {!(COUNTRY_CODES as readonly string[]).includes(value) && value && <option value={value}>{regionName(value)}</option>}
      {countryOptions.map(c => <option key={c} value={c}>{regionName(c)}</option>)}
    </>
  )

  const set = useCallback(<K extends keyof InvoiceFormData>(key: K, value: InvoiceFormData[K]) => {
    setForm(f => ({ ...f, [key]: value }))
  }, [])

  function changeSenderCountry(code: string) {
    setForm(f => adaptToSender(f, code, currencyAllowed))
    setCurrentVatRate(getCountry(code).vatRates[0])
  }

  function loadSenderProfile(profile: SenderProfile) {
    setForm(f => adaptToSender({
      ...f,
      sender_name: profile.name,
      sender_address: profile.address ?? '',
      sender_city: profile.city ?? '',
      sender_zip: profile.zip ?? '',
      sender_ico: profile.ico ?? '',
      sender_dic: profile.dic ?? '',
      sender_bank: profile.bank_account ?? '',
      sender_iban: profile.iban ?? '',
      sender_email: profile.email ?? '',
      sender_phone: profile.phone ?? '',
      sender_logo_url: isPaidPlan ? (profile.logo_url ?? '') : '',
      sender_business_registry: profile.business_registry ?? '',
      sender_web: profile.web ?? '',
      accent_color: profile.accent_color ?? '#0c0c0e',
    }, profile.country, currencyAllowed))
  }

  // Vlastní profil se dá vypsat i jako odběratel (např. dobropis, nebo když je
  // uživatel na faktuře příjemce, ne vystavovatel).
  function loadSenderProfileAsClient(profile: SenderProfile) {
    setForm(f => ({
      ...f,
      client_name: profile.name,
      client_address: profile.address ?? '',
      client_city: profile.city ?? '',
      client_zip: profile.zip ?? '',
      client_country: profile.country,
      client_ico: profile.ico ?? '',
      client_dic: profile.dic ?? '',
      client_email: profile.email ?? '',
    }))
  }

  // Symetrie k "Vybrat klienta" u odběratele — uložený klient jde vypsat i jako dodavatel.
  function loadClientAsSender(c: Client) {
    setForm(f => adaptToSender({
      ...f,
      sender_name: c.name,
      sender_address: c.address ?? '',
      sender_city: c.city ?? '',
      sender_zip: c.zip ?? '',
      sender_ico: c.ico ?? '',
      sender_dic: c.dic ?? '',
      sender_email: c.email ?? '',
      sender_phone: c.phone ?? '',
      // Klient v adresáři nemá logo/OR zápis/web — vyčistit, ať nezůstane logo
      // z dřívějšího zvoleného profilu na cizím dodavateli.
      sender_logo_url: '',
      sender_business_registry: '',
      sender_web: '',
    }, c.country ?? home.code, currencyAllowed))
  }

  function loadClient(c: Client) {
    setForm(f => ({
      ...f,
      client_name: c.name,
      client_address: c.address ?? '',
      client_city: c.city ?? '',
      client_zip: c.zip ?? '',
      client_country: c.country ?? home.code,
      client_ico: c.ico ?? '',
      client_dic: c.dic ?? '',
      client_email: c.email ?? '',
    }))
  }

  async function copyPublicLink() {
    if (!publicToken) return
    // Odkaz v jazyce dokladu — klient uvidí fakturu stejně jako v PDF
    const url = `${window.location.origin}${docLocale === 'cs' ? '' : `/${docLocale}`}/f/${publicToken}`
    try {
      await navigator.clipboard.writeText(url)
      setLinkCopied(true)
      setTimeout(() => setLinkCopied(false), 2000)
    } catch {
      if (await askText({ title: t('copyLinkTitle'), defaultValue: url, copy: true }) !== null) {
        setLinkCopied(true)
        setTimeout(() => setLinkCopied(false), 2000)
      }
    }
  }

  async function copyInvoice() {
    if (!invoiceId || !await session.verify()) return
    const generation = session.generation.current
    setCopying(true)
    try {
      const res = await fetch(`/api/invoices/${invoiceId}/copy`, { method: 'POST' })
      if (res.ok) {
        const data = await res.json()
        if (session.ready() && generation === session.generation.current) router.push(`/invoices/${data.id}`)
      }
    } finally {
      setCopying(false)
    }
  }

  async function convertToInvoice() {
    if (!invoiceId || !await session.verify()) return
    const generation = session.generation.current
    setConverting(true)
    try {
      const res = await fetch(`/api/invoices/${invoiceId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ invoice_type: 'faktura', status: 'draft' }),
      })
      if (res.ok && session.ready() && generation === session.generation.current) {
        setForm(f => ({ ...f, invoice_type: 'faktura' }))
        router.refresh()
      }
    } finally {
      setConverting(false)
    }
  }

  async function lookupAres(type: 'sender' | 'client') {
    const generation = session.generation.current
    const ico = type === 'sender' ? form.sender_ico : form.client_ico
    if (!ico) return
    setAresLoading(type)
    setAresError(null)
    try {
      const res = await fetch(`/api/ares?ico=${encodeURIComponent(ico)}`)
      if (!res.ok) { setAresError(type); return }
      const data = await res.json()
      if (!session.ready() || generation !== session.generation.current) return
      if (type === 'sender') {
        setForm(f => ({
          ...f,
          sender_name: data.name || f.sender_name,
          sender_address: data.address || f.sender_address,
          sender_city: data.city || f.sender_city,
          sender_zip: data.zip || f.sender_zip,
          sender_dic: data.dic || f.sender_dic,
        }))
      } else {
        setForm(f => ({
          ...f,
          client_name: data.name || f.client_name,
          client_address: data.address || f.client_address,
          client_city: data.city || f.client_city,
          client_zip: data.zip || f.client_zip,
        }))
      }
    } catch {
      setAresError(type)
    } finally {
      setAresLoading(null)
    }
  }

  async function lookupVies() {
    const vat = form.client_dic.trim()
    if (!vat) return
    const requestId = ++viesRequestId.current
    setViesLoading(true)
    setViesResult(null)
    try {
      const params = new URLSearchParams({ vat, country: form.client_country || '' })
      const res = await fetch(`/api/vies?${params}`)
      const data = await res.json().catch(() => ({}))
      if (requestId !== viesRequestId.current) return // stale — input changed or newer request
      const status = (data.status ?? (res.status === 429 ? 'unavailable' : 'unavailable')) as
        'valid' | 'invalid' | 'invalid_input' | 'unavailable'
      setViesResult({ status, name: typeof data.name === 'string' ? data.name : undefined, forVat: vat })
    } catch {
      if (requestId !== viesRequestId.current) return
      setViesResult({ status: 'unavailable', forVat: vat })
    } finally {
      if (requestId === viesRequestId.current) setViesLoading(false)
    }
  }

    function applyVatRateToAllItems(rate: VatRate) {
    setCurrentVatRate(rate)
    setForm(f => ({ ...f, items: f.items.map(item => ({ ...item, vat_rate: rate })) }))
  }

  const setItem = useCallback((index: number, field: keyof InvoiceItemDraft, value: string | number) => {
    setForm(f => {
      const items = f.items.map((item, i) =>
        i === index ? { ...item, [field]: field === 'description' || field === 'unit' ? value : Number(value) } : item
      )
      return { ...f, items }
    })
  }, [])

  const addItem = () => setForm(f => ({
    ...f,
    items: [...f.items, { description: '', quantity: 1, unit: t('defaultUnit'), unit_price: 0, vat_rate: currentVatRate }],
  }))
  const removeItem = (i: number) => setForm(f => ({ ...f, items: f.items.filter((_, idx) => idx !== i) }))

  // Návrh sazby podle popisu umí jen česká pravidla (0 / 12 / 21 %)
  async function suggestVatRate(index: number, description: string) {
    const generation = session.generation.current
    if (!description.trim() || !form.vat_payer || sender.code !== 'CZ') return
    try {
      const res = await fetch('/api/vat-suggest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ description }),
      })
      if (!res.ok) return
      const data = await res.json() as { vat_rate: VatRate; reason?: string }
      if (!session.ready() || generation !== session.generation.current) return
      setItem(index, 'vat_rate', data.vat_rate)
      setVatHint(h => ({ ...h, [index]: data.reason ?? '' }))
    } catch {
      // Tichý fail — DPH zůstane na aktuální hodnotě, uživatel ji může změnit ručně
    }
  }

  const { subtotal, vat_amount, total, vatBreakdown } = calcTotals(form.items, form.vat_payer, form.reverse_charge)

  const issues = showIssues ? invoiceIssues(form) : []

  async function save(status: 'draft' | 'sent') {
    if (savingLock.current) return
    savingLock.current = true
    if (!await session.verify()) { savingLock.current = false; return }
    const generation = session.generation.current
    // Vystavit jde jen úplnou fakturu (stejná kontrola běží i na serveru), koncept se uloží i rozpracovaný
    if (status === 'sent' && invoiceIssues(form).length) {
      setShowIssues(true)
      showError(t('incomplete'))
      savingLock.current = false
      return
    }
    setSaving(true)
    try {
      // calcTotals už respektuje vat_payer/reverse_charge (DPH = 0, když neplátce nebo přenesená daňová povinnost)
      const payload = { ...form, subtotal, vat_amount, total, status }
      const url = invoiceId ? `/api/invoices/${invoiceId}` : '/api/invoices'
      const method = invoiceId ? 'PUT' : 'POST'
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      if (!res.ok) {
        const err = await res.json().catch(() => null)
        if (err?.fields) setShowIssues(true)
        showError(err?.code === 'DUPLICATE_NUMBER' ? t('duplicateNumber') : err?.error ?? t('saveFailed'))
        return
      }
      const data = await res.json()
      if (!session.ready() || generation !== session.generation.current) return
      savingComplete.current = true
      if (assistantScope) {
        clearFormCache(browserFormStorage(), assistantScope, cacheRecord)
        if (generatorTransferId) completeInvoiceTransfer(generatorTransferId, assistantScope)
      }
      trackProductEvent('invoice_saved', { action: invoiceId ? 'update' : 'create', invoice_type: form.invoice_type, status, locale, source: source.current })
      if (!invoiceId && data.isFirstInvoice === true) trackProductEvent('first_invoice_saved', { source: source.current, locale })
      // Potvrzení až po skutečném úspěchu (chyby výše skončí returnem). První faktura místo toastu dostane pochvalu.
      const firstInvoice = !invoiceId && data.isFirstInvoice === true && form.invoice_type !== 'nabidka' && !!assistantScope
      let storage: Storage | null = null, session_: Storage | null = null
      try { storage = window.localStorage; session_ = window.sessionStorage } catch { /* best effort */ }
      if (firstInvoice) markFirstInvoiceCelebration(assistantScope!, String(data.id), storage)
      else showSuccess(t(status === 'draft' ? 'savedDraft' : 'savedIssued'), { detail: savedToastDetail(data.invoice_number ?? form.invoice_number, data.client_name ?? form.client_name), placement: 'bottom' })
      if (status === 'draft') {
        if (invoiceId && String(data.id) === invoiceId) flashSaved()
        else markJustSaved(String(data.id), session_)
      }
      router.push(`/invoices/${data.id}`)
    } catch {
      if (session.ready() && generation === session.generation.current) showError(t('saveFailed'))
    } finally {
      savingLock.current = false
      setSaving(false)
    }
  }

  const closeCelebration = useCallback(() => setCelebrate(false), [])

  async function downloadPdf() {
    if (!invoiceId) return
    setGeneratingPdf(true)
    try {
      const res = await fetch(`/api/pdf/${invoiceId}`)
      const blob = await res.blob()
      // Název souboru je v jazyce dokladu (faktura-… / invoice-… / Rechnung-…)
      const fileName = res.headers.get('content-disposition')?.match(/filename="([^"]+)"/)?.[1] ?? `${form.invoice_number}.pdf`
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = fileName
      a.click()
      URL.revokeObjectURL(url)
    } finally {
      setGeneratingPdf(false)
    }
  }

  const summary = (
    <InvoiceSummary form={form} subtotal={subtotal} total={total} vatBreakdown={vatBreakdown} vatName={vatName} cnbRates={cnbRates} cnbLoaded={cnbLoaded} />
  )
  const ratesFor = (rate: number) => (vatRates.includes(rate) ? vatRates : [...vatRates, rate].sort((a, b) => b - a))
  const paidLabel = (label: string, allowed: boolean) => (allowed ? label : t('paidSuffix', { label }))
  const showSupplyDate = form.vat_payer || sender.code === 'CZ'
  const eInvoicing = sender.eInvoicing
  // Vystavený daňový doklad je uzamčený — opravy jen opravným dokladem, zrušení stornem (nabídka zůstává upravitelná)
  const derivedType = form.invoice_type === 'opravny' || form.invoice_type === 'ddpp'
  // Zelená jen jako potvrzení (hlavní barva tlačítek zůstává černá)
  const savedClass = '!bg-emerald-50 !border-emerald-200 !text-emerald-700'

  if (session.status !== 'ready') {
    const copy = formDraftCopy(locale)
    return <div role="status" className="rounded-2xl border border-slate-100 bg-white p-6 text-sm text-slate-600">{session.status === 'changed' ? copy.accountChanged : session.status === 'unavailable' ? copy.unavailable : copy.verifying}</div>
  }

  return (
    <div className="max-w-page space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">
            {invoiceId ? t('titleEdit', { number: form.invoice_number }) : t('titleNew')}
          </h1>
          <p className="text-sm text-slate-400 mt-0.5">{t('subtitle')}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {invoiceId && (
            <>
              <Button variant="secondary" size="sm" onClick={copyInvoice} loading={copying}>
                <Copy className="h-4 w-4" />
                {t('copy')}
              </Button>
              <Button variant="secondary" size="sm" onClick={downloadPdf} loading={generatingPdf}>
                <FileDown className="h-4 w-4" />
                {t('pdf')}
              </Button>
              <Button variant="secondary" size="sm" onClick={() => { window.location.href = `/api/export/json/${invoiceId}` }}>
                <Download className="h-4 w-4" />
                {t('json')}
              </Button>
              {publicToken && (
                <Button variant="secondary" size="sm" onClick={copyPublicLink}>
                  <Link2 className="h-4 w-4" />
                  {linkCopied ? t('linkCopied') : t('clientLink')}
                </Button>
              )}
              <Button variant="secondary" size="sm" onClick={() => setSendModal(true)}>
                <Mail className="h-4 w-4" />
                {t('email')}
              </Button>
              {form.invoice_type === 'nabidka' && (
                <Button variant="secondary" size="sm" onClick={convertToInvoice} loading={converting}>
                  <FileText className="h-4 w-4" />
                  {t('convert')}
                </Button>
              )}
            </>
          )}
          {!locked && (
            <>
              <Button variant="secondary" size="sm" onClick={() => save('draft')} loading={saving} data-saved={savedFlash || undefined} className={savedFlash ? savedClass : undefined}>
                {savedFlash ? <Check className="h-4 w-4" /> : <Save className="h-4 w-4" />}
                {savedFlash ? t('savedButton') : t('saveDraft')}
              </Button>
              <Button size="sm" onClick={() => save('sent')} loading={saving}>
                <Send className="h-4 w-4" />
                {t('send')}
              </Button>
            </>
          )}
        </div>
      </div>

      {!locked && <LocalDraftNotice locale={locale} state={draftNotice} onDiscard={discardLocalDraft} />}
      {transferNotice && <p role="status" className="rounded-xl border border-emerald-100 bg-emerald-50 px-4 py-3 text-sm text-slate-600">{generatorCopy(locale)[transferNotice]}</p>}
      {assistantDraftApplied && <p role="status" className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600">{assistantCopy(locale).draftApplied}</p>}

      {/* Povinná e-fakturace v zemi dodavatele — PDF tam samo nestačí, řekneme to rovnou */}
      {eInvoicing && (
        <div className="flex gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" />
          <p>
            {eInvoicing.status === 'required'
              ? tCountry('eInvoicingRequired', { system: eInvoicing.system })
              : tCountry('eInvoicingUpcoming', { system: eInvoicing.system, date: date(eInvoicing.since) })}
          </p>
        </div>
      )}

      {locked && invoiceId && (
        <InvoiceLockBanner invoiceId={invoiceId} status={status} invoiceType={form.invoice_type} vatPayer={form.vat_payer} />
      )}
      {related && (
        <p className="text-sm text-slate-500">
          {t(form.invoice_type === 'ddpp' ? 'related.ddppOf' : 'related.correctionOf', { number: related.number })}{' '}
          <Link href={`/invoices/${related.id}`} className="font-medium text-slate-900 underline-offset-2 hover:underline">{t('related.open')}</Link>
        </p>
      )}

      {/* Uzamčený doklad: všechna pole jen pro čtení (fieldset disabled vypne i tlačítka uvnitř) */}
      <fieldset disabled={locked} className="m-0 min-w-0 border-0 p-0">
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_22rem] xl:items-start">
      {/* flex + gap místo space-y: skrytý blok pro mobil pak nenechá nad formulářem mezeru. */}
      <div className="min-w-0 flex flex-col gap-6">
      {aside && <div className="xl:hidden">{aside}</div>}

      {/* Meta row */}
      <div className="grid grid-cols-2 md:grid-cols-4 min-[1800px]:grid-cols-5 gap-4 p-5 bg-white rounded-xl border border-slate-100 shadow-sm">
        {/* Opravný doklad a DDPP vznikají jen z původního dokladu, ručně se na ně přepnout nedá */}
        <Select label={t('docType')} value={form.invoice_type} disabled={derivedType} onChange={e => set('invoice_type', e.target.value as InvoiceType)}>
          {derivedType ? (
            <option value={form.invoice_type}>{t(`types.${form.invoice_type}`)}</option>
          ) : (
            <>
              <option value="faktura">{t('types.faktura')}</option>
              <option value="zalohova">{t('types.zalohova')}</option>
              <option value="nabidka" disabled={!isPaidPlan}>{paidLabel(t('types.nabidka'), isPaidPlan)}</option>
            </>
          )}
        </Select>
        <Input label={t('invoiceNumber')} value={form.invoice_number} onChange={e => set('invoice_number', e.target.value)} />
        <Select label={t('currency')} value={form.currency} onChange={e => set('currency', e.target.value as Currency)}>
          {[home.currency, ...CURRENCIES.filter(c => c !== home.currency)].map(c => (
            <option key={c} value={c} disabled={!currencyAllowed(c)}>{paidLabel(c, currencyAllowed(c))}</option>
          ))}
        </Select>
        <DatePicker label={t('issueDate')} value={form.issue_date} onChange={v => set('issue_date', v)}
          shortcuts={[{ label: t('today'), value: todayIso() }, { label: t('yesterday'), value: addDays(todayIso(), -1) }]} />
        <DatePicker label={t('dueDate')} value={form.due_date} onChange={v => set('due_date', v)}
          shortcuts={[7, 14, 30].map(n => ({ label: t('inDays', { n }), value: addDays(form.issue_date, n) }))} />
        {showSupplyDate && (
          <DatePicker label={t('supplyDate')} value={form.duzp} onChange={v => set('duzp', v)}
            shortcuts={[{ label: t('sameAsIssue'), value: form.issue_date }, { label: t('today'), value: todayIso() }]} />
        )}
        <Input label={t('reference')} placeholder={form.invoice_number.replace(/\D/g, '')} value={form.variable_symbol} onChange={e => set('variable_symbol', e.target.value)} />
        <Select label={t('paymentMethod')} value={form.payment_method} onChange={e => set('payment_method', e.target.value as InvoiceFormData['payment_method'])}>
          <option value="bank_transfer">{t('payment.bank_transfer')}</option>
          <option value="cash">{t('payment.cash')}</option>
          <option value="card">{t('payment.card')}</option>
        </Select>
        <Select label={t('language')} value={form.language ?? ''} onChange={e => set('language', e.target.value || null)}>
          <option value="">{t('languageDefault', { language: LOCALE_NATIVE_NAMES[locale] })}</option>
          {LOCALES.map(l => <option key={l} value={l}>{LOCALE_NATIVE_NAMES[l]}</option>)}
        </Select>
        {form.invoice_type === 'opravny' && (
          <div className="col-span-2 md:col-span-4 min-[1800px]:col-span-5">
            <Input label={t('correctionReason')} placeholder={t('correctionReasonPlaceholder')} value={form.correction_reason ?? ''}
              onChange={e => set('correction_reason', e.target.value)}
              error={issues.includes('correction_reason') ? t('fieldRequired') : undefined} />
          </div>
        )}
      </div>

      {/* Sender + Client */}
      <div className="grid md:grid-cols-2 gap-5">
        <section className="p-5 bg-white rounded-xl border border-slate-100 shadow-sm space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-semibold text-slate-800">{t('supplier')}</h2>
            <div className="flex items-center gap-3">
              {senderProfiles.length > 1 && (
                <div className="flex items-center gap-1.5">
                  <User className="h-3.5 w-3.5 text-slate-400" />
                  <select
                    className="text-xs text-brand bg-transparent border-0 focus:outline-none cursor-pointer"
                    defaultValue=""
                    onChange={e => {
                      const p = senderProfiles.find(x => x.id === e.target.value)
                      if (p) loadSenderProfile(p)
                    }}
                  >
                    <option value="" disabled>{t('loadProfile')}</option>
                    {senderProfiles.map(p => (
                      <option key={p.id} value={p.id}>{p.name}</option>
                    ))}
                  </select>
                </div>
              )}
              <ClientPicker onSelect={loadClientAsSender} />
            </div>
          </div>
          <Input label={t('name')} value={form.sender_name} onChange={e => set('sender_name', e.target.value)} error={issues.includes('sender_name') ? t('fieldRequired') : undefined} />
          <Input label={t('address')} value={form.sender_address} onChange={e => set('sender_address', e.target.value)} />
          <div className="grid grid-cols-2 gap-3">
            <Input label={t('city')} value={form.sender_city} onChange={e => set('sender_city', e.target.value)} />
            <Input label={t('zip')} value={form.sender_zip} onChange={e => set('sender_zip', e.target.value)} />
          </div>
          <Select label={t('country')} value={form.sender_country} onChange={e => changeSenderCountry(e.target.value)}>
            {countrySelectOptions(form.sender_country)}
          </Select>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Input label={senderIds.company} value={form.sender_ico} onChange={e => set('sender_ico', e.target.value)} />
              {sender.registry === 'ares' && (
                <button
                  type="button"
                  onClick={() => lookupAres('sender')}
                  disabled={!form.sender_ico || aresLoading === 'sender'}
                  className="flex items-center gap-1 text-xs text-brand hover:underline disabled:opacity-40 disabled:no-underline"
                >
                  <Search className="h-3 w-3" />
                  {aresLoading === 'sender' ? t('aresLoading') : t('aresLookup')}
                </button>
              )}
              {aresError === 'sender' && <p className="text-xs text-red-500">{t('aresNotFound')}</p>}
            </div>
            {(senderIds.vat || form.sender_dic) && (
              <Input label={senderIds.vat ?? t('vatId')} value={form.sender_dic} onChange={e => set('sender_dic', e.target.value)} />
            )}
          </div>
          <Input
            label={t('registry')}
            placeholder={t('registryPlaceholder')}
            value={form.sender_business_registry}
            onChange={e => set('sender_business_registry', e.target.value)}
          />
          <Input
            label={t('iban')}
            placeholder={t('ibanPlaceholder')}
            value={form.sender_iban}
            onChange={e => setForm(f => ({ ...f, sender_iban: e.target.value, sender_bank: e.target.value }))}
          />
          <div className="grid grid-cols-2 gap-3">
            <Input label={t('senderEmail')} type="email" value={form.sender_email} onChange={e => set('sender_email', e.target.value)} />
            <Input label={t('phone')} value={form.sender_phone} onChange={e => set('sender_phone', e.target.value)} />
          </div>
          <Input label={t('web')} placeholder={t('webPlaceholder')} value={form.sender_web} onChange={e => set('sender_web', e.target.value)} />
        </section>

        <section className="p-5 bg-white rounded-xl border border-slate-100 shadow-sm space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-semibold text-slate-800">{t('customer')}</h2>
            <div className="flex items-center gap-3">
              {senderProfiles.length > 0 && (
                <div className="flex items-center gap-1.5">
                  <User className="h-3.5 w-3.5 text-slate-400" />
                  <select
                    className="text-xs text-brand bg-transparent border-0 focus:outline-none cursor-pointer"
                    defaultValue=""
                    onChange={e => {
                      const p = senderProfiles.find(x => x.id === e.target.value)
                      if (p) loadSenderProfileAsClient(p)
                    }}
                  >
                    <option value="" disabled>{t('myDetails')}</option>
                    {senderProfiles.map(p => (
                      <option key={p.id} value={p.id}>{p.name}</option>
                    ))}
                  </select>
                </div>
              )}
              <ClientPicker onSelect={loadClient} />
            </div>
          </div>
          <Input label={t('name')} value={form.client_name} onChange={e => set('client_name', e.target.value)} error={issues.includes('client_name') ? t('fieldRequired') : undefined} />
          <Input label={t('address')} value={form.client_address} onChange={e => set('client_address', e.target.value)} />
          <div className="grid grid-cols-2 gap-3">
            <Input label={t('city')} value={form.client_city} onChange={e => set('client_city', e.target.value)} />
            <Input label={t('zip')} value={form.client_zip} onChange={e => set('client_zip', e.target.value)} />
          </div>
          <Select label={t('country')} value={form.client_country} onChange={e => set('client_country', e.target.value)}>
            {countrySelectOptions(form.client_country)}
          </Select>
          <div className="grid grid-cols-2 gap-3">
            <Input label={clientIds.company} value={form.client_ico} onChange={e => set('client_ico', e.target.value)} />
            {(clientIds.vat || form.client_dic) && (
              <Input
                label={clientIds.vat ?? t('vatId')}
                value={form.client_dic}
                onChange={e => {
                  setViesResult(null)
                  viesRequestId.current += 1
                  set('client_dic', e.target.value)
                }}
              />
            )}
          </div>
          <div className="space-y-1">
            {(clientIds.vat || form.client_dic) && (
              <div className="space-y-1">
                <button
                  type="button"
                  onClick={lookupVies}
                  disabled={!form.client_dic.trim() || viesLoading}
                  className="flex items-center gap-1 text-xs text-brand hover:underline disabled:opacity-40 disabled:no-underline"
                >
                  <ShieldCheck className="h-3 w-3" />
                  {viesLoading ? t('viesLoading') : t('viesLookup')}
                </button>
                {viesResult && viesResult.forVat === form.client_dic.trim() && (
                  <p className={
                    viesResult.status === 'valid' ? 'text-xs text-emerald-600'
                    : viesResult.status === 'invalid' || viesResult.status === 'invalid_input' ? 'text-xs text-red-500'
                    : 'text-xs text-slate-500'
                  }>
                    {viesResult.status === 'valid' && (viesResult.name ? t('viesValidNamed', { name: viesResult.name }) : t('viesValid'))}
                    {viesResult.status === 'invalid' && t('viesInvalid')}
                    {viesResult.status === 'invalid_input' && t('viesInvalidInput')}
                    {viesResult.status === 'unavailable' && t('viesUnavailable')}
                  </p>
                )}
              </div>
            )}
            <Input label={t('clientEmail')} type="email" value={form.client_email} onChange={e => set('client_email', e.target.value)} />
            {rules.client.registry === 'ares' && (
              <button
                type="button"
                onClick={() => lookupAres('client')}
                disabled={!form.client_ico || aresLoading === 'client'}
                className="flex items-center gap-1 text-xs text-brand hover:underline disabled:opacity-40 disabled:no-underline"
              >
                <Search className="h-3 w-3" />
                {aresLoading === 'client' ? t('aresLoading') : t('aresLookup')}
              </button>
            )}
            {aresError === 'client' && <p className="text-xs text-red-500">{t('aresNotFound')}</p>}
          </div>
        </section>
      </div>

      {/* Line items */}
      <section className="p-5 bg-white rounded-xl border border-slate-100 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <h2 className="font-semibold text-slate-800">{t('items')}</h2>
            {isProPlan && (
              <ItemTemplatesPicker
                onAdd={item => setForm(f => ({ ...f, items: [...f.items, item] }))}
                currentItems={form.items}
                defaultVatRate={currentVatRate}
              />
            )}
          </div>
          {hasVat ? (
            <div className="flex items-center gap-2">
              <label className="flex items-center gap-1.5 text-xs text-slate-500 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={form.vat_payer}
                  onChange={e => set('vat_payer', e.target.checked)}
                  className="rounded"
                />
                {t('vatPayer', { vat: vatName })}
              </label>
              {form.vat_payer && (
                <Select label="" aria-label={t('vatAllAria', { vat: vatName })} className="w-36" value={currentVatRate} onChange={e => applyVatRateToAllItems(Number(e.target.value))}>
                  {ratesFor(currentVatRate).map(r => <option key={r} value={r}>{t('vatOption', { vat: vatName, rate: r })}</option>)}
                </Select>
              )}
            </div>
          ) : (
            <p className="text-xs text-slate-400">{t('noVat')}</p>
          )}
        </div>

        <div className="hidden md:grid grid-cols-[1fr_80px_90px_110px_80px_40px] gap-3 text-xs font-medium text-slate-400 uppercase tracking-wider pb-1 border-b border-slate-100">
          <span>{t('colDescription')}</span>
          <span>{t('colQty')}</span>
          <span>{t('colUnit')}</span>
          <span className="text-right">{t('colPrice')}</span>
          <span>{form.vat_payer ? vatName : ''}</span>
          <span />
        </div>

        {form.items.map((item, i) => (
          <div key={i} className="space-y-2 md:space-y-0 md:grid md:grid-cols-[1fr_80px_90px_110px_80px_40px] md:gap-3 md:items-end border border-slate-100 rounded-lg p-3 md:border-0 md:rounded-none md:p-0">
            <Input
              placeholder={t('itemPlaceholder')}
              aria-label={t('itemPlaceholder')}
              value={item.description}
              onChange={e => setItem(i, 'description', e.target.value)}
              onBlur={e => suggestVatRate(i, e.target.value)}
            />
            <div className="grid grid-cols-[1fr_1fr_auto] gap-2 md:contents">
              <div>
                <p className="text-xs text-slate-400 mb-1 md:hidden">{t('colQty')}</p>
                <Input type="number" min={0} step="0.001" aria-label={t('colQty')} value={item.quantity} onChange={e => setItem(i, 'quantity', e.target.value)} />
              </div>
              <div>
                <p className="text-xs text-slate-400 mb-1 md:hidden">{t('unitLabel')}</p>
                <Input placeholder={t('defaultUnit')} aria-label={t('unitLabel')} value={item.unit} onChange={e => setItem(i, 'unit', e.target.value)} />
              </div>
              <button type="button" onClick={() => removeItem(i)} disabled={form.items.length === 1} aria-label={t('removeItem', { n: i + 1 })} className="md:hidden self-end p-2 text-slate-300 hover:text-red-400 transition disabled:opacity-30">
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
            <div className="md:contents">
              <p className="text-xs text-slate-400 mb-1 md:hidden">{t('priceLabel')}</p>
              <Input type="number" min={0} step="0.01" aria-label={t('priceAria')} className="text-right" value={item.unit_price} onChange={e => setItem(i, 'unit_price', e.target.value)} />
            </div>
            {form.vat_payer && (
              <div className="md:contents">
                <p className="text-xs text-slate-400 mb-1 md:hidden">{vatName}</p>
                <Select
                  label=""
                  aria-label={t('itemVatAria', { vat: vatName })}
                  value={item.vat_rate}
                  onChange={e => { setItem(i, 'vat_rate', e.target.value); setVatHint(h => ({ ...h, [i]: '' })) }}
                >
                  {ratesFor(item.vat_rate).map(r => <option key={r} value={r}>{t('rateOption', { rate: r })}</option>)}
                </Select>
              </div>
            )}
            <button type="button" onClick={() => removeItem(i)} disabled={form.items.length === 1} aria-label={t('removeItem', { n: i + 1 })} className="hidden md:flex p-2 text-slate-300 hover:text-red-400 transition disabled:opacity-30">
              <Trash2 className="h-4 w-4" />
            </button>
            {vatHint[i] && (
              <p className="md:col-start-1 md:col-span-4 text-xs text-brand -mt-1">{t('vatSuggested', { vat: vatName, reason: vatHint[i] })}</p>
            )}
          </div>
        ))}

        {issues.includes('items') && <p className="text-xs text-red-500">{t('itemRequired')}</p>}

        <Button variant="ghost" size="sm" onClick={addItem} type="button">
          <Plus className="h-4 w-4" />
          {t('addItem')}
        </Button>

        {/* Na užších obrazovkách souhrn pod položkami, na širokých v pravém panelu. */}
        <div className="xl:hidden">{summary}</div>
      </section>

      {/* Notes + flags */}
      <section className="p-5 bg-white rounded-xl border border-slate-100 shadow-sm space-y-4">
        <div>
          <label className="block text-sm font-medium text-slate-600 mb-2">{t('notes')}</label>
          <textarea
            rows={3}
            value={form.notes}
            onChange={e => set('notes', e.target.value)}
            placeholder={t('notesPlaceholder')}
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-300 focus:outline-none focus:ring-2 focus:ring-brand resize-none"
          />
        </div>
        {form.vat_payer && (
          <div className="space-y-1">
            <label className="flex items-center gap-2 text-sm text-slate-600 cursor-pointer select-none w-fit">
              <input
                type="checkbox"
                checked={form.reverse_charge}
                onChange={e => set('reverse_charge', e.target.checked)}
                className="rounded"
              />
              {t('reverseCharge')}
            </label>
            {form.reverse_charge && (
              <p className="text-xs text-slate-400 pl-6">{t('reverseChargeHint', { note: sender.reverseChargeNote })}</p>
            )}
          </div>
        )}
      </section>
      </div>

      <aside className="hidden space-y-6 xl:sticky xl:top-6 xl:block">
        <section className="p-5 bg-white rounded-xl border border-slate-100 shadow-sm">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-400">{t('summary')}</p>
          {summary}
        </section>
        {aside}
      </aside>
      </div>
      </fieldset>

      {celebrate && invoiceId && (
        <FirstInvoiceCelebration
          invoiceNumber={form.invoice_number}
          clientName={form.client_name}
          pdfLoading={generatingPdf}
          onEmail={() => { setCelebrate(false); setSendModal(true) }}
          onPdf={() => { void downloadPdf() }}
          onClose={closeCelebration}
        />
      )}

      {sendModal && invoiceId && (
        <SendInvoiceModal invoiceId={invoiceId} defaultEmail={form.client_email || ''} onClose={() => setSendModal(false)} />
      )}

      {/* Bottom actions */}
      {!locked && <div className="flex justify-end gap-3 pb-8">
        <Button variant="secondary" onClick={() => save('draft')} loading={saving} data-saved={savedFlash || undefined} className={savedFlash ? savedClass : undefined}>
          {savedFlash ? <Check className="h-4 w-4" /> : <Save className="h-4 w-4" />}
          {savedFlash ? t('savedButton') : t('saveDraft')}
        </Button>
        <Button onClick={() => save('sent')} loading={saving}>
          <Send className="h-4 w-4" />
          {t('saveAndSend')}
        </Button>
      </div>}
    </div>
  )
}
