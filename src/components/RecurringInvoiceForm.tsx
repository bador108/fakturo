'use client'

import { useState, useEffect } from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { Plus, Trash2, X } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { ControlledNumberInput } from '@/components/ui/number-input'
import { Select } from '@/components/ui/select'
import { DatePicker } from '@/components/ui/date-picker'
import { parseIso, toIso, todayIso } from '@/components/ui/calendar-utils'
import { Button } from '@/components/ui/button'
import { ClientPicker } from '@/components/ClientPicker'
import { useFormat } from '@/components/i18n/AppCountry'
import { useInvoiceCountry } from '@/components/invoice/useInvoiceCountry'
import { calcTotals } from '@/lib/utils'
import { COUNTRY_CODES, LOCALES, LOCALE_NATIVE_NAMES, type Locale } from '@/lib/countries'
import type { RecurringInvoice, InvoiceItemDraft, Client, SenderProfile, VatRate, Currency } from '@/types'

function firstOfNextMonth(): string {
  const t = parseIso(todayIso())!
  return toIso(t.y, t.m + 1, 1)
}

interface Props {
  onCreated: (r: RecurringInvoice) => void
  onCancel: () => void
}

const CURRENCIES: Currency[] = ['CZK', 'EUR', 'USD', 'GBP', 'PLN']

