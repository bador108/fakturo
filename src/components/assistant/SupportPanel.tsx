'use client'

import { useId, useState, type FormEvent } from 'react'
import { useTranslations } from 'next-intl'
import { Mail, Lightbulb, MessageSquare, Send, ChevronLeft, Loader2 } from 'lucide-react'

type ContactType = 'support' | 'idea' | 'feedback'
const types: ContactType[] = ['support', 'idea', 'feedback']
const icons = {
  support: <Mail className="h-4 w-4 text-brand" />,
  idea: <Lightbulb className="h-4 w-4 text-amber-500" />,
  feedback: <MessageSquare className="h-4 w-4 text-emerald-600" />,
}

/** Human support, ideas and feedback inside Faktík's shared window. */
export function SupportPanel() {
  const t = useTranslations('support')
  const id = useId()
  const [contactType, setContactType] = useState<ContactType | null>(null)
  const [subject, setSubject] = useState('')
  const [message, setMessage] = useState('')
  const [sending, setSending] = useState(false)
  const [sent, setSent] = useState(false)
  const [error, setError] = useState('')

  function openForm(type: ContactType) {
    setContactType(type)
    setSubject(t(`types.${type}.subject`))
    setMessage('')
    setSent(false)
    setError('')
  }

  function backToMenu() {
    setContactType(null)
    setSent(false)
    setError('')
  }

  async function handleSend(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (sending) return
    if (!subject.trim() || !message.trim()) {
      setError(t('fillBoth'))
      return
    }
    setSending(true)
    setError('')
    try {
      const response = await fetch('/api/support', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ subject, message, type: contactType }),
      })
      if (!response.ok) {
        const data = await response.json()
        throw new Error(data.error ?? t('sendFailed'))
      }
      setSent(true)
    } catch (error: unknown) {
      setError(error instanceof Error ? error.message : t('sendFailed'))
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="p-4">
      {contactType && <button type="button" onClick={backToMenu} disabled={sending} className="mb-3 flex items-center gap-1 text-xs text-slate-500 hover:text-slate-800 disabled:opacity-50">
        <ChevronLeft className="h-3.5 w-3.5" /> {t('back')}
      </button>}

      {!contactType && <>
        <div className="space-y-1">
          {types.map(type => (
            <button key={type} type="button" onClick={() => openForm(type)} className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left transition hover:bg-slate-50">
              <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${type === 'idea' ? 'bg-amber-50' : 'bg-emerald-50'}`}>
                {icons[type]}
              </span>
              <span>
                <span className="block text-sm font-medium text-slate-800">{t(`types.${type}.label`)}</span>
                <span className="block text-xs text-slate-500">{type === 'support' ? 'support@fakturo.online' : t(`types.${type}.sub`)}</span>
              </span>
            </button>
          ))}
        </div>
        <p className="mt-4 border-t border-slate-100 pt-4 text-center text-xs text-slate-500">{t('replyTime')}</p>
      </>}

      {contactType && !sent && <form onSubmit={handleSend} noValidate className="space-y-3">
        <p className="text-sm font-semibold text-slate-800">{t(`types.${contactType}.label`)}</p>
        <div>
          <label htmlFor={`${id}-subject`} className="mb-1 block text-xs text-slate-500">{t('subject')}</label>
          <input id={`${id}-subject`} type="text" required maxLength={200} disabled={sending} value={subject} onChange={event => setSubject(event.target.value)} placeholder={t('subjectPlaceholder')} className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-soft" />
        </div>
        <div>
          <label htmlFor={`${id}-message`} className="mb-1 block text-xs text-slate-500">{t('message')}</label>
          <textarea id={`${id}-message`} required maxLength={5000} disabled={sending} value={message} onChange={event => setMessage(event.target.value)} placeholder={t(`types.${contactType}.placeholder`)} rows={4} className="w-full resize-none rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-soft" />
        </div>
        {error && <p role="alert" className="text-xs text-red-500">{error}</p>}
        <button type="submit" disabled={sending} className="flex w-full items-center justify-center gap-2 rounded-lg bg-brand py-2 text-sm font-medium text-white transition hover:bg-brand-dark disabled:opacity-50">
          {sending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
          {sending ? t('sending') : t('send')}
        </button>
      </form>}

      {contactType && sent && <div role="status" className="space-y-2 py-6 text-center">
        <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-emerald-50"><Send className="h-5 w-5 text-emerald-600" /></div>
        <p className="text-sm font-semibold text-slate-800">{t('sent')}</p>
        <p className="text-xs text-slate-500">{t('replyTimeDot')}</p>
        <button type="button" onClick={backToMenu} className="mt-1 text-xs text-brand hover:underline">{t('backToMenu')}</button>
      </div>}
    </div>
  )
}
