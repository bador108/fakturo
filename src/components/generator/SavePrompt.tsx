'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { X } from 'lucide-react'
import type { Locale } from '@/lib/countries'
import { trackProductEvent } from '@/lib/analytics/product-events'
import { savePromptAfterDownload, visibleSavePrompt, type SavePromptAnchor } from '@/lib/forms/save-prompt'
import { savePromptCopy, type SavePromptCopy } from '@/lib/forms/save-prompt-copy'

// Inline (not fixed) so it never covers the form, the cookie bar or Faktík on mobile.
export function SavePrompt({ copy, busy, onSave, onClose }: { copy: SavePromptCopy; busy: boolean; onSave: () => void; onClose: () => void }) {
  return (
    <div role="status" aria-live="polite" data-testid="generator-save-prompt" className="relative w-full rounded-fk-card border border-fk-accent-soft bg-fk-surface p-4 pr-12 shadow-fk-card">
      <p className="font-semibold text-fk-ink">{copy.title}</p>
      <p className="mt-1 text-sm text-fk-body">{copy.text}</p>
      <button type="button" onClick={onSave} disabled={busy} className="mt-3 min-h-11 rounded-xl bg-fk-accent px-5 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-fk-accent-strong disabled:opacity-50">
        {copy.save}
      </button>
      <button type="button" onClick={onClose} aria-label={copy.close} title={copy.close} className="absolute right-1.5 top-1.5 flex h-11 w-11 items-center justify-center rounded-xl text-fk-muted transition hover:bg-fk-sunken hover:text-fk-ink">
        <X className="h-5 w-5" />
      </button>
    </div>
  )
}

/** All prompt state for the generator page; analytics carry only fixed labels, never form data. */
export function useSavePrompt(session: { scope: string | null | undefined; status: 'verifying' | 'ready' | 'unavailable' }, locale: Locale) {
  const [anchor, setAnchor] = useState<SavePromptAnchor | null>(null)
  const [dismissed, setDismissed] = useState(false)
  const visible = visibleSavePrompt({ scope: session.scope, status: session.status, anchor, dismissed })
  const shown = visible !== null
  // Session re-verification (focus, transfer click) briefly hides the prompt; report one opening only.
  const reported = useRef(false)
  useEffect(() => {
    if (!shown || reported.current) return
    reported.current = true
    trackProductEvent('generator_save_prompt_shown', { locale })
  }, [shown, locale])
  const downloaded = useCallback((at: SavePromptAnchor, requestScope: string | null | undefined) => {
    setAnchor(current => savePromptAfterDownload(true, requestScope, at, current))
  }, [])
  const reset = useCallback(() => { reported.current = false; setAnchor(null) }, [])
  const dismiss = useCallback(() => setDismissed(true), [])
  return { visible, downloaded, reset, dismiss, copy: savePromptCopy(locale) }
}
