'use client'

import { createPortal } from 'react-dom'
import { useEffect, useId, useRef } from 'react'
import Image from 'next/image'
import { useTranslations } from 'next-intl'
import { Check, FileDown, Mail } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { ONBOARDING_STEPS } from '@/lib/onboarding'

interface Props {
  invoiceNumber: string
  clientName: string
  pdfLoading?: boolean
  onEmail: () => void
  onPdf: () => void
  onClose: () => void
}

// Jemné konfety: pár statických proužků v barvách značky (žádná knihovna, při omezeném pohybu bez animace).
const CONFETTI: Array<[left: number, top: number, color: string, rotate: number]> = [
  [8, 6, '#16a34a', 12], [22, 2, '#f59e0b', -20], [30, 12, '#0c0c0e', 35], [62, 3, '#86efac', 10], [74, 9, '#f59e0b', -35],
  [86, 4, '#16a34a', 25], [14, 18, '#86efac', -10], [80, 17, '#0c0c0e', 50], [92, 15, '#86efac', -25], [18, 21, '#16a34a', 15],
]

/** Pochvala od Faktíka po první uložené faktuře: panel zespodu přes otevřenou fakturu. */
export function FirstInvoiceCelebration({ invoiceNumber, clientName, pdfLoading, onEmail, onPdf, onClose }: Props) {
  const t = useTranslations('onboarding')
  const titleId = useId()
  const dialogRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    document.documentElement.dataset.onboarding = 'open'
    dialogRef.current?.focus({ preventScroll: true })
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose() }
    document.addEventListener('keydown', onKey)
    return () => { delete document.documentElement.dataset.onboarding; document.removeEventListener('keydown', onKey) }
  }, [onClose])

  const client = clientName.trim()
  // Portál do <body>: rodičovské `space-y-*` ani posouvání stránky nesmí posunout celoobrazovkovou vrstvu.
  return createPortal(
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-slate-900/40 sm:items-center" onClick={event => { if (event.target === event.currentTarget) onClose() }}>
      <div ref={dialogRef} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby={titleId} data-testid="first-invoice-celebration" className="outline-none relative w-full max-w-md overflow-hidden rounded-t-3xl bg-white px-6 pt-8 pb-[calc(2rem+env(safe-area-inset-bottom))] shadow-2xl animate-[cookie-in_0.3s_cubic-bezier(0.16,1,0.3,1)_both] sm:rounded-3xl sm:pb-8">
        {CONFETTI.map(([left, top, color, rotate], index) => (
          <span key={index} aria-hidden className="absolute h-2.5 w-1.5 rounded-sm motion-safe:animate-[fk-confetti_1.4s_ease-out_both]" style={{ left: `${left}%`, top: `${top}%`, background: color, transform: `rotate(${rotate}deg)`, opacity: 0.85, animationDelay: `${index * 60}ms` }} />
        ))}
        <span aria-hidden className="absolute left-1/2 top-3 h-1 w-10 -translate-x-1/2 rounded-full bg-slate-200 sm:hidden" />
        <div className="flex justify-center">
          <Image src="/assistant/faktik-profile.png" alt="Faktík" width={96} height={96} className="h-24 w-24 rounded-3xl ring-1 ring-emerald-100" />
        </div>
        <h2 id={titleId} className="mt-3 text-center text-xl font-semibold text-slate-900">{t('praise.title')}</h2>
        <p className="mt-1 text-center text-sm text-slate-500">
          {client ? t('praise.text', { number: invoiceNumber, client }) : t('praise.textShort', { number: invoiceNumber })}
        </p>
        <p className="sr-only">{t('praise.stepsDone')}</p>
        <ol className="mt-5 grid grid-cols-3 gap-2" aria-hidden>
          {ONBOARDING_STEPS.map(step => (
            <li key={step} className="flex flex-col items-center gap-1.5 rounded-xl border border-emerald-100 bg-emerald-50/60 px-2 py-3 text-center">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-600 text-white"><Check size={14} /></span>
              <span className="text-[11px] font-medium leading-tight text-slate-700">{t(`steps.${step}`)}</span>
            </li>
          ))}
        </ol>
        <div className="mt-6 space-y-2">
          <Button size="lg" className="w-full" onClick={onEmail}><Mail className="h-4 w-4" />{t('praise.email')}</Button>
          <Button size="lg" variant="secondary" className="w-full" onClick={onPdf} loading={pdfLoading}><FileDown className="h-4 w-4" />{t('praise.pdf')}</Button>
          <button type="button" onClick={onClose} className="w-full py-2 text-sm text-slate-500 hover:text-slate-900">{t('praise.close')}</button>
        </div>
      </div>
    </div>
  , document.body)
}
