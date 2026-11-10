'use client'

import { useCallback, useEffect, useState } from 'react'
import { Sparkles } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useRouter } from '@/i18n/navigation'
import { trackProductEvent } from '@/lib/analytics/product-events'
import { readConversationScope } from '@/lib/assistant/session'
import { ASSISTANT_LOCALES, type AssistantLocale } from '@/lib/assistant/types'
import { nextOnboardingStep, readOnboardingPreference, shouldShowWizard, writeOnboardingPreference, type OnboardingPreference, type OnboardingProgress } from '@/lib/onboarding'
import { OnboardingWizard } from './OnboardingWizard'

interface Props { scope: string; locale: string; progress: OnboardingProgress }
function storage() { try { return window.localStorage } catch { return null } }

// Účet bez první faktury dostane po registraci průvodce na celou obrazovku (3 kroky).
// Kdo ho zavře, vidí na přehledu jen nenápadný odkaz, kterým ho otevře znovu.
export function FirstInvoiceGuide({ scope, locale, progress }: Props) {
  const t = useTranslations('onboarding')
  const router = useRouter()
  const eventLocale: AssistantLocale = ASSISTANT_LOCALES.includes(locale as AssistantLocale) ? locale as AssistantLocale : 'cs'
  const [preference, setPreference] = useState<OnboardingPreference | null>(null)
  const [verifiedScope, setVerifiedScope] = useState<string | null>(null)
  useEffect(() => {
    let disposed = false, request = 0
    const verify = async () => {
      const current = ++request
      try {
        const actual = await readConversationScope()
        if (disposed || current !== request) return
        if (actual !== scope) { setVerifiedScope(null); return }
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
    // Průvodce na celou obrazovku se při přepnutí okna nezavírá (rozpsaná pole by zmizela);
    // účet se jen znovu ověří po návratu a při jiném účtu se průvodce skryje.
    const visibility = () => { if (document.visibilityState === 'visible') void verify() }
    void verify()
    window.addEventListener('focus', verify)
    document.addEventListener('visibilitychange', visibility)
    return () => { disposed = true; request++; window.removeEventListener('focus', verify); document.removeEventListener('visibilitychange', visibility) }
  }, [scope, eventLocale, progress.invoice])

  const setDismissed = useCallback((dismissed: boolean) => {
    setPreference(current => {
      if (!current) return current
      const next = { ...current, dismissed }
      writeOnboardingPreference(scope, next, storage())
      return next
    })
  }, [scope])
  const close = useCallback(() => { setDismissed(true); router.refresh() }, [setDismissed, router])

  if (verifiedScope !== scope || !preference || progress.invoice) return null

  if (!shouldShowWizard(progress, preference)) {
    return preference.completed ? null : (
      <button type="button" onClick={() => setDismissed(false)} className="inline-flex items-center gap-2 text-xs text-slate-500 underline-offset-4 hover:text-slate-900 hover:underline">
        <Sparkles size={13} />{t('reopen')}
      </button>
    )
  }
  return <OnboardingWizard initialStep={nextOnboardingStep(progress)} clientDone={progress.client} eventLocale={eventLocale} onClose={close} />
}
