'use client'

import { useState } from 'react'
import { Mail, X } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { Button } from '@/components/ui/button'

interface SendInvoiceModalProps {
  invoiceId: string
  defaultEmail: string
  onClose: () => void
}

// Odeslání faktury e-mailem klientovi (PDF v příloze, text v jazyce dokladu — řeší API).
export function SendInvoiceModal({ invoiceId, defaultEmail, onClose }: SendInvoiceModalProps) {
  const t = useTranslations('invoiceForm')
  const tc = useTranslations('common')
  const [email, setEmail] = useState(defaultEmail)
  const [sending, setSending] = useState(false)
  const [result, setResult] = useState<'ok' | 'err' | null>(null)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  async function send() {
    if (!email) return
    setSending(true)
    setResult(null)
    setErrorMsg(null)
    try {
      const res = await fetch(`/api/invoices/${invoiceId}/send`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      })
      if (res.ok) {
        setResult('ok')
      } else {
        const data = await res.json().catch(() => null)
        setErrorMsg(data?.error ?? null)
        setResult('err')
      }
    } catch {
      setResult('err')
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm mx-4 p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-semibold text-slate-800">{t('sendTitle')}</h3>
          <button onClick={onClose} aria-label={tc('close')} className="text-slate-400 hover:text-slate-700">
            <X className="h-4 w-4" />
          </button>
        </div>
        {result === 'ok' ? (
          <div className="text-center py-4">
            <div className="h-12 w-12 bg-emerald-50 rounded-full flex items-center justify-center mx-auto mb-3">
              <Mail className="h-5 w-5 text-emerald-600" />
            </div>
            <p className="font-medium text-slate-800">{t('sent')}</p>
            <p className="text-sm text-slate-400 mt-1">{t('sentTo', { email })}</p>
            <button onClick={onClose} className="mt-4 text-sm text-brand hover:underline">{tc('close')}</button>
          </div>
        ) : (
          <>
            <p className="text-sm text-slate-500">{t('sendIntro')}</p>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1.5">{t('recipient')}</label>
              <input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder={t('recipientPlaceholder')}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand"
              />
            </div>
            {result === 'err' && (
              <p className="text-xs text-red-500">
                {errorMsg?.includes('only send testing emails') ? t('resendTestMode') : errorMsg ?? t('sendFailed')}
              </p>
            )}
            <div className="flex gap-2 justify-end">
              <Button variant="secondary" size="sm" onClick={onClose}>{tc('cancel')}</Button>
              <Button size="sm" onClick={send} loading={sending} disabled={!email}>
                <Mail className="h-4 w-4" />
                {t('send')}
              </Button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
