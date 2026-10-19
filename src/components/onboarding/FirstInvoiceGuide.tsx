'use client'

import { useEffect, useState } from 'react'
import { Check, ChevronRight, Sparkles, X } from 'lucide-react'
import { Link } from '@/i18n/navigation'
import { trackProductEvent } from '@/lib/analytics/product-events'
import { readConversationScope } from '@/lib/assistant/session'
import { ASSISTANT_LOCALES, type AssistantLocale } from '@/lib/assistant/types'
import { onboardingCopy } from '@/lib/onboarding-copy'
import { FAKTIK_ONBOARDING_EVENT, nextOnboardingStep, readOnboardingPreference, writeOnboardingPreference, type OnboardingPreference, type OnboardingProgress, type OnboardingStep } from '@/lib/onboarding'

interface Props { scope: string; locale: string; progress: OnboardingProgress }
function storage() { try { return window.localStorage } catch { return null } }

export function FirstInvoiceGuide({ scope, locale, progress }: Props) {
  const copy = onboardingCopy(locale)
  const eventLocale: AssistantLocale = ASSISTANT_LOCALES.includes(locale as AssistantLocale) ? locale as AssistantLocale : 'cs'
  const [preference, setPreference] = useState<OnboardingPreference | null>(null)
  const [verifiedScope, setVerifiedScope] = useState<string | null>(null)
  useEffect(() => {
    let disposed = false, request = 0
    const verify = async () => {
      const current = ++request
      setVerifiedScope(null)
      try {
        const actual = await readConversationScope()
        if (disposed || current !== request || actual !== scope) return
        let stored = readOnboardingPreference(scope, storage())
        // Only users who actually saw this guide can complete onboarding. Existing
        // accounts with invoices never emit a synthetic completion on deployment.
        if (progress.invoice && stored.enrolled && !stored.completed) {
          stored = { ...stored, completed: true }
          writeOnboardingPreference(scope, stored, storage())
          trackProductEvent('onboarding_completed', { source: 'onboarding', locale: eventLocale })
        } else if (!progress.invoice && !stored.enrolled) {
          stored = { ...stored, enrolled: true }
          writeOnboardingPreference(scope, stored, storage())
        }
        setPreference(stored)
        setVerifiedScope(scope)
      } catch { /* Verification is required before reading account preferences. */ }
    }
    const hide = () => { request++; setVerifiedScope(null) }
    const visibility = () => { if (document.visibilityState === 'hidden') hide(); else void verify() }
    void verify()
    window.addEventListener('focus', verify)
    window.addEventListener('blur', hide)
    document.addEventListener('visibilitychange', visibility)
    return () => { disposed = true; request++; window.removeEventListener('focus', verify); window.removeEventListener('blur', hide); document.removeEventListener('visibilitychange', visibility) }
  }, [scope, eventLocale, progress.invoice])

  if (verifiedScope !== scope || !preference || progress.invoice) return null

  const toggle = () => {
    const next = { ...preference, dismissed: !preference.dismissed }
    writeOnboardingPreference(scope, next, storage())
    setPreference(next)
  }
  if (preference.dismissed) return <button type="button" onClick={toggle} className="inline-flex items-center gap-2 text-xs text-slate-500 underline-offset-4 hover:text-slate-900 hover:underline"><Sparkles size={13} />{copy.show}</button>

  const stepClick = (step: OnboardingStep | 'assistant') => trackProductEvent('onboarding_step_clicked', { step, source: 'onboarding', locale: eventLocale })
  const steps = [
    { id: 'supplier' as const, title: `${copy.supplier} ${copy.bank}`, done: progress.supplier && progress.bank, href: '/settings#dodavatel', action: copy.supplierAction },
    { id: 'client' as const, title: copy.client, done: progress.client, href: '/clients', action: copy.clientAction },
    { id: 'invoice' as const, title: copy.invoice, done: false, href: '/invoices/new', action: copy.invoiceAction },
  ]
  const completed = steps.filter(step => step.done).length
  return (
    <section aria-labelledby="first-invoice-title" className="rounded-2xl border border-emerald-100 bg-white p-5 shadow-sm md:p-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 id="first-invoice-title" className="font-semibold text-slate-900">{copy.title}</h2>
          <p className="mt-1 text-sm text-slate-500">{copy.description}</p>
        </div>
        <button type="button" onClick={toggle} title={copy.hide} aria-label={copy.hide} className="-mr-1 -mt-1 rounded-full p-2 text-slate-400 hover:bg-slate-50 hover:text-slate-700"><X size={16} /></button>
      </div>
      <p className="sr-only">{copy.progress}: {completed}/3</p>
      <ol className="my-5 grid gap-3 md:grid-cols-3">
        {steps.map((step, index) => (
          <li key={step.id} className={`rounded-xl border p-3 ${step.done ? 'border-emerald-100 bg-emerald-50/60' : 'border-slate-100 bg-slate-50/60'}`}>
            <div className="flex items-start gap-2">
              <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${step.done ? 'bg-emerald-600 text-white' : 'bg-white text-slate-500 ring-1 ring-slate-200'}`} aria-label={step.done ? `${copy.progress}: ${index + 1}` : undefined}>{step.done ? <Check size={14} /> : index + 1}</span>
              <div>
                <p className="text-sm font-medium text-slate-800">{step.title}</p>
                {!step.done && <Link href={step.href} onClick={() => stepClick(step.id)} className="mt-2 inline-flex items-center text-xs font-medium text-emerald-700 hover:underline">{step.action}<ChevronRight size={13} /></Link>}
              </div>
            </div>
          </li>
        ))}
      </ol>
      <button type="button" onClick={() => { stepClick('assistant'); window.dispatchEvent(new CustomEvent(FAKTIK_ONBOARDING_EVENT, { detail: { step: nextOnboardingStep(progress) } })) }} className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-slate-700"><Sparkles size={16} />{copy.help}</button>
    </section>
  )
}
