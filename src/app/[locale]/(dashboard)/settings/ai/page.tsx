import { currentUser } from '@clerk/nextjs/server'
import { getLocale } from 'next-intl/server'
import { notFound } from 'next/navigation'
import { Link } from '@/i18n/navigation'
import { isAdmin } from '@/lib/stripe'
import { configuredModels } from '@/lib/ai/diagnostics'
import { assistantConfig } from '@/lib/assistant/config'
import { AiDiagnostics } from '@/components/settings/AiDiagnostics'
import { nvidiaRoleModel, nvidiaRetrievalConfig } from '@/lib/ai/config'
import { knowledgeChunks } from '@/lib/assistant/knowledge'
import { loadKnowledgeIndex } from '@/lib/assistant/retrieval-index'
import { ASSISTANT_LOCALES } from '@/lib/assistant/types'

export default async function AiSettingsPage() {
  const user = await currentUser()
  const email = user?.primaryEmailAddress
  if (email?.verification?.status !== 'verified' || !isAdmin(email.emailAddress)) notFound()
  const requested = await getLocale()
  const locale = ASSISTANT_LOCALES.find(value => value === requested) ?? 'cs'
  const retrieval = nvidiaRetrievalConfig()
  const indexed = !!retrieval && !!loadKnowledgeIndex(locale, nvidiaRoleModel('embedding'), knowledgeChunks(locale))
  const revision = process.env.VERCEL_GIT_COMMIT_SHA
  return <div className="max-w-3xl space-y-6">
    <Link href="/settings" className="text-sm text-emerald-700">← Nastavení</Link>
    <div><h1 className="text-2xl font-semibold text-slate-900">Připojení Faktíka</h1><p className="mt-2 text-sm text-slate-500">Pouze pro správce. Poskytovatel chatu: {assistantConfig()?.provider ?? 'není nastavený'}.</p></div>
    {revision && /^[a-f0-9]{40}$/.test(revision) && <p className="text-xs text-slate-500">Nasazená verze: {revision.slice(0, 7)}</p>}
    <p className="text-sm text-slate-600">Znalostní báze ({locale}): {!retrieval ? 'místní hledání v návodech bez externích vyhledávacích modelů.' : indexed ? 'index je připravený pro vyhledávání podle významu.' : 'index není připravený; používá se místní hledání a externí řazení podkladů.'}</p>
    <AiDiagnostics initial={configuredModels()} />
  </div>
}
