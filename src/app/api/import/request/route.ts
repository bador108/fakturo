import { auth, currentUser } from '@clerk/nextjs/server'
import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase'
import { ensureUser } from '@/lib/ensureUser'
import { notifyOwner } from '@/lib/notifyOwner'

// Vercel pustí do funkce nejvýš ~4,5 MB, větší exporty ať uživatel pošle e-mailem.
const MAX_TOTAL = 4 * 1024 * 1024
const MAX_FILES = 10
// Odkaz ke stažení v e-mailu pro vlastníka platí týden.
const LINK_TTL_SECONDS = 7 * 24 * 60 * 60

// Export, který import sám nepřečetl — uloží se do soukromého úložiště a vlastník ho převede ručně.
export async function POST(req: Request) {
  const { userId } = await auth()
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  await ensureUser(userId)

  const form = await req.formData()
  const files = form.getAll('files').filter((f): f is File => f instanceof File && f.size > 0)
  const note = String(form.get('note') ?? '').trim().slice(0, 2000)
  const source = String(form.get('source') ?? '').trim().slice(0, 60)
  if (!files.length) return NextResponse.json({ error: 'Přilož aspoň jeden soubor' }, { status: 400 })
  if (files.length > MAX_FILES) return NextResponse.json({ error: `Najednou jde poslat nejvýš ${MAX_FILES} souborů` }, { status: 400 })
  if (files.reduce((s, f) => s + f.size, 0) > MAX_TOTAL) {
    return NextResponse.json({ error: 'Soubory mají dohromady víc než 4 MB — pošli je prosím e-mailem na support@fakturo.online' }, { status: 400 })
  }

  const db = createServiceClient()
  const stamp = new Date().toISOString().replace(/[:.]/g, '-')
  const links: string[] = []
  for (const file of files) {
    // Název souboru od uživatele jen očistíme — do cesty nesmí propadnout lomítka ani divné znaky.
    const safe = file.name.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\w.-]+/g, '_').slice(-80)
    const path = `${userId}/${stamp}-${safe}`
    const { error } = await db.storage.from('imports').upload(path, file, { contentType: file.type || 'application/octet-stream' })
    if (error) {
      console.error('/api/import/request: upload', error)
      return NextResponse.json({ error: 'Soubor se nepodařilo nahrát' }, { status: 500 })
    }
    const { data } = await db.storage.from('imports').createSignedUrl(path, LINK_TTL_SECONDS)
    links.push(`${file.name}: ${data?.signedUrl ?? path}`)
  }

  const user = await currentUser()
  const email = user?.emailAddresses[0]?.emailAddress ?? null
  const subject = `Převod dat${source ? ` z ${source}` : ''}`
  const message = [note || '(bez poznámky)', '', 'Soubory (odkazy platí 7 dní):', ...links].join('\n')

  const { error: inboxError } = await db.from('inbox_messages').insert({
    source: 'support', category: 'import', email, user_id: userId, subject, message,
  })
  if (inboxError) console.error('/api/import/request: inbox', inboxError)
  await notifyOwner(subject, email ?? userId, message)

  return NextResponse.json({ ok: true })
}
