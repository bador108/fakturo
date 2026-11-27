'use client'

import { useId, useState, type FormEvent } from 'react'
import Link from 'next/link'
import { icoChecksumValid, normalizeIco, type AresCompany } from '@/lib/ares'
import { companyInvoiceHref } from '@/lib/forms/client-query'

type Status =
  | { kind: 'idle' }
  | { kind: 'loading' }
  | { kind: 'result'; company: AresCompany }
  | { kind: 'error'; message: string }

const field = 'w-full bg-white border border-slate-200 text-slate-900 rounded-xl px-4 py-3 text-lg font-semibold tracking-wide focus:outline-none focus:ring-2 focus:ring-green-700/30 focus:border-green-700'

function errorMessage(status: number, body: { error?: string } | null): string {
  if (status === 400) return 'IČO musí mít 6 až 8 číslic.'
  if (status === 404) return 'Firma s tímhle IČO v registru ARES není. Zkontroluj číslo, nebo zkus jiné.'
  if (status === 429) return 'Z téhle sítě teď přišlo moc dotazů. Zkus to za chvíli znovu.'
  if (status === 503) return 'Registr ARES teď neodpovídá. Údaje firmy kvůli tomu nejde načíst, zkus to později.'
  return body?.error || 'Vyhledávání se nepovedlo. Zkus to znovu.'
}

export function AresLookup({ initialIco = '' }: { initialIco?: string }) {
  const id = useId()
  const [ico, setIco] = useState(initialIco)
  const [status, setStatus] = useState<Status>({ kind: 'idle' })
  const normalized = normalizeIco(ico)
  const checksumWarning = normalized && !icoChecksumValid(normalized)

  async function search(event: FormEvent) {
    event.preventDefault()
    if (!normalized) {
      setStatus({ kind: 'error', message: 'IČO musí mít 6 až 8 číslic, bez písmen.' })
      return
    }
    setStatus({ kind: 'loading' })
    try {
      const response = await fetch(`/api/ares?ico=${encodeURIComponent(normalized)}`)
      const body = await response.json().catch(() => null)
      if (!response.ok) {
        setStatus({ kind: 'error', message: errorMessage(response.status, body) })
        return
      }
      const company: AresCompany = {
        ico: body.ico || normalized,
        name: body.name || '',
        address: body.address || '',
        city: body.city || '',
        zip: body.zip || '',
        dic: body.dic || '',
        legalForm: body.legalForm || '',
      }
      if (!company.name) {
        setStatus({ kind: 'error', message: 'Registr ARES vrátil neúplnou odpověď.' })
        return
      }
      setStatus({ kind: 'result', company })
    } catch {
      setStatus({ kind: 'error', message: 'Vyhledávání se nepovedlo. Zkontroluj připojení a zkus to znovu.' })
    }
  }

  const company = status.kind === 'result' ? status.company : null
  const addressLine = company ? [company.address, [company.zip, company.city].filter(Boolean).join(' ')].filter(Boolean).join(', ') : ''

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 md:p-8">
      <form onSubmit={search} className="flex flex-col sm:flex-row gap-3 sm:items-end">
        <div className="flex-1 w-full">
          <label htmlFor={`${id}-ico`} className="block text-sm font-semibold text-slate-900 mb-2">IČO</label>
          <input
            id={`${id}-ico`}
            type="text"
            inputMode="numeric"
            autoComplete="off"
            spellCheck={false}
            value={ico}
            onChange={e => setIco(e.target.value)}
            placeholder="12345678"
            className={field}
          />
        </div>
        <button
          type="submit"
          disabled={status.kind === 'loading'}
          className="bg-green-700 text-white px-5 py-3 rounded-xl text-sm font-semibold disabled:opacity-60 shrink-0"
        >
          {status.kind === 'loading' ? 'Hledám…' : 'Vyhledat'}
        </button>
      </form>
      {checksumWarning && status.kind !== 'result' && (
        <p className="mt-3 text-sm text-slate-600">Kontrolní číslice IČO nesedí. Můžeš hledat dál, ale číslo je nejspíš přepsané.</p>
      )}

      {status.kind === 'error' && (
        <p className="mt-5 text-sm text-red-800" role="alert">{status.message}</p>
      )}

      {company && (
        <div className="mt-6 rounded-xl bg-slate-50 border border-slate-100 p-5 md:p-6">
          <h2 className="text-xl font-semibold text-slate-900 m-0">{company.name}</h2>
          <dl className="mt-4 grid gap-3 text-sm sm:text-base">
            <div className="grid gap-1 sm:grid-cols-[10rem_1fr]">
              <dt className="text-slate-600">IČO</dt>
              <dd className="font-semibold text-slate-900 tabular-nums m-0">{company.ico}</dd>
            </div>
            <div className="grid gap-1 sm:grid-cols-[10rem_1fr]">
              <dt className="text-slate-600">DIČ</dt>
              <dd className="font-semibold text-slate-900 m-0">{company.dic || 'V ARESu není uvedeno'}</dd>
            </div>
            <div className="grid gap-1 sm:grid-cols-[10rem_1fr]">
              <dt className="text-slate-600">Právní forma</dt>
              <dd className="font-semibold text-slate-900 m-0">{company.legalForm || 'Neuvedena'}</dd>
            </div>
            <div className="grid gap-1 sm:grid-cols-[10rem_1fr]">
              <dt className="text-slate-600">Sídlo</dt>
              <dd className="font-semibold text-slate-900 m-0">{addressLine || 'Adresa v ARESu chybí'}</dd>
            </div>
          </dl>
          <p className="mt-4 text-sm text-slate-600">Údaje vždy zkontroluj. Registr se může o pár dní zpozdit za skutečným stavem v obchodním nebo živnostenském rejstříku.</p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link
              href={companyInvoiceHref(company)}
              className="bg-green-700 text-white px-5 py-3 rounded-xl text-sm font-semibold no-underline"
            >
              Vystav fakturu této firmě
            </Link>
            <Link
              href="/sign-up"
              className="bg-white text-slate-800 border border-slate-200 px-5 py-3 rounded-xl text-sm font-semibold no-underline"
            >
              Založit účet
            </Link>
          </div>
        </div>
      )}
    </div>
  )
}
