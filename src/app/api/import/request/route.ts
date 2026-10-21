import { auth, currentUser } from '@clerk/nextjs/server'
import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase'
import { ensureUser } from '@/lib/ensureUser'
import { notifyOwner } from '@/lib/notifyOwner'
import { apiT } from '@/lib/apiLocale'
import { randomUUID } from 'node:crypto'
import { logRuntimeError } from '@/lib/runtime-log'

// Vercel pustí do funkce nejvýš ~4,5 MB, větší exporty ať uživatel pošle e-mailem.
const MAX_TOTAL = 4 * 1024 * 1024
const MAX_FILES = 10
// Odkaz ke stažení v e-mailu pro vlastníka platí týden.
const LINK_TTL_SECONDS = 7 * 24 * 60 * 60

// Export, který import sám nepřečetl — uloží se do soukromého úložiště a vlastník ho převede ručně.
export async function POST(req: Request) {
  const t = await apiT(req)
  const { userId } = await auth()
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  await ensureUser(userId)

  const form = await req.formData().catch(() => null)
  if (!form) return NextResponse.json({ error: t('attachFile') }, { status: 400 })
  const files = form.getAll('files').filter((f): f is File => f instanceof File && f.size > 0)
  const note = String(form.get('note') ?? '').trim().slice(0, 2000)
  const source = String(form.get('source') ?? '').trim().slice(0, 60)
  if (!files.length) return NextResponse.json({ error: t('attachFile') }, { status: 400 })
  if (files.length > MAX_FILES) return NextResponse.json({ error: t('tooManyFiles', { max: MAX_FILES }) }, { status: 400 })
  if (files.reduce((s, f) => s + f.size, 0) > MAX_TOTAL) {
    return NextResponse.json({ error: t('filesTooLarge') }, { status: 400 })
  }

  const db = createServiceClient()
  const uploaded: string[] = []
  const links: string[] = []
  let requestId: string | null = null
  async function cleanup() {
    if (!uploaded.length) return
    try {
      const { error } = await db.storage.from('imports').remove(uploaded)
      if (error) logRuntimeError({ source: 'handled', area: 'import', code: 'UPLOAD_FAILED', method: 'POST', status: 500 })
    } catch { logRuntimeError({ source: 'handled', area: 'import', code: 'UPLOAD_FAILED', method: 'POST', status: 500 }) }
  }
  try {
    for (const file of files) {
      // Independent random paths also allow two files with the same name in a batch.
      const safe = file.name.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\w.-]+/g, '_').slice(-80) || 'export'
      const path = `${userId}/${randomUUID()}-${safe}`
      uploaded.push(path)
      const { error } = await db.storage.from('imports').upload(path, file, { contentType: file.type || 'application/octet-stream' })
      if (error) throw new Error('UPLOAD_FAILED')
      const { data, error: linkError } = await db.storage.from('imports').createSignedUrl(path, LINK_TTL_SECONDS)
      if (linkError || !data?.signedUrl) throw new Error('SIGNED_LINK_FAILED')
      links.push(`${file.name}: ${data.signedUrl}`)
    }

    const user = await currentUser()
    const email = user?.emailAddresses[0]?.emailAddress ?? null
    const subject = `Převod dat${source ? ` z ${source}` : ''}`
    const message = [note || '(bez poznámky)', '', 'Soubory (odkazy platí 7 dní):', ...links].join('\n')

    requestId = randomUUID()
    const { error: inboxError } = await db.from('inbox_messages').insert({
      id: requestId, source: 'support', category: 'import', email, user_id: userId, subject, message,
    })
    if (inboxError) throw new Error('REQUEST_NOT_SAVED')
    // The inbox record is the durable request. Notification delivery is best effort.
    await notifyOwner(subject, email ?? userId, message).catch(() => {
      logRuntimeError({ source: 'handled', area: 'email', code: 'EMAIL_SEND_FAILED', method: 'POST', status: 503 })
    })
    return NextResponse.json({ ok: true })
  } catch {
    if (requestId) {
      // A transport timeout can hide a successful insert. Never remove files
      // referenced by a durable request, or when the database cannot confirm it.
      try {
        const { data, error } = await db.from('inbox_messages').select('id')
          .eq('id', requestId).eq('user_id', userId).maybeSingle()
        if (data) return NextResponse.json({ ok: true })
        if (error) {
          logRuntimeError({ source: 'handled', area: 'import', code: 'DATABASE_QUERY_FAILED', method: 'POST', status: 503 })
          return NextResponse.json({ error: t('importFailed') }, { status: 503 })
        }
      } catch {
        logRuntimeError({ source: 'handled', area: 'import', code: 'DATABASE_QUERY_FAILED', method: 'POST', status: 503 })
        return NextResponse.json({ error: t('importFailed') }, { status: 503 })
      }
    }
    await cleanup()
    logRuntimeError({ source: 'handled', area: 'import', code: 'UPLOAD_FAILED', method: 'POST', status: 500 })
    return NextResponse.json({ error: t('fileUploadFailed') }, { status: 500 })
  }
}
