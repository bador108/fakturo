'use client'

import { createPortal } from 'react-dom'
import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import Image from 'next/image'
import { useTranslations } from 'next-intl'
import { X } from 'lucide-react'
import { Link } from '@/i18n/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useAppCountry } from '@/components/i18n/AppCountry'
import { trackProductEvent } from '@/lib/analytics/product-events'
import type { AssistantLocale } from '@/lib/assistant/types'
import { ONBOARDING_STEPS, nextWizardStep, wizardStepNumber, type OnboardingStep } from '@/lib/onboarding'

interface Props {
  initialStep: OnboardingStep
  /** kroky hotové už před otevřením (údaje dodavatele, uložený klient) */
  clientDone: boolean
  eventLocale: AssistantLocale
  /** zavření křížkem nebo „Doplním později“ na posledním kroku */
  onClose: () => void
}

interface Fields { ico: string; dic: string; name: string; address: string; city: string; zip: string; extra: string }
const empty: Fields = { ico: '', dic: '', name: '', address: '', city: '', zip: '', extra: '' }

/** Faktík v bublině: existující portrét z chatu (public/assistant/faktik-profile.png). */
export function FaktikBubble({ children }: { children: ReactNode }) {
  return (
    <div className="flex items-end gap-3">
      <Image src="/assistant/faktik-profile.png" alt="Faktík" width={64} height={64} className="h-16 w-16 shrink-0 rounded-2xl ring-1 ring-emerald-100" />
      <p className="mb-2 rounded-2xl rounded-bl-md border border-emerald-100 bg-white px-4 py-3 text-sm leading-snug text-slate-700 shadow-sm">{children}</p>
    </div>
  )
}