export function RecurringInvoiceForm({ onCreated, onCancel }: Props) {
  const t = useTranslations('recurringForm')
  const tf = useTranslations('invoiceForm')
  const tc = useTranslations('common')
  const locale = useLocale() as Locale
  const { country: home, money } = useFormat()
  const [senderProfile, setSenderProfile] = useState<SenderProfile | null>(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const [name, setName] = useState('')
  const [clientName, setClientName] = useState('')
  const [clientEmail, setClientEmail] = useState('')
  const [clientAddress, setClientAddress] = useState('')
  const [clientCity, setClientCity] = useState('')
  const [clientZip, setClientZip] = useState('')
  const [clientCountry, setClientCountry] = useState<string>(home.code)
  const [clientIco, setClientIco] = useState('')
  const [clientDic, setClientDic] = useState('')
  const [recurrence, setRecurrence] = useState<RecurringInvoice['recurrence']>('monthly')
  const [nextDate, setNextDate] = useState(todayIso())
  const [dueDays, setDueDays] = useState(14)
  const [currency, setCurrency] = useState<Currency>(home.currency)
  const [language, setLanguage] = useState<string>('')
  const [notes, setNotes] = useState('')
  const [items, setItems] = useState<InvoiceItemDraft[]>([
    { description: '', quantity: 1, unit: tf('defaultUnit'), unit_price: 0, vat_rate: home.vatRates[0] },
  ])

  // Sazby DPH podle země profilu dodavatele, ze kterého se faktury vystavují
  const { vatName, vatRates, hasVat, clientIds, regionName } = useInvoiceCountry(senderProfile?.country ?? home.code, clientCountry)
  const [vatRate, setVatRate] = useState<VatRate>(hasVat ? vatRates[0] : 0)

  useEffect(() => {
    fetch('/api/sender-profiles')
      .then(r => r.json())
      .then((d: SenderProfile[]) => { if (Array.isArray(d)) setSenderProfile(d.find(p => p.is_default) ?? d[0] ?? null) })
      .catch(() => {})
  }, [])

  // Po načtení profilu z jiné země přepnout sazbu na tamní základní
  useEffect(() => {
    setVatRate(r => (!hasVat ? 0 : r === 0 || vatRates.includes(r) ? r : vatRates[0]))
  }, [hasVat, vatRates])

  function selectClient(c: Client) {
    setClientName(c.name)
    setClientAddress(c.address ?? '')
    setClientCity(c.city ?? '')
    setClientZip(c.zip ?? '')
    setClientCountry(c.country ?? home.code)
    setClientIco(c.ico ?? '')
    setClientDic(c.dic ?? '')
    setClientEmail(c.email ?? '')
    if (!name) setName(t('defaultName', { client: c.name }))
  }

  function setItem(i: number, field: keyof InvoiceItemDraft, value: string | number) {
    setItems(prev => prev.map((item, idx) => idx === i ? { ...item, [field]: field === 'description' || field === 'unit' ? value : Number(value) } : item))
  }

  // Sazba v hlavičce platí pro všechny položky šablony
  const ratedItems = items.map(i => ({ ...i, vat_rate: vatRate }))
  const { total } = calcTotals(ratedItems, vatRate > 0, false)

  async function save() {
    if (!senderProfile) { setError(t('errNoProfile')); return }
    if (!clientName.trim()) { setError(t('errNoClient')); return }
    if (!items.some(i => i.description.trim())) { setError(t('errNoItems')); return }

    setSaving(true)
    setError('')
    try {
      const res = await fetch('/api/recurring', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name || t('defaultName', { client: clientName }),
          recurrence,
          next_date: nextDate,
          is_active: true,
          sender_name: senderProfile.name,
          sender_address: senderProfile.address ?? '',
          sender_city: senderProfile.city ?? '',
          sender_zip: senderProfile.zip ?? '',
          sender_country: senderProfile.country,
          sender_ico: senderProfile.ico ?? '',
          sender_dic: senderProfile.dic ?? '',
          sender_bank: senderProfile.bank_account ?? '',
          sender_iban: senderProfile.iban ?? '',
          sender_email: senderProfile.email ?? '',
          sender_phone: senderProfile.phone ?? '',
          client_name: clientName,
          client_address: clientAddress,
          client_city: clientCity,
          client_zip: clientZip,
          client_country: clientCountry,
          client_ico: clientIco,
          client_dic: clientDic,
          client_email: clientEmail,
          currency,
          vat_rate: vatRate,
          notes,
          due_days: dueDays,
          ...(language ? { language } : {}),
          items: ratedItems.filter(i => i.description.trim()),
        }),
      })
      const data = await res.json()
      if (!res.ok) { setError(data.error ?? t('errSave')); return }
      onCreated(data)
    } catch {
      setError(t('errSave'))
    } finally {
      setSaving(false)
    }
  }

  const countries = [...COUNTRY_CODES].sort((a, b) => regionName(a).localeCompare(regionName(b), locale))

  return (
    <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="font-semibold text-slate-800">{t('title')}</h2>
        <button onClick={onCancel} aria-label={tc('close')} className="text-slate-400 hover:text-slate-700"><X className="h-4 w-4" /></button>
      </div>

      {!senderProfile && (
        <p className="text-xs text-amber-700 bg-amber-50 rounded-lg px-3 py-2">{t('noProfile')}</p>
      )}

      <Input label={t('templateName')} value={name} onChange={e => setName(e.target.value)} placeholder={t('templatePlaceholder')} />

      <div className="flex items-center justify-between">
        <label className="text-sm font-medium text-slate-600">{tf('customer')}</label>
        <ClientPicker onSelect={selectClient} />
      </div>
      <Input label={tf('name')} value={clientName} onChange={e => setClientName(e.target.value)} />
      <div className="grid grid-cols-2 gap-3">
        <Input label={t('email')} type="email" value={clientEmail} onChange={e => setClientEmail(e.target.value)} />
        <Select label={tf('country')} value={clientCountry} onChange={e => setClientCountry(e.target.value)}>
          {countries.map(c => <option key={c} value={c}>{regionName(c)}</option>)}
        </Select>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Input label={clientIds.company} value={clientIco} onChange={e => setClientIco(e.target.value)} />
        {clientIds.vat && <Input label={clientIds.vat} value={clientDic} onChange={e => setClientDic(e.target.value)} />}
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Input label={tf('address')} value={clientAddress} onChange={e => setClientAddress(e.target.value)} />
        <div className="grid grid-cols-2 gap-3">
          <Input label={tf('city')} value={clientCity} onChange={e => setClientCity(e.target.value)} />
          <Input label={tf('zip')} value={clientZip} onChange={e => setClientZip(e.target.value)} />
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <Select label={t('recurrence')} value={recurrence} onChange={e => setRecurrence(e.target.value as RecurringInvoice['recurrence'])}>
          {(['weekly', 'monthly', 'quarterly', 'yearly'] as const).map(r => <option key={r} value={r}>{t(`recurrences.${r}`)}</option>)}
        </Select>
        <DatePicker label={t('firstIssue')} value={nextDate} onChange={setNextDate}
          shortcuts={[{ label: tf('today'), value: todayIso() }, { label: t('firstNextMonth'), value: firstOfNextMonth() }]} />
        <Input label={t('dueDays')} type="number" min={1} value={dueDays} onChange={e => setDueDays(Number(e.target.value))} />
        <Select label={tf('currency')} value={currency} onChange={e => setCurrency(e.target.value as Currency)}>
          {[home.currency, ...CURRENCIES.filter(c => c !== home.currency)].map(c => <option key={c} value={c}>{c}</option>)}
        </Select>
        <Select label={tf('language')} value={language} onChange={e => setLanguage(e.target.value)}>
          <option value="">{tf('languageDefault', { language: LOCALE_NATIVE_NAMES[locale] })}</option>
          {LOCALES.map(l => <option key={l} value={l}>{LOCALE_NATIVE_NAMES[l]}</option>)}
        </Select>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <label className="text-sm font-medium text-slate-600">{tf('items')}</label>
          {hasVat && (
            <Select value={vatRate} onChange={e => setVatRate(Number(e.target.value))} className="!w-auto text-xs py-1">
              {vatRates.filter(r => r > 0).map(r => <option key={r} value={r}>{tf('vatOption', { vat: vatName, rate: r })}</option>)}
              <option value={0}>{t('noVat', { vat: vatName })}</option>
            </Select>
          )}
        </div>
        {items.map((item, i) => (
          <div key={i} className="flex gap-2 items-start">
            <input
              value={item.description}
              onChange={e => setItem(i, 'description', e.target.value)}
              placeholder={tf('itemPlaceholder')}
              aria-label={tf('itemPlaceholder')}
              className="flex-1 text-sm border border-slate-200 bg-white rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-brand-soft"
            />
            <ControlledNumberInput
              type="number"
              value={item.quantity}
              onChange={e => setItem(i, 'quantity', e.target.value)}
              aria-label={tf('colQty')}
              className="w-16 text-sm border border-slate-200 bg-white rounded-lg px-2 py-2 focus:outline-none focus:ring-2 focus:ring-brand-soft"
            />
            <ControlledNumberInput
              type="number"
              value={item.unit_price}
              onChange={e => setItem(i, 'unit_price', e.target.value)}
              placeholder={t('pricePlaceholder')}
              aria-label={tf('priceAria')}
              className="w-24 text-sm border border-slate-200 bg-white rounded-lg px-2 py-2 focus:outline-none focus:ring-2 focus:ring-brand-soft"
            />
            {items.length > 1 && (
              <button onClick={() => setItems(prev => prev.filter((_, idx) => idx !== i))} aria-label={tf('removeItem', { n: i + 1 })} className="text-slate-300 hover:text-red-400 py-2">
                <Trash2 className="h-4 w-4" />
              </button>
            )}
          </div>
        ))}
        <button
          onClick={() => setItems(prev => [...prev, { description: '', quantity: 1, unit: tf('defaultUnit'), unit_price: 0, vat_rate: vatRate }])}
          className="flex items-center gap-1.5 text-xs text-brand hover:underline"
        >
          <Plus className="h-3.5 w-3.5" /> {tf('addItem')}
        </button>
      </div>

      <div className="flex justify-end text-sm">
        <span className="text-slate-400 mr-2">{t('total')}</span>
        <span className="font-semibold text-slate-800">{money(total, currency)}</span>
      </div>

      <Input label={t('note')} value={notes} onChange={e => setNotes(e.target.value)} />

      {error && <p className="text-xs text-red-500">{error}</p>}

      <div className="flex gap-2 pt-1">
        <Button onClick={save} loading={saving}>{t('create')}</Button>
        <Button variant="secondary" onClick={onCancel}>{tc('cancel')}</Button>
      </div>
    </div>
  )
}
