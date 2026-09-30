'use client'

import { useEffect, useState } from 'react'
import { X } from 'lucide-react'
import { usePathname } from '@/i18n/navigation'
import { COUNTRIES, LOCALE_DEFAULT_COUNTRY, LOCALE_NATIVE_NAMES, type CountryCode, type Locale } from '@/lib/countries'
import { CountryFlag } from './CountryFlag'
import { CountryList, useCountryNames } from './CountryList'
import { suggestCountry, useCountry } from './useCountry'

// Texty výběru jsou v jazyce navržené země, ne stránky — Američan na české stránce musí rozumět.
const COPY: Record<Locale, { title: string; text: string; cta: string; other: string; close: string }> = {
  cs: { title: 'Odkud fakturuješ', text: 'Podle země nastavíme jazyk, měnu a daně na fakturách.', cta: 'Pokračovat', other: 'Jiná země', close: 'Zavřít' },
  en: { title: 'Where do you invoice from', text: 'We’ll match the language, currency and taxes on your invoices.', cta: 'Continue', other: 'Another country', close: 'Close' },
  de: { title: 'Von wo aus stellst du Rechnungen', text: 'Danach richten wir Sprache, Währung und Steuern auf deinen Rechnungen.', cta: 'Weiter', other: 'Anderes Land', close: 'Schließen' },
  fr: { title: 'D’où facturez-vous', text: 'Nous adaptons la langue, la devise et les taxes de vos factures.', cta: 'Continuer', other: 'Autre pays', close: 'Fermer' },
  es: { title: 'Desde dónde facturas', text: 'Ajustamos el idioma, la moneda y los impuestos de tus facturas.', cta: 'Continuar', other: 'Otro país', close: 'Cerrar' },
  it: { title: 'Da dove emetti fatture', text: 'Adattiamo lingua, valuta e imposte delle tue fatture.', cta: 'Continua', other: 'Altro paese', close: 'Chiudi' },
  pl: { title: 'Skąd wystawiasz faktury', text: 'Dopasujemy język, walutę i podatki na fakturach.', cta: 'Dalej', other: 'Inny kraj', close: 'Zamknij' },
  nl: { title: 'Vanuit welk land factureer je', text: 'We stemmen taal, valuta en belastingen op je facturen erop af.', cta: 'Doorgaan', other: 'Ander land', close: 'Sluiten' },
  pt: { title: 'De onde emite faturas', text: 'Ajustamos o idioma, a moeda e os impostos das suas faturas.', cta: 'Continuar', other: 'Outro país', close: 'Fechar' },
  sk: { title: 'Odkiaľ fakturuješ', text: 'Podľa krajiny nastavíme jazyk, menu a dane na faktúrach.', cta: 'Pokračovať', other: 'Iná krajina', close: 'Zavrieť' },
}

// Při první návštěvě (bez uložené země) nabídne zemi podle IP / jazyka prohlížeče. Nic neblokuje.
export function CountryChooser() {
  const { chosen, ready, apply, locale } = useCountry()
  const pathname = usePathname()
  const [suggested, setSuggested] = useState<CountryCode | null>(null)
  const [showList, setShowList] = useState(false)
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    // Odkaz na fakturu otevírá klient dodavatele — tomu výběr země nevnucujeme.
    if (!ready || chosen || pathname.startsWith('/f/')) return
    setSuggested(suggestCountry(LOCALE_DEFAULT_COUNTRY[locale]))
    const t = setTimeout(() => setVisible(true), 700)
    return () => clearTimeout(t)
  }, [ready, chosen, pathname, locale])

  const copyLocale = suggested ? COUNTRIES[suggested].locale : locale
  const c = COPY[copyLocale]
  const { nameOf } = useCountryNames(copyLocale)

  if (!visible || !suggested || chosen) return null

  const choose = (code: CountryCode) => {
    setVisible(false)
    apply(code)
  }

  return (
    <div
      role="dialog"
      aria-labelledby="country-chooser-title"
      lang={copyLocale}
      className="fixed inset-x-3 bottom-3 z-[70] max-h-[80dvh] overflow-y-auto rounded-3xl border border-slate-200 bg-white p-5 shadow-[0_2px_8px_rgba(0,0,0,0.04),0_24px_60px_-12px_rgba(15,23,42,0.25)] animate-[cookie-in_0.5s_cubic-bezier(0.16,1,0.3,1)_both] sm:inset-x-auto sm:bottom-6 sm:right-6 sm:w-[380px]"
    >
      <div className="flex items-start justify-between gap-3">
        <h2 id="country-chooser-title" className="text-lg font-semibold tracking-[-0.02em] text-slate-900">{c.title}</h2>
        <button
          type="button"
          onClick={() => choose(LOCALE_DEFAULT_COUNTRY[locale])}
          aria-label={c.close}
          className="-mr-2 -mt-1 grid h-9 w-9 shrink-0 place-items-center rounded-full text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
      <p className="mt-1 text-sm leading-relaxed text-slate-500">{c.text}</p>

      <button
        type="button"
        onClick={() => choose(suggested)}
        className="mt-4 flex w-full items-center gap-3 rounded-2xl bg-slate-900 px-4 py-3.5 text-left text-white transition-transform duration-150 active:scale-[0.99]"
      >
        <CountryFlag code={suggested} className="h-4 w-6" />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[15px] font-semibold">{nameOf(suggested)}</span>
          <span className="block text-xs text-white/60">{LOCALE_NATIVE_NAMES[COUNTRIES[suggested].locale]} · {COUNTRIES[suggested].currency}</span>
        </span>
        <span className="text-sm font-medium">{c.cta} →</span>
      </button>

      {showList ? (
        <CountryList locale={copyLocale} selected={null} onSelect={choose} className="mt-3" />
      ) : (
        <button type="button" onClick={() => setShowList(true)} className="mt-2 h-11 w-full rounded-2xl text-sm font-medium text-slate-500 transition-colors hover:bg-slate-50 hover:text-slate-800">
          {c.other}
        </button>
      )}
    </div>
  )
}
