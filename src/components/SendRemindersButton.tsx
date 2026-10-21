'use client'

import { useCallback, useEffect, useState } from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { Send } from 'lucide-react'
import { emailDeliveryCopy, parseEmailDeliveryResult } from '@/lib/email-delivery-copy'

export function SendRemindersButton() {
  const t = useTranslations('subscription')
  const copy = emailDeliveryCopy(useLocale())
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<string | null>(null)
  const [status, setStatus] = useState<{scheduled:boolean;pending:number;uncertain:number;failed:number} | null>(null)
  const [statusFailed, setStatusFailed] = useState(false)

  const loadStatus = useCallback(async (signal?: AbortSignal) => {
    try {
      const response = await fetch('/api/admin/send-reminders', { cache:'no-store', signal })
      const data = await response.json().catch(() => null)
      if (!response.ok || typeof data?.scheduled !== 'boolean' || !['pending','uncertain','failed'].every(key => Number.isSafeInteger(data[key]) && data[key] >= 0)) throw new Error('Invalid delivery status')
      setStatus(data)
      setStatusFailed(false)
    } catch {
      if (!signal?.aborted) setStatusFailed(true)
    }
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    void loadStatus(controller.signal)
    return () => controller.abort()
  }, [loadStatus])

  async function trigger() {
    setLoading(true)
    setResult(null)
    try {
      const res = await fetch('/api/admin/send-reminders', { method: 'POST' })
      const data = await res.json().catch(() => null)
      const counts = parseEmailDeliveryResult(data)
      if (!res.ok || !counts) throw new Error('Unknown delivery result')
      setResult(copy.result.replace('{reminders}', String(counts.sent)).replace('{invoices}', String(counts.invoiceSent)).replace('{failed}', String(counts.failed)))
    } catch {
      setResult(copy.sendError)
    } finally {
      setLoading(false)
      void loadStatus()
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-3">
      <button
        onClick={trigger}
        disabled={loading}
        className="inline-flex items-center gap-2 bg-brand text-white px-3.5 py-2 rounded-xl text-sm font-medium hover:bg-brand-dark transition disabled:opacity-50"
      >
        <Send className="h-4 w-4" />
        {loading ? t('remindersSending') : t('remindersNow')}
      </button>
      {result && <span className="text-xs text-slate-500">{result}</span>}
      </div>
      <div aria-live="polite" className="space-y-1 text-xs text-slate-500">
        {statusFailed ? <p className="text-amber-700">{copy.error}</p> : status && <>
          <p className={status.scheduled ? 'text-slate-500' : 'text-amber-700'}>{status.scheduled ? copy.ready : copy.missing}</p>
          <p>{copy.pending}: {status.pending} · {copy.uncertain}: {status.uncertain} · {copy.failed}: {status.failed}</p>
        </>}
      </div>
    </div>
  )
}
