'use client'

import { useEffect, useRef, useState } from 'react'
import { Check, X } from 'lucide-react'
import { usePathname } from '@/i18n/navigation'
import { cn } from '@/lib/utils'
import { COUNTRIES, COUNTRY_CODES, LOCALES, LOCALE_DEFAULT_COUNTRY, LOCALE_NATIVE_NAMES, type CountryCode, type Locale } from '@/lib/countries'
import { useAccountCountry } from './AppCountry'
import { CountryFlag } from './CountryFlag'
import { useCountryNames } from './CountryList'
import { suggestCountry, useCountry } from './useCountry'

// Texty okna jsou v právě zvoleném jazyce, ne v jazyce stránky — Američan na české stránce musí rozumět.
const COPY: Record<Locale, { title: string; text: string; country: string; language: string; cta: string; close: string; noVat: string }> = {
  cs: { title: 'Odkud fakturuješ', text: 'Podle země nastavíme měnu, DPH a daně na fakturách. Jazyk si můžeš zvolit jiný.', country: 'Země', language: 'Jazyk', cta: 'Pokračovat', close: 'Zavřít', noVat: 'bez DPH' },
  en: { title: 'Where do you invoice from', text: 'Your country sets the currency, VAT and taxes on your invoices. You can pick a different language.', country: 'Country', language: 'Language', cta: 'Continue', close: 'Close', noVat: 'no sales tax' },
  de: { title: 'Von wo aus stellst du Rechnungen', text: 'Das Land bestimmt Währung, Umsatzsteuer und Steuern auf deinen Rechnungen. Die Sprache kannst du frei wählen.', country: 'Land', language: 'Sprache', cta: 'Weiter', close: 'Schließen', noVat: 'ohne USt.' },
  fr: { title: 'D’où facturez-vous', text: 'Le pays définit la devise, la TVA et les taxes de vos factures. La langue reste au choix.', country: 'Pays', language: 'Langue', cta: 'Continuer', close: 'Fermer', noVat: 'sans TVA' },
  es: { title: 'Desde dónde facturas', text: 'El país define la moneda, el IVA y los impuestos de tus facturas. El idioma lo eliges tú.', country: 'País', language: 'Idioma', cta: 'Continuar', close: 'Cerrar', noVat: 'sin IVA' },
  it: { title: 'Da dove emetti fatture', text: 'Il paese definisce valuta, IVA e imposte delle tue fatture. La lingua la scegli tu.', country: 'Paese', language: 'Lingua', cta: 'Continua', close: 'Chiudi', noVat: 'senza IVA' },
  pl: { title: 'Skąd wystawiasz faktury', text: 'Kraj ustala walutę, VAT i podatki na fakturach. Język możesz wybrać inny.', country: 'Kraj', language: 'Język', cta: 'Dalej', close: 'Zamknij', noVat: 'bez VAT' },
  nl: { title: 'Vanuit welk land factureer je', text: 'Het land bepaalt valuta, btw en belastingen op je facturen. De taal kies je zelf.', country: 'Land', language: 'Taal', cta: 'Doorgaan', close: 'Sluiten', noVat: 'zonder btw' },
  pt: { title: 'De onde emite faturas', text: 'O país define a moeda, o IVA e os impostos das suas faturas. O idioma é à sua escolha.', country: 'País', language: 'Idioma', cta: 'Continuar', close: 'Fechar', noVat: 'sem IVA' },
  sk: { title: 'Odkiaľ fakturuješ', text: 'Podľa krajiny nastavíme menu, DPH a dane na faktúrach. Jazyk si môžeš zvoliť iný.', country: 'Krajina', language: 'Jazyk', cta: 'Pokračovať', close: 'Zavrieť', noVat: 'bez DPH' },
}

// Ask only when a visitor starts the public invoice tool. Marketing, account
// and shared-document pages stay unobstructed; account settings remain separate.
function skipCountryChooser(path: string): boolean {
  return path !== '/faktura-online-zdarma'
}

