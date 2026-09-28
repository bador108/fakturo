'use client'

import { useState, useCallback, useEffect, type ReactNode } from 'react'
import { useRouter } from 'next/navigation'
import QRCode from 'qrcode'
import { Plus, Trash2, Save, Send, FileDown, Search, Mail, X, Copy, FileText, User, Download, Link2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { DatePicker } from '@/components/ui/date-picker'
import { addDays, todayIso } from '@/components/ui/calendar-utils'
import { ItemTemplatesPicker } from '@/components/ItemTemplatesPicker'
import { ClientPicker } from '@/components/ClientPicker'
import { useToast } from '@/components/Toast'
import { calcTotals, formatCurrency } from '@/lib/utils'
import type { InvoiceFormData, InvoiceItemDraft, Currency, VatRate, InvoiceType, SenderProfile, Client } from '@/types'

interface InvoiceFormProps {
  defaultValues?: Partial<InvoiceFormData>
  invoiceId?: string
  publicToken?: string
  nextInvoiceNumber: string
  plan?: string
  /** panel pod hlavičkou (např. časová osa upomínek u odeslané faktury) */
  aside?: ReactNode
}

const DEFAULT_ITEM: InvoiceItemDraft = {
  description: '',
  quantity: 1,
  unit: 'ks',
  unit_price: 0,
  vat_rate: 21,
}

export function InvoiceForm({ defaultValues, invoiceId, publicToken, nextInvoiceNumber, plan = 'free', aside }: InvoiceFormProps) {
  const [linkCopied, setLinkCopied] = useState(false)

  async function copyPublicLink() {
    if (!publicToken) return
    const url = `${window.location.origin}/f/${publicToken}`
    try {
      await navigator.clipboard.writeText(url)
      setLinkCopied(true)
      setTimeout(() => setLinkCopied(false), 2000)
    } catch {
      window.prompt('Zkopíruj odkaz na fakturu:', url)
    }
  }

  const isProPlan = plan === 'pro'
  const isPaidPlan = plan === 'start' || plan === 'pro'
  const router = useRouter()
  const { showError } = useToast()
  const [saving, setSaving] = useState(false)
  const [copying, setCopying] = useState(false)
  const [converting, setConverting] = useState(false)
  const [generatingPdf, setGeneratingPdf] = useState(false)
  const [sendModal, setSendModal] = useState(false)
  const [sendEmail, setSendEmail] = useState('')
  const [sending, setSending] = useState(false)
  const [sendResult, setSendResult] = useState<'ok' | 'err' | null>(null)
  const [sendErrorMsg, setSendErrorMsg] = useState<string | null>(null)
  const [aresLoading, setAresLoading] = useState<'sender' | 'client' | null>(null)
  const [aresError, setAresError] = useState<'sender' | 'client' | null>(null)
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null)
  const [senderProfiles, setSenderProfiles] = useState<SenderProfile[]>([])
  const [profilesLoaded, setProfilesLoaded] = useState(false)
  const [cnbRates, setCnbRates] = useState<Record<string, number>>({})

  useEffect(() => {
    if (profilesLoaded) return
    fetch('/api/sender-profiles')
      .then(r => r.json())
      .then(d => { if (Array.isArray(d)) setSenderProfiles(d) })
      .finally(() => setProfilesLoaded(true))
  }, [profilesLoaded])

  useEffect(() => {
    fetch('/api/cnb-rates')
      .then(r => r.json())
      .then(d => { if (d && typeof d === 'object') setCnbRates(d) })
      .catch(() => {})
  }, [])

  function loadSenderProfile(profile: SenderProfile) {
    setForm(f => ({
      ...f,
      sender_name: profile.name,
      sender_address: profile.address ?? '',
      sender_city: profile.city ?? '',
      sender_zip: profile.zip ?? '',
      sender_country: profile.country,
      sender_ico: profile.ico ?? '',
      sender_dic: profile.dic ?? '',
      sender_bank: profile.bank_account ?? '',
      sender_iban: profile.iban ?? '',
      sender_email: profile.email ?? '',
      sender_phone: profile.phone ?? '',
      sender_logo_url: profile.logo_url ?? '',
      sender_business_registry: profile.business_registry ?? '',
      sender_web: profile.web ?? '',
      accent_color: profile.accent_color ?? '#0c0c0e',
    }))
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
    setForm(f => ({
      ...f,
      sender_name: c.name,
      sender_address: c.address ?? '',
      sender_city: c.city ?? '',
      sender_zip: c.zip ?? '',
      sender_country: c.country ?? 'CZ',
      sender_ico: c.ico ?? '',
      sender_dic: c.dic ?? '',
      sender_email: c.email ?? '',
      sender_phone: c.phone ?? '',
      // Klient v adresáři nemá logo/OR zápis/web — vyčistit, ať nezůstane logo
      // z dřívějšího zvoleného profilu na cizím dodavateli.
      sender_logo_url: '',
      sender_business_registry: '',
      sender_web: '',
    }))
  }

  async function copyInvoice() {
    if (!invoiceId) return
    setCopying(true)
    try {
      const res = await fetch(`/api/invoices/${invoiceId}/copy`, { method: 'POST' })
      if (res.ok) {
        const data = await res.json()
        router.push(`/invoices/${data.id}`)
      }
    } finally {
      setCopying(false)
    }
  }

  async function convertToInvoice() {
    if (!invoiceId) return
    setConverting(true)
    try {
      const res = await fetch(`/api/invoices/${invoiceId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ invoice_type: 'faktura', status: 'draft' }),
      })
      if (res.ok) {
        setForm(f => ({ ...f, invoice_type: 'faktura' }))
        router.refresh()
      }
    } finally {
      setConverting(false)
    }
  }

  async function lookupAres(type: 'sender' | 'client') {
    const ico = type === 'sender' ? form.sender_ico : form.client_ico
    if (!ico) return
    setAresLoading(type)
    setAresError(null)
    try {
      const res = await fetch(`/api/ares?ico=${encodeURIComponent(ico)}`)
      if (!res.ok) { setAresError(type); return }
      const data = await res.json()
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

  async function sendInvoiceEmail() {
    if (!invoiceId || !sendEmail) return
    setSending(true)
    setSendResult(null)
    setSendErrorMsg(null)
    try {
      const res = await fetch(`/api/invoices/${invoiceId}/send`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: sendEmail }),
      })
      if (res.ok) {
        setSendResult('ok')
      } else {
        const data = await res.json().catch(() => null)
        setSendErrorMsg(data?.error ?? null)
        setSendResult('err')
      }
    } catch {
      setSendResult('err')
    } finally {
      setSending(false)
    }
  }

  const [form, setForm] = useState<InvoiceFormData>({
    invoice_type: 'faktura',
    sender_name: '',
    sender_address: '',
    sender_city: '',
    sender_zip: '',
    sender_country: 'CZ',
    sender_ico: '',
    sender_dic: '',
    sender_bank: '',
    sender_iban: '',
    sender_email: '',
    sender_phone: '',
    sender_logo_url: '',
    sender_business_registry: '',
    sender_web: '',
    client_name: '',
    client_address: '',
    client_city: '',
    client_zip: '',
    client_country: 'CZ',
    client_ico: '',
    client_dic: '',
    client_email: '',
    invoice_number: nextInvoiceNumber,
    issue_date: new Date().toISOString().slice(0, 10),
    duzp: new Date().toISOString().slice(0, 10),
    due_date: new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10),
    variable_symbol: '',
    payment_method: 'bank_transfer',
    currency: 'CZK',
    vat_payer: true,
    reverse_charge: false,
    notes: '',
    items: [{ ...DEFAULT_ITEM }],
    accent_color: '#0c0c0e',
    ...defaultValues,
  })

  const [currentVatRate, setCurrentVatRate] = useState<VatRate>(21)

  function applyVatRateToAllItems(rate: VatRate) {
    setCurrentVatRate(rate)
    setForm(f => ({ ...f, items: f.items.map(item => ({ ...item, vat_rate: rate })) }))
  }

  const set = useCallback(<K extends keyof InvoiceFormData>(key: K, value: InvoiceFormData[K]) => {
    setForm(f => ({ ...f, [key]: value }))
  }, [])

  const setItem = useCallback((index: number, field: keyof InvoiceItemDraft, value: string | number) => {
    setForm(f => {
      const items = f.items.map((item, i) =>
        i === index ? { ...item, [field]: field === 'description' || field === 'unit' ? value : Number(value) } : item
      )
      return { ...f, items }
    })
  }, [])

  const addItem = () => setForm(f => ({ ...f, items: [...f.items, { ...DEFAULT_ITEM, vat_rate: currentVatRate }] }))
  const removeItem = (i: number) => setForm(f => ({ ...f, items: f.items.filter((_, idx) => idx !== i) }))

  const [vatHint, setVatHint] = useState<Record<number, string>>({})

  async function suggestVatRate(index: number, description: string) {
    if (!description.trim() || !form.vat_payer) return
    try {
      const res = await fetch('/api/vat-suggest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ description }),
      })
      if (!res.ok) return
      const data = await res.json() as { vat_rate: VatRate; reason?: string }
      setItem(index, 'vat_rate', data.vat_rate)
      setVatHint(h => ({ ...h, [index]: data.reason ?? '' }))
    } catch {
      // Tichy fail — DPH zustane na aktualni hodnote, uzivatel ji muze zmenit rucne
    }
  }

  const { subtotal, vat_amount, total, vatBreakdown } = calcTotals(form.items, form.vat_payer, form.reverse_charge)

  useEffect(() => {
    if (!form.sender_iban || !total) { setQrDataUrl(null); return }
    const iban = form.sender_iban.replace(/\s/g, '')
    const payload = `SPD*1.0*ACC:${iban}*AM:${total.toFixed(2)}*CC:${form.currency}*MSG:Faktura ${form.invoice_number}`
    QRCode.toDataURL(payload, { width: 140, margin: 1 })
      .then(url => setQrDataUrl(url))
      .catch(() => setQrDataUrl(null))
  }, [form.sender_iban, form.currency, form.invoice_number, total])

  async function save(status: 'draft' | 'sent') {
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
        showError(
          err?.code === 'DUPLICATE_NUMBER'
            ? 'Toto číslo faktury už používáte. Zkuste to prosím znovu.'
            : err?.error ?? 'Fakturu se nepodařilo uložit. Zkuste to prosím znovu.'
        )
        return
      }
      const data = await res.json()
      router.push(`/invoices/${data.id}`)
    } finally {
      setSaving(false)
    }
  }

  async function downloadPdf() {
    if (!invoiceId) return
    setGeneratingPdf(true)
    try {
      const res = await fetch(`/api/pdf/${invoiceId}`)
      const blob = await res.blob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `faktura-${form.invoice_number}.pdf`
      a.click()
      URL.revokeObjectURL(url)
    } finally {
      setGeneratingPdf(false)
    }
  }

  // Součty a QR platba — pod položkami na mobilu, v připnutém pravém panelu na širokém monitoru.
  const summary = (
    <>
    {/* Totals */}
    <div className="mt-4 flex flex-col items-end gap-1 text-sm">
      {form.vat_payer && (
        <>
          <div className="flex gap-4 text-slate-400">
            <span>Základ DPH</span>
            <span className="min-w-[7rem] text-right font-mono">{formatCurrency(subtotal, form.currency)}</span>
          </div>
          {form.reverse_charge ? (
            <div className="flex gap-4 text-amber-600 text-xs">
              <span>Přenesená daňová povinnost</span>
              <span className="min-w-[7rem] text-right">§ 92a ZDPH</span>
            </div>
          ) : (
            vatBreakdown.map(b => (
              <div key={b.rate} className="flex gap-4 text-slate-400">
                <span>DPH ({b.rate} %)</span>
                <span className="min-w-[7rem] text-right font-mono">{formatCurrency(b.vat, form.currency)}</span>
              </div>
            ))
          )}
        </>
      )}
      <div className="flex gap-4 font-bold text-slate-900 text-base border-t border-slate-100 pt-2 mt-1">
        <span>Celkem</span>
        <span className="min-w-[7rem] text-right font-mono">{formatCurrency(form.vat_payer && !form.reverse_charge ? total : subtotal, form.currency)}</span>
      </div>
      {form.currency !== 'CZK' && cnbRates[form.currency] && (
        <div className="flex gap-4 text-xs text-slate-400 mt-1">
          <span>≈ v CZK (kurz ČNB {cnbRates[form.currency].toFixed(3)})</span>
          <span className="min-w-[7rem] text-right font-mono">
            {formatCurrency(total * cnbRates[form.currency], 'CZK')}
          </span>
        </div>
      )}
    </div>

    {/* QR platba */}
    {qrDataUrl && (
      <div className="mt-5 pt-5 border-t border-slate-100 flex flex-wrap items-center gap-5">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={qrDataUrl} alt="QR platba" width={100} height={100} className="rounded-lg border border-slate-100" />
        <div>
          <p className="text-xs font-semibold text-slate-600 uppercase tracking-wide mb-1">QR platba</p>
          <p className="text-xs text-slate-400">Naskenujte kód v mobilní bance</p>
          {form.sender_iban && <p className="text-xs text-slate-500 mt-1 font-mono">{form.sender_iban}</p>}
        </div>
      </div>
    )}
    </>
  )

  return (
    <div className="max-w-page space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">
            {invoiceId ? `Faktura ${form.invoice_number}` : 'Nová faktura'}
          </h1>
          <p className="text-sm text-slate-400 mt-0.5">Vyplňte údaje níže</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {invoiceId && (
            <>
              <Button variant="secondary" size="sm" onClick={copyInvoice} loading={copying}>
                <Copy className="h-4 w-4" />
                Kopírovat
              </Button>
              <Button variant="secondary" size="sm" onClick={downloadPdf} loading={generatingPdf}>
                <FileDown className="h-4 w-4" />
                PDF
              </Button>
              <Button variant="secondary" size="sm" onClick={() => { window.location.href = `/api/export/json/${invoiceId}` }}>
                <Download className="h-4 w-4" />
                JSON
              </Button>
              {publicToken && (
                <Button variant="secondary" size="sm" onClick={copyPublicLink}>
                  <Link2 className="h-4 w-4" />
                  {linkCopied ? 'Odkaz zkopírován' : 'Odkaz pro klienta'}
                </Button>
              )}
              <Button variant="secondary" size="sm" onClick={() => { setSendEmail(form.client_email || ''); setSendModal(true); setSendResult(null) }}>
                <Mail className="h-4 w-4" />
                Email
              </Button>
              {form.invoice_type === 'nabidka' && (
                <Button variant="secondary" size="sm" onClick={convertToInvoice} loading={converting}>
                  <FileText className="h-4 w-4" />
                  Převést na fakturu
                </Button>
              )}
            </>
          )}
          <Button variant="secondary" size="sm" onClick={() => save('draft')} loading={saving}>
            <Save className="h-4 w-4" />
            Uložit koncept
          </Button>
          <Button size="sm" onClick={() => save('sent')} loading={saving}>
            <Send className="h-4 w-4" />
            Odeslat
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_22rem] xl:items-start">
      {/* flex + gap místo space-y: skrytý blok pro mobil pak nenechá nad formulářem mezeru. */}
      <div className="min-w-0 flex flex-col gap-6">
      {aside && <div className="xl:hidden">{aside}</div>}

      {/* Meta row */}
      <div className="grid grid-cols-2 md:grid-cols-4 min-[1800px]:grid-cols-5 gap-4 p-5 bg-white rounded-xl border border-slate-100 shadow-sm">
        <Select label="Typ dokladu" value={form.invoice_type} onChange={e => set('invoice_type', e.target.value as InvoiceType)}>
          <option value="faktura">Faktura</option>
          <option value="zalohova">Zálohová faktura</option>
          <option value="nabidka" disabled={!isPaidPlan}>Cenová nabídka{!isPaidPlan ? ' (Start)' : ''}</option>
          <option value="opravny">Opravný daňový doklad</option>
        </Select>
        <Input label="Číslo faktury" value={form.invoice_number} onChange={e => set('invoice_number', e.target.value)} />
        <Select label="Měna" value={form.currency} onChange={e => set('currency', e.target.value as Currency)}>
          <option value="CZK">CZK – Česká koruna</option>
          <option value="EUR" disabled={!isPaidPlan}>EUR – Euro{!isPaidPlan ? ' (Start)' : ''}</option>
          <option value="USD" disabled={!isPaidPlan}>USD – US Dollar{!isPaidPlan ? ' (Start)' : ''}</option>
        </Select>
        <DatePicker label="Datum vystavení" value={form.issue_date} onChange={v => set('issue_date', v)}
          shortcuts={[{ label: 'Dnes', value: todayIso() }, { label: 'Včera', value: addDays(todayIso(), -1) }]} />
        <DatePicker label="Datum splatnosti" value={form.due_date} onChange={v => set('due_date', v)}
          shortcuts={[7, 14, 30].map(n => ({ label: `${n} dní`, value: addDays(form.issue_date, n) }))} />
        <DatePicker label="DUZP" value={form.duzp} onChange={v => set('duzp', v)}
          shortcuts={[{ label: 'Jako vystavení', value: form.issue_date }, { label: 'Dnes', value: todayIso() }]} />
        <Input label="Variabilní symbol" placeholder={form.invoice_number.replace(/\D/g, '')} value={form.variable_symbol} onChange={e => set('variable_symbol', e.target.value)} />
        <Select label="Způsob úhrady" value={form.payment_method} onChange={e => set('payment_method', e.target.value as InvoiceFormData['payment_method'])}>
          <option value="bank_transfer">Bankovní převod</option>
          <option value="cash">Hotovost</option>
          <option value="card">Platební karta</option>
        </Select>
      </div>

      {/* Sender + Client */}
      <div className="grid md:grid-cols-2 gap-5">
        <section className="p-5 bg-white rounded-xl border border-slate-100 shadow-sm space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-semibold text-slate-800">Dodavatel</h2>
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
                    <option value="" disabled>Načíst profil…</option>
                    {senderProfiles.map(p => (
                      <option key={p.id} value={p.id}>{p.name}</option>
                    ))}
                  </select>
                </div>
              )}
              <ClientPicker onSelect={loadClientAsSender} />
            </div>
          </div>
          <Input label="Jméno / firma" value={form.sender_name} onChange={e => set('sender_name', e.target.value)} />
          <Input label="Adresa" value={form.sender_address} onChange={e => set('sender_address', e.target.value)} />
          <div className="grid grid-cols-2 gap-3">
            <Input label="Město" value={form.sender_city} onChange={e => set('sender_city', e.target.value)} />
            <Input label="PSČ" value={form.sender_zip} onChange={e => set('sender_zip', e.target.value)} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Input label="IČO" value={form.sender_ico} onChange={e => set('sender_ico', e.target.value)} />
              <button
                type="button"
                onClick={() => lookupAres('sender')}
                disabled={!form.sender_ico || aresLoading === 'sender'}
                className="flex items-center gap-1 text-xs text-brand hover:underline disabled:opacity-40 disabled:no-underline"
              >
                <Search className="h-3 w-3" />
                {aresLoading === 'sender' ? 'Hledám…' : 'Doplnit z ARESu'}
              </button>
              {aresError === 'sender' && <p className="text-xs text-red-500">Firma nenalezena</p>}
            </div>
            <Input label="DIČ" value={form.sender_dic} onChange={e => set('sender_dic', e.target.value)} />
          </div>
          <Input
            label="Zápis v obchodním rejstříku"
            placeholder="zapsaná v OR vedeném Městským soudem v Praze, sp. zn. B 12345"
            value={form.sender_business_registry}
            onChange={e => set('sender_business_registry', e.target.value)}
          />
          <Input
            label="Číslo účtu / IBAN"
            placeholder="CZ65 0800 0000 1920 0014 5399"
            value={form.sender_iban}
            onChange={e => setForm(f => ({ ...f, sender_iban: e.target.value, sender_bank: e.target.value }))}
          />
          <div className="grid grid-cols-2 gap-3">
            <Input label="E-mail" type="email" value={form.sender_email} onChange={e => set('sender_email', e.target.value)} />
            <Input label="Telefon" value={form.sender_phone} onChange={e => set('sender_phone', e.target.value)} />
          </div>
          <Input label="Web" placeholder="www.firma.cz" value={form.sender_web} onChange={e => set('sender_web', e.target.value)} />
        </section>

        <section className="p-5 bg-white rounded-xl border border-slate-100 shadow-sm space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-semibold text-slate-800">Odběratel</h2>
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
                    <option value="" disabled>Moje údaje…</option>
                    {senderProfiles.map(p => (
                      <option key={p.id} value={p.id}>{p.name}</option>
                    ))}
                  </select>
                </div>
              )}
              <ClientPicker onSelect={(c: Client) => setForm(f => ({
                ...f,
                client_name: c.name,
                client_address: c.address ?? '',
                client_city: c.city ?? '',
                client_zip: c.zip ?? '',
                client_country: c.country ?? 'CZ',
                client_ico: c.ico ?? '',
                client_dic: c.dic ?? '',
                client_email: c.email ?? '',
              }))} />
            </div>
          </div>
          <Input label="Jméno / firma" value={form.client_name} onChange={e => set('client_name', e.target.value)} />
          <Input label="Adresa" value={form.client_address} onChange={e => set('client_address', e.target.value)} />
          <div className="grid grid-cols-2 gap-3">
            <Input label="Město" value={form.client_city} onChange={e => set('client_city', e.target.value)} />
            <Input label="PSČ" value={form.client_zip} onChange={e => set('client_zip', e.target.value)} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Input label="IČO" value={form.client_ico} onChange={e => set('client_ico', e.target.value)} />
            <Input label="DIČ" value={form.client_dic} onChange={e => set('client_dic', e.target.value)} />
          </div>
          <div className="space-y-1">
            <Input label="E-mail klienta" type="email" value={form.client_email} onChange={e => set('client_email', e.target.value)} />
            <button
              type="button"
              onClick={() => lookupAres('client')}
              disabled={!form.client_ico || aresLoading === 'client'}
              className="flex items-center gap-1 text-xs text-brand hover:underline disabled:opacity-40 disabled:no-underline"
            >
              <Search className="h-3 w-3" />
              {aresLoading === 'client' ? 'Hledám…' : 'Doplnit z ARESu'}
            </button>
            {aresError === 'client' && <p className="text-xs text-red-500">Firma nenalezena</p>}
          </div>
        </section>
      </div>

      {/* Line items */}
      <section className="p-5 bg-white rounded-xl border border-slate-100 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <h2 className="font-semibold text-slate-800">Položky</h2>
            {isProPlan && (
              <ItemTemplatesPicker
                onAdd={item => setForm(f => ({ ...f, items: [...f.items, item] }))}
                currentItems={form.items}
              />
            )}
          </div>
          <div className="flex items-center gap-2">
            <label className="flex items-center gap-1.5 text-xs text-slate-500 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={form.vat_payer}
                onChange={e => set('vat_payer', e.target.checked)}
                className="rounded"
              />
              Plátce DPH
            </label>
            {form.vat_payer && (
              <Select label="" aria-label="Sazba DPH pro všechny položky" className="w-36" value={currentVatRate} onChange={e => applyVatRateToAllItems(Number(e.target.value) as VatRate)}>
                <option value={0}>DPH 0 %</option>
                <option value={12}>DPH 12 %</option>
                <option value={21}>DPH 21 %</option>
              </Select>
            )}
          </div>
        </div>

        <div className="hidden md:grid grid-cols-[1fr_80px_90px_110px_80px_40px] gap-3 text-xs font-medium text-slate-400 uppercase tracking-wider pb-1 border-b border-slate-100">
          <span>Popis</span>
          <span>Množství</span>
          <span>Jedn.</span>
          <span className="text-right">Cena / jedn.</span>
          <span>DPH</span>
          <span />
        </div>

        {form.items.map((item, i) => (
          <div key={i} className="space-y-2 md:space-y-0 md:grid md:grid-cols-[1fr_80px_90px_110px_80px_40px] md:gap-3 md:items-end border border-slate-100 rounded-lg p-3 md:border-0 md:rounded-none md:p-0">
            <Input
              placeholder="Popis položky"
              aria-label="Popis položky"
              value={item.description}
              onChange={e => setItem(i, 'description', e.target.value)}
              onBlur={e => suggestVatRate(i, e.target.value)}
            />
            <div className="grid grid-cols-[1fr_1fr_auto] gap-2 md:contents">
              <div>
                <p className="text-xs text-slate-400 mb-1 md:hidden">Množství</p>
                <Input type="number" min={0} step="0.001" aria-label="Množství" value={item.quantity} onChange={e => setItem(i, 'quantity', e.target.value)} />
              </div>
              <div>
                <p className="text-xs text-slate-400 mb-1 md:hidden">Jednotka</p>
                <Input placeholder="ks" aria-label="Jednotka" value={item.unit} onChange={e => setItem(i, 'unit', e.target.value)} />
              </div>
              <button type="button" onClick={() => removeItem(i)} disabled={form.items.length === 1} aria-label={`Odebrat položku ${i + 1}`} className="md:hidden self-end p-2 text-slate-300 hover:text-red-400 transition disabled:opacity-30">
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
            <div className="md:contents">
              <p className="text-xs text-slate-400 mb-1 md:hidden">Cena / jednotku</p>
              <Input type="number" min={0} step="0.01" aria-label="Cena za jednotku" className="text-right" value={item.unit_price} onChange={e => setItem(i, 'unit_price', e.target.value)} />
            </div>
            {form.vat_payer && (
              <div className="md:contents">
                <p className="text-xs text-slate-400 mb-1 md:hidden">DPH</p>
                <Select
                  label=""
                  aria-label="Sazba DPH položky"
                  value={item.vat_rate}
                  onChange={e => { setItem(i, 'vat_rate', e.target.value); setVatHint(h => ({ ...h, [i]: '' })) }}
                >
                  <option value={0}>0 %</option>
                  <option value={12}>12 %</option>
                  <option value={21}>21 %</option>
                </Select>
              </div>
            )}
            <button type="button" onClick={() => removeItem(i)} disabled={form.items.length === 1} aria-label={`Odebrat položku ${i + 1}`} className="hidden md:flex p-2 text-slate-300 hover:text-red-400 transition disabled:opacity-30">
              <Trash2 className="h-4 w-4" />
            </button>
            {vatHint[i] && (
              <p className="md:col-start-1 md:col-span-4 text-xs text-brand -mt-1">DPH navrženo automaticky: {vatHint[i]}</p>
            )}
          </div>
        ))}

        <Button variant="ghost" size="sm" onClick={addItem} type="button">
          <Plus className="h-4 w-4" />
          Přidat položku
        </Button>

        {/* Na užších obrazovkách souhrn pod položkami, na širokých v pravém panelu. */}
        <div className="xl:hidden">{summary}</div>
      </section>

      {/* Notes + flags */}
      <section className="p-5 bg-white rounded-xl border border-slate-100 shadow-sm space-y-4">
        <div>
          <label className="block text-sm font-medium text-slate-600 mb-2">Poznámky</label>
          <textarea
            rows={3}
            value={form.notes}
            onChange={e => set('notes', e.target.value)}
            placeholder="Platební podmínky, bankovní spojení, poděkování..."
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-300 focus:outline-none focus:ring-2 focus:ring-brand resize-none"
          />
        </div>
        {form.vat_payer && (
          <label className="flex items-center gap-2 text-sm text-slate-600 cursor-pointer select-none w-fit">
            <input
              type="checkbox"
              checked={form.reverse_charge}
              onChange={e => set('reverse_charge', e.target.checked)}
              className="rounded"
            />
            Přenesená daňová povinnost (§ 92a ZDPH)
          </label>
        )}
      </section>
      </div>

      <aside className="hidden space-y-6 xl:sticky xl:top-6 xl:block">
        <section className="p-5 bg-white rounded-xl border border-slate-100 shadow-sm">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-400">Souhrn</p>
          {summary}
        </section>
        {aside}
      </aside>
      </div>

      {/* Email modal */}
      {sendModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm mx-4 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-slate-800">Odeslat fakturu emailem</h3>
              <button onClick={() => setSendModal(false)} className="text-slate-400 hover:text-slate-700">
                <X className="h-4 w-4" />
              </button>
            </div>
            {sendResult === 'ok' ? (
              <div className="text-center py-4">
                <div className="h-12 w-12 bg-emerald-50 rounded-full flex items-center justify-center mx-auto mb-3">
                  <Mail className="h-5 w-5 text-emerald-600" />
                </div>
                <p className="font-medium text-slate-800">Faktura odeslána!</p>
                <p className="text-sm text-slate-400 mt-1">Email byl doručen na {sendEmail}</p>
                <button onClick={() => setSendModal(false)} className="mt-4 text-sm text-brand hover:underline">Zavřít</button>
              </div>
            ) : (
              <>
                <p className="text-sm text-slate-500">Faktura bude odeslána jako PDF příloha.</p>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1.5">E-mail příjemce</label>
                  <input
                    type="email"
                    value={sendEmail}
                    onChange={e => setSendEmail(e.target.value)}
                    placeholder="klient@firma.cz"
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand"
                  />
                </div>
                {sendResult === 'err' && (
                  <p className="text-xs text-red-500">
                    {sendErrorMsg?.includes('only send testing emails')
                      ? 'Appka zatím posílá maily přes testovací režim Resend — smí jen na vlastní adresu účtu, ne na libovolného klienta. Potřeba ověřit doménu v Resendu.'
                      : sendErrorMsg ?? 'Nepodařilo se odeslat. Zkuste to znovu.'}
                  </p>
                )}
                <div className="flex gap-2 justify-end">
                  <Button variant="secondary" size="sm" onClick={() => setSendModal(false)}>Zrušit</Button>
                  <Button size="sm" onClick={sendInvoiceEmail} loading={sending} disabled={!sendEmail}>
                    <Mail className="h-4 w-4" />
                    Odeslat
                  </Button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Bottom actions */}
      <div className="flex justify-end gap-3 pb-8">
        <Button variant="secondary" onClick={() => save('draft')} loading={saving}>
          <Save className="h-4 w-4" />
          Uložit koncept
        </Button>
        <Button onClick={() => save('sent')} loading={saving}>
          <Send className="h-4 w-4" />
          Uložit a odeslat
        </Button>
      </div>
    </div>
  )
}