export function OnboardingWizard({ initialStep, clientDone, eventLocale, onClose }: Props) {
  const t = useTranslations('onboarding')
  const home = useAppCountry()
  const titleId = useId()
  const [step, setStep] = useState<OnboardingStep>(initialStep)
  const [supplier, setSupplier] = useState<Fields>(empty)
  const [client, setClient] = useState<Fields>(empty)
  const [profileId, setProfileId] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [aresLoading, setAresLoading] = useState(false)
  const loadedProfile = useRef(false)
  const ares = home.registry === 'ares'

  // Celá obrazovka: stránka pod průvodcem se neposouvá a plovoucí Faktík se schová.
  useEffect(() => {
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    document.documentElement.dataset.onboarding = 'open'
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose() }
    document.addEventListener('keydown', onKey)
    return () => { document.body.style.overflow = previous; delete document.documentElement.dataset.onboarding; document.removeEventListener('keydown', onKey) }
  }, [onClose])

  // Rozpracovaný profil dodavatele (např. jen jméno) se předvyplní, ať se nic nepíše dvakrát.
  useEffect(() => {
    if (loadedProfile.current) return
    loadedProfile.current = true
    fetch('/api/sender-profiles')
      .then(response => response.ok ? response.json() : [])
      .then((profiles: Array<Record<string, string | null> & { id: string }>) => {
        const profile = Array.isArray(profiles) ? profiles[0] : null
        if (!profile) return
        setProfileId(profile.id)
        setSupplier({ ico: profile.ico ?? '', dic: profile.dic ?? '', name: profile.name ?? '', address: profile.address ?? '', city: profile.city ?? '', zip: profile.zip ?? '', extra: profile.bank_account || profile.iban || '' })
      })
      .catch(() => { /* Průvodce funguje i s prázdnými poli. */ })
  }, [])

  const fields = step === 'client' ? client : supplier
  const setFields = step === 'client' ? setClient : setSupplier
  const set = (key: keyof Fields, value: string) => setFields(current => ({ ...current, [key]: value }))

  function advance(from: OnboardingStep) {
    setError(null)
    let next = nextWizardStep(from)
    if (next === 'client' && clientDone) next = nextWizardStep('client')
    if (next) setStep(next)
    else onClose()
  }

  async function lookupAres() {
    const ico = fields.ico.replace(/\s/g, '')
    if (!ico) return
    setAresLoading(true)
    setError(null)
    try {
      const response = await fetch(`/api/ares?ico=${encodeURIComponent(ico)}`)
      if (!response.ok) { setError(t('aresFailed')); return }
      const data = await response.json()
      setFields(current => ({ ...current, name: data.name || current.name, address: data.address || current.address, city: data.city || current.city, zip: data.zip || current.zip, dic: data.dic || current.dic }))
    } catch {
      setError(t('aresFailed'))
    } finally {
      setAresLoading(false)
    }
  }

  async function saveStep() {
    if (step === 'invoice') return
    if (!fields.name.trim()) { setError(t('nameRequired')); return }
    setSaving(true)
    setError(null)
    trackProductEvent('onboarding_step_clicked', { step, source: 'onboarding', locale: eventLocale })
    try {
      const base = { name: fields.name.trim(), ico: fields.ico.trim(), dic: fields.dic.trim(), address: fields.address.trim(), city: fields.city.trim(), zip: fields.zip.trim() }
      const response = step === 'supplier'
        ? await fetch(profileId ? `/api/sender-profiles/${profileId}` : '/api/sender-profiles', {
            method: profileId ? 'PUT' : 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ ...base, bank_account: fields.extra.trim(), is_default: true, ...(profileId ? {} : { country: home.code }) }),
          })
        : await fetch('/api/clients', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ ...base, email: fields.extra.trim(), country: home.code }),
          })
      const data = await response.json().catch(() => null)
      if (!response.ok) { setError(typeof data?.error === 'string' ? data.error : t('saveFailed')); return }
      if (step === 'supplier' && data?.id) setProfileId(data.id)
      advance(step)
    } catch {
      setError(t('saveFailed'))
    } finally {
      setSaving(false)
    }
  }

  const number = wizardStepNumber(step)
  const companyId = home.companyIdLabel
  // Portál do <body>: rodičovské `space-y-*` ani posouvání stránky nesmí posunout celoobrazovkovou vrstvu.
  return createPortal(
    <div role="dialog" aria-modal="true" aria-labelledby={titleId} data-testid="onboarding-wizard" data-step={step} className="fixed inset-0 z-[60] overflow-y-auto bg-paper">
      <div className="mx-auto max-w-lg px-5 pt-4 pb-40">
        <div className="flex items-center justify-between">
          <button type="button" onClick={onClose} aria-label={t('close')} title={t('close')} className="-ml-2 flex h-10 w-10 items-center justify-center rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-700"><X className="h-5 w-5" /></button>
          <p className="text-xs font-medium tabular-nums text-slate-500">{t('stepOf', { step: number, total: ONBOARDING_STEPS.length })}</p>
        </div>
        <div className="mt-1 grid grid-cols-3 gap-1.5" role="progressbar" aria-label={t('stepOf', { step: number, total: ONBOARDING_STEPS.length })} aria-valuenow={number} aria-valuemin={1} aria-valuemax={ONBOARDING_STEPS.length}>
          {ONBOARDING_STEPS.map((id, index) => <span key={id} className={`h-2 rounded-full transition-colors duration-300 ${index < number ? 'bg-emerald-600' : 'bg-slate-200'}`} />)}
        </div>
        <div className="mt-2 grid grid-cols-3 gap-1.5 text-[11px]">
          {ONBOARDING_STEPS.map((id, index) => <span key={id} className={index < number ? 'font-medium text-emerald-700' : 'text-slate-400'}>{t(`steps.${id}`)}</span>)}
        </div>

        <div className="mt-6"><FaktikBubble>{t(`${step}.bubble`)}</FaktikBubble></div>
        <h1 id={titleId} className="mt-6 text-2xl font-semibold text-slate-900">{t(`steps.${step}`)}</h1>
        <p className="mt-1 text-sm text-slate-500">{step === 'supplier' ? t(ares ? 'supplier.hintAres' : 'supplier.hint') : t(`${step}.hint`)}</p>

        {step !== 'invoice' && (
          <form id="onboarding-step" onSubmit={event => { event.preventDefault(); void saveStep() }} className="mt-5 space-y-4 rounded-2xl border border-slate-100 bg-white p-4 shadow-sm">
            <div className="flex items-end gap-2">
              <div className="flex-1"><Input label={companyId} value={fields.ico} onChange={event => set('ico', event.target.value)} inputMode={ares ? 'numeric' : undefined} autoComplete="off" /></div>
              {ares && <Button type="button" variant="secondary" className="h-[38px]" onClick={lookupAres} loading={aresLoading} disabled={!fields.ico.trim()}>{t('aresLoad')}</Button>}
            </div>
            <Input label={t('name')} value={fields.name} onChange={event => set('name', event.target.value)} required autoComplete="organization" />
            <Input label={t('address')} value={fields.address} onChange={event => set('address', event.target.value)} autoComplete="street-address" />
            <div className="grid grid-cols-[1fr_7rem] gap-3">
              <Input label={t('city')} value={fields.city} onChange={event => set('city', event.target.value)} autoComplete="address-level2" />
              <Input label={t('zip')} value={fields.zip} onChange={event => set('zip', event.target.value)} autoComplete="postal-code" />
            </div>
            {step === 'supplier'
              ? <Input label={t('supplier.bank')} value={fields.extra} onChange={event => set('extra', event.target.value)} placeholder={t('supplier.bankPlaceholder')} autoComplete="off" />
              : <Input label={t('client.email')} type="email" value={fields.extra} onChange={event => set('extra', event.target.value)} autoComplete="off" />}
            {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
          </form>
        )}
      </div>

      <div className="fixed inset-x-0 bottom-0 border-t border-slate-100 bg-white/95 backdrop-blur">
        <div className="mx-auto max-w-lg px-5 pt-3 pb-[calc(1.5rem+env(safe-area-inset-bottom))]">
          {step === 'invoice' ? (
            <Link href="/invoices/new" onClick={() => { trackProductEvent('onboarding_step_clicked', { step: 'invoice', source: 'onboarding', locale: eventLocale }); onClose() }} className="flex w-full items-center justify-center gap-2 rounded-lg bg-brand px-6 py-3 text-base font-medium text-white transition duration-150 hover:bg-brand-dark active:scale-[0.98]">
              {t('invoice.cta')}
            </Link>
          ) : (
            <Button type="submit" form="onboarding-step" size="lg" className="w-full" loading={saving}>{t('continue')}</Button>
          )}
          <button type="button" onClick={() => advance(step)} className="mt-2 w-full py-2 text-sm text-slate-500 hover:text-slate-900">{t('later')}</button>
        </div>
      </div>
    </div>
  , document.body)
}