// Při první faktuře bez uložené země nabídneme zemi a jazyk.
export function CountryChooser() {
  const { chosen, ready, apply, locale } = useCountry()
  const account = useAccountCountry()
  const pathname = usePathname()
  const [visible, setVisible] = useState(false)
  const [country, setCountry] = useState<CountryCode>(LOCALE_DEFAULT_COUNTRY[locale])
  const [lang, setLang] = useState<Locale>(locale)
  const [langTouched, setLangTouched] = useState(false)
  // Pořadí zemí se určí jednou při otevření — při změně jazyka se dlaždice nesmí přeskládat pod kurzorem
  const [order, setOrder] = useState<CountryCode[]>([])
  const ctaRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    // Odkaz na fakturu otevírá klient dodavatele a v appce platí země z účtu — tam okno nevnucujeme.
    if (!ready || chosen || account || skipCountryChooser(pathname)) return
    const s = suggestCountry(LOCALE_DEFAULT_COUNTRY[locale])
    // Navržená země první, zbytek podle abecedy v jejím jazyce
    const names = new Intl.DisplayNames([COUNTRIES[s].locale], { type: 'region' })
    const rest = COUNTRY_CODES.filter(x => x !== s).sort((a, b) => (names.of(a) ?? a).localeCompare(names.of(b) ?? b, COUNTRIES[s].locale))
    setOrder([s, ...rest])
    setCountry(s)
    setLang(COUNTRIES[s].locale)
    const t = setTimeout(() => setVisible(true), 400)
    return () => clearTimeout(t)
  }, [ready, chosen, account, pathname, locale])

  const open = visible && !chosen && !account && !skipCountryChooser(pathname)
  useEffect(() => {
    if (!open) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    // Faktík's launcher hides while this dialog is open (see BotcraftWidget.module.css).
    document.documentElement.dataset.countryChooser = 'open'
    ctaRef.current?.focus({ preventScroll: true })
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') dismiss() }
    document.addEventListener('keydown', onKey)
    return () => { document.body.style.overflow = prev; delete document.documentElement.dataset.countryChooser; document.removeEventListener('keydown', onKey) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  const c = COPY[lang]
  const { nameOf } = useCountryNames(lang)

  if (!open) return null

  const cfg = COUNTRIES[country]
  const vat = cfg.vatRates.filter(r => r > 0)
  const summary = `${cfg.currency} · ${vat.length ? `${cfg.vatName} ${vat.join(' / ')} %` : c.noVat}`

  function pickCountry(code: CountryCode) {
    setCountry(code)
    if (!langTouched) setLang(COUNTRIES[code].locale)
  }
  function confirm() { setVisible(false); apply(country, lang) }
  // Zavření = zůstat u jazyka stránky a jeho výchozí země
  function dismiss() { setVisible(false); apply(LOCALE_DEFAULT_COUNTRY[locale]) }

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center p-3 sm:p-6">
      <div aria-hidden onClick={dismiss} className="absolute inset-0 bg-slate-950/45 backdrop-blur-[3px] animate-[backdrop-in_0.3s_ease-out_both]" />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="country-chooser-title"
        lang={lang}
        className="relative flex max-h-[calc(100dvh-24px)] w-full max-w-[680px] flex-col overflow-hidden rounded-[28px] bg-white shadow-[0_2px_6px_rgba(15,23,42,0.05),0_40px_100px_-24px_rgba(15,23,42,0.5)] animate-[chooser-in_0.5s_cubic-bezier(0.16,1,0.3,1)_both]"
      >
        <div className="overflow-y-auto px-5 pb-5 pt-6 sm:px-8 sm:pt-8">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 id="country-chooser-title" className="text-[26px] font-semibold leading-[1.1] tracking-[-0.03em] text-slate-900 sm:text-[30px]">{c.title}</h2>
              <p className="mt-2 max-w-md text-sm leading-relaxed text-slate-500">{c.text}</p>
            </div>
            <button type="button" onClick={dismiss} aria-label={c.close} className="-mr-2 -mt-1 grid h-10 w-10 shrink-0 place-items-center rounded-full text-slate-400 transition-colors duration-150 hover:bg-slate-100 hover:text-slate-700">
              <X className="h-4 w-4" />
            </button>
          </div>

          <p className="mt-7 text-[11px] font-semibold uppercase tracking-[0.1em] text-slate-600">{c.country}</p>
          <div role="radiogroup" aria-label={c.country} className="stagger mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
            {order.map(code => {
              const on = code === country
              return (
                <button
                  key={code}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => pickCountry(code)}
                  className={cn(
                    'relative flex min-h-[48px] items-center gap-2.5 rounded-2xl border px-3 py-2 text-left transition-[background-color,border-color,box-shadow] duration-150',
                    on ? 'border-slate-900 bg-white shadow-[0_0_0_1px_#0f172a]' : 'border-slate-200/80 bg-slate-50/70 hover:border-slate-300 hover:bg-white',
                  )}
                >
                  <CountryFlag code={code} className="h-4 w-6" />
                  <span className="min-w-0 flex-1 text-sm font-medium leading-snug text-slate-900 line-clamp-2">{nameOf(code)}</span>
                  {on && <Check className="h-4 w-4 shrink-0 text-slate-900" strokeWidth={2.5} />}
                </button>
              )
            })}
          </div>

          <p className="mt-7 text-[11px] font-semibold uppercase tracking-[0.1em] text-slate-600">{c.language}</p>
          <div role="radiogroup" aria-label={c.language} className="mt-3 flex flex-wrap gap-1.5">
            {LOCALES.map(l => (
              <button
                key={l}
                type="button"
                role="radio"
                aria-checked={l === lang}
                lang={l}
                onClick={() => { setLang(l); setLangTouched(true) }}
                className={cn(
                  'h-9 rounded-full px-3.5 text-sm transition-colors duration-150',
                  l === lang ? 'bg-slate-900 font-medium text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200/80 hover:text-slate-900',
                )}
              >
                {LOCALE_NATIVE_NAMES[l]}
              </button>
            ))}
          </div>
        </div>

        <div className="flex shrink-0 items-center justify-between gap-3 border-t border-slate-100 bg-white px-5 py-4 sm:px-8">
          <p className="flex min-w-0 items-center gap-2.5 text-sm text-slate-500">
            <CountryFlag code={country} className="h-4 w-6" />
            <span className="truncate">{summary}</span>
          </p>
          <button
            ref={ctaRef}
            type="button"
            onClick={confirm}
            className="h-11 shrink-0 rounded-full bg-[#15803d] px-5 text-sm font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.15)] transition-[transform,background-color] duration-150 hover:-translate-y-px hover:bg-[#166534] active:translate-y-0 active:scale-[0.98] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#15803d] focus-visible:ring-offset-2"
          >
            {c.cta}
          </button>
        </div>
      </div>
    </div>
  )
}
