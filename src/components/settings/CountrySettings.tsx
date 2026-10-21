'use client'

import { useMemo, useState } from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { TriangleAlert } from 'lucide-react'
import { Select } from '@/components/ui/select'
import { Button } from '@/components/ui/button'
import { useFormat } from '@/components/i18n/AppCountry'
import { useCountry } from '@/components/i18n/useCountry'
import { CountryFlag } from '@/components/i18n/CountryFlag'
import { COUNTRIES, COUNTRY_CODES, LOCALES, LOCALE_NATIVE_NAMES, type CountryCode, type Locale } from '@/lib/countries'

// Země účtu (daně, DPH, měna, formáty) a jazyk rozhraní. Uloží se k účtu a appka se přenačte.
export function CountrySettings() {
  const t = useTranslations('countrySettings')
  const tc = useTranslations('country')
  const locale = useLocale() as Locale
  const { country, date } = useFormat()
  const { apply } = useCountry()
  const [code, setCode] = useState<CountryCode>(country.code)
  const [lang, setLang] = useState<Locale>(locale)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(false)
  const common = useTranslations('common')

  const names = useMemo(() => new Intl.DisplayNames([locale], { type: 'region' }), [locale])
  const sorted = useMemo(
    () => [...COUNTRY_CODES].sort((a, b) => (names.of(a) ?? a).localeCompare(names.of(b) ?? b, locale)),
    [names, locale],
  )
  const selected = COUNTRIES[code]
  const changed = code !== country.code || lang !== locale

  async function save() {
    setSaving(true)
    setError(false)
    try { await apply(code, lang) }
    catch { setError(true) }
    finally { setSaving(false) }
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Select label={t('country')} value={code} onChange={e => { const c = e.target.value as CountryCode; setCode(c); setLang(COUNTRIES[c].locale) }}>
          {sorted.map(c => <option key={c} value={c}>{names.of(c)}</option>)}
        </Select>
        <Select label={t('language')} value={lang} onChange={e => setLang(e.target.value as Locale)}>
          {LOCALES.map(l => <option key={l} value={l}>{LOCALE_NATIVE_NAMES[l]}</option>)}
        </Select>
      </div>

      <div className="flex items-start gap-3 rounded-lg border border-slate-100 bg-slate-50 p-4 text-sm text-slate-600">
        <CountryFlag code={code} />
        <p>
          {t('summary', {
            currency: selected.currency,
            vat: selected.vatRates.filter(r => r > 0).map(r => `${r} %`).join(', ') || '—',
            vatName: selected.vatName,
          })}
        </p>
      </div>

      {selected.eInvoicing && (
        <div className="flex gap-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" />
          <p>
            {selected.eInvoicing.status === 'required'
              ? tc('eInvoicingRequired', { system: selected.eInvoicing.system })
              : tc('eInvoicingUpcoming', { system: selected.eInvoicing.system, date: date(selected.eInvoicing.since) })}
          </p>
        </div>
      )}

      <div className="flex items-center gap-3">
        <Button onClick={save} loading={saving} disabled={!changed}>{t('save')}</Button>
        <p className="text-xs text-slate-400">{t('hint')}</p>
      </div>
      {error && <p role="alert" className="text-sm text-red-600">{common('error')}</p>}
    </div>
  )
}
