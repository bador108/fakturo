'use client'

import { useState } from 'react'
import Image from 'next/image'
import { useTranslations } from 'next-intl'
import { X, Mail, Lightbulb, MessageSquare, Send, ChevronLeft } from 'lucide-react'

type ContactType = 'support' | 'idea' | 'feedback'

const TYPE_ICON: Record<ContactType, React.ReactNode> = {
  support: <Mail className="h-4 w-4 text-brand" />,
  idea: <Lightbulb className="h-4 w-4 text-amber-500" />,
  feedback: <MessageSquare className="h-4 w-4 text-emerald-600" />,
}

export function SupportButton() {
  const t = useTranslations('support')
  const TYPE_META = Object.fromEntries((['support', 'idea', 'feedback'] as ContactType[]).map(type => [type, {
    label: t(`types.${type}.label`),
    icon: TYPE_ICON[type],
    defaultSubject: t(`types.${type}.subject`),
    placeholder: t(`types.${type}.placeholder`),
  }])) as Record<ContactType, { label: string; icon: React.ReactNode; defaultSubject: string; placeholder: string }>
  const [open, setOpen] = useState(false)
  const [contactType, setContactType] = useState<ContactType | null>(null)
  const [subject, setSubject] = useState('')
  const [message, setMessage] = useState('')
  const [sending, setSending] = useState(false)
  const [sent, setSent] = useState(false)
  const [error, setError] = useState('')

  function openForm(type: ContactType) {
    setContactType(type)
    setSubject(TYPE_META[type].defaultSubject)
    setMessage('')
    setSent(false)
    setError('')
  }

  function closeAll() {
    setOpen(false)
    setContactType(null)
    setSent(false)
    setError('')
  }

  function backToMenu() {
    setContactType(null)
    setSent(false)
    setError('')
  }

  async function handleSend() {
    if (!subject.trim() || !message.trim()) {
      setError(t('fillBoth'))
      return
    }
    setSending(true)
    setError('')
    try {
      const res = await fetch('/api/support', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ subject, message, type: contactType }),
      })
      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error ?? t('sendFailed'))
      }
      setSent(true)
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : t('sendFailed'))
    } finally {
      setSending(false)
    }
  }

  const meta = contactType ? TYPE_META[contactType] : null

  return (
    <div className="fixed bottom-6 right-4 md:right-6 z-50">
      {open && (
        <div className="absolute bottom-14 right-0 w-[calc(100vw-2rem)] max-w-72 bg-white rounded-2xl border border-slate-100 shadow-2xl overflow-hidden mb-2">

          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 border-b border-slate-50">
            {contactType ? (
              <button onClick={backToMenu} className="text-slate-400 hover:text-slate-700 flex items-center gap-1 text-xs">
                <ChevronLeft className="h-3.5 w-3.5" /> {t('back')}
              </button>
            ) : (
              <span className="text-sm font-semibold text-slate-800">{t('title')}</span>
            )}
            <button onClick={closeAll} aria-label={t('title')} className="text-slate-400 hover:text-slate-700">
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Menu */}
          {!contactType && (
            <>
              <div className="p-2 space-y-1">
                {(['support', 'idea', 'feedback'] as ContactType[]).map((type) => {
                  const m = TYPE_META[type]
                  const bg = type === 'support' ? 'bg-brand-soft' : type === 'idea' ? 'bg-amber-50' : 'bg-emerald-50'
                  const sub = type === 'support' ? 'support@fakturo.online' : t(`types.${type}.sub`)
                  return (
                    <button
                      key={type}
                      onClick={() => openForm(type)}
                      className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-slate-50 transition text-left"
                    >
                      <div className={`h-8 w-8 ${bg} rounded-lg flex items-center justify-center shrink-0`}>
                        {m.icon}
                      </div>
                      <div>
                        <p className="text-sm font-medium text-slate-800">{m.label}</p>
                        <p className="text-xs text-slate-400">{sub}</p>
                      </div>
                    </button>
                  )
                })}
              </div>
              <div className="px-4 py-3 border-t border-slate-50">
                <p className="text-xs text-slate-400 text-center">{t('replyTime')}</p>
              </div>
            </>
          )}

          {/* Form */}
          {contactType && !sent && meta && (
            <div className="p-4 space-y-3">
              <p className="text-sm font-semibold text-slate-800">{meta.label}</p>
              <div>
                <label className="text-xs text-slate-500 mb-1 block">{t('subject')}</label>
                <input
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder={t('subjectPlaceholder')}
                  className="w-full text-sm border border-slate-200 rounded-lg px-3 py-2 bg-white text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-soft"
                />
              </div>
              <div>
                <label className="text-xs text-slate-500 mb-1 block">{t('message')}</label>
                <textarea
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder={meta.placeholder}
                  rows={4}
                  className="w-full text-sm border border-slate-200 rounded-lg px-3 py-2 bg-white text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-soft resize-none"
                />
              </div>
              {error && <p className="text-xs text-red-500">{error}</p>}
              <button
                onClick={handleSend}
                disabled={sending}
                className="w-full flex items-center justify-center gap-2 bg-brand hover:bg-brand-dark disabled:opacity-50 text-white text-sm font-medium py-2 rounded-lg transition"
              >
                <Send className="h-3.5 w-3.5" />
                {sending ? t('sending') : t('send')}
              </button>
            </div>
          )}

          {/* Success */}
          {contactType && sent && (
            <div className="p-6 text-center space-y-2">
              <div className="h-10 w-10 bg-emerald-50 rounded-full flex items-center justify-center mx-auto">
                <Send className="h-5 w-5 text-emerald-600" />
              </div>
              <p className="text-sm font-semibold text-slate-800">{t('sent')}</p>
              <p className="text-xs text-slate-400">{t('replyTimeDot')}</p>
              <button onClick={backToMenu} className="text-xs text-brand hover:underline mt-1">{t('backToMenu')}</button>
            </div>
          )}
        </div>
      )}

      <button
        onClick={() => { setOpen(o => !o); if (open) { setContactType(null); setSent(false) } }}
        className="h-12 w-12 bg-brand hover:bg-brand-dark text-white rounded-full shadow-lg shadow-brand-soft flex items-center justify-center transition"
        title={t('title')}
        aria-label={t('title')}
      >
        {open ? <X className="h-5 w-5" /> : <Image src="/icon.png" alt={t('title')} width={24} height={24} className="brightness-0 invert" />}
      </button>
    </div>
  )
}
