import { auth } from '@clerk/nextjs/server'
import { getLocale, getTranslations } from 'next-intl/server'
import { createServiceClient } from '@/lib/supabase'
import { loadOwnMessages, type InboxDb, type OwnMessage } from '@/lib/inbox/own-messages'
import { logRuntimeError } from '@/lib/runtime-log'
import { cn } from '@/lib/utils'

// Osobní schránka: každý přihlášený vidí jen svoje zprávy s Fakturem.
export default async function ZpravyPage() {
  const { userId } = await auth()
  if (!userId) return null

  const t = await getTranslations('messagesPage')
  const locale = await getLocale()
  const db = createServiceClient()
  const { data: user } = await db.from('users').select('email').eq('id', userId).single()

  let messages: OwnMessage[] = []
  let failed = false
  try {
    messages = await loadOwnMessages(db as unknown as InboxDb, { userId, email: user?.email })
  } catch {
    failed = true
    logRuntimeError({ source: 'handled', area: 'database', code: 'DATABASE_QUERY_FAILED', method: 'GET' })
  }

  const sourceLabel = { contact: t('sourceContact'), support: t('sourceApp'), import: t('sourceImport') }

  return (
    <div className="max-w-page">
      <h1 className="text-xl font-bold text-slate-900 mb-1">{t('title')}</h1>
      <p className="text-sm text-slate-500 mb-6">{t('subtitle')}</p>

      {failed ? (
        <div role="alert" className="bg-white rounded-xl border border-slate-100 shadow-sm p-8 text-center text-sm text-slate-500">
          {t('loadFailed')}
        </div>
      ) : messages.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-8 text-center text-sm text-slate-400">
          {t('empty')}
        </div>
      ) : (
        <div className="space-y-3">
          {messages.map(m => (
            <div key={m.id} className="bg-white rounded-xl border border-slate-100 shadow-sm p-5">
              <div className="flex flex-wrap items-center gap-2 mb-2">
                <span className={cn(
                  'text-xs font-medium px-2 py-0.5 rounded-full',
                  m.source === 'contact' ? 'bg-slate-100 text-slate-600' : 'bg-emerald-50 text-emerald-600'
                )}>
                  {sourceLabel[m.source]}
                </span>
                <span className="text-xs text-slate-400">{new Date(m.created_at).toLocaleString(locale)}</span>
              </div>
              <p className="text-sm font-semibold text-slate-900 mb-1">{m.subject}</p>
              <p className="text-sm text-slate-600 whitespace-pre-wrap">{m.message}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
