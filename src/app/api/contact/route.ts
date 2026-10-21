import { NextResponse } from 'next/server'
import { logRuntimeError } from '@/lib/runtime-log'
import { checkRateLimit, getClientIp } from '@/lib/rateLimit'
import { createServiceClient } from '@/lib/supabase'
import { notifyOwner } from '@/lib/notifyOwner'
import { apiT, requestLocale } from '@/lib/apiLocale'

const RATE_LIMIT_MAX = 5
const RATE_LIMIT_WINDOW_MIN = 60

// Veřejný endpoint (kontaktní formulář, bez přihlášení) — rate-limitovaný podle IP,
// ať to nejde zneužít na spam přes support@fakturo.online.
export async function POST(req: Request) {
  const t = await apiT(req)
  const ip = getClientIp(req)
  const allowed = await checkRateLimit('contact_form_requests', ip, RATE_LIMIT_MAX, RATE_LIMIT_WINDOW_MIN)
  if (!allowed) {
    return NextResponse.json({ error: t('contactTooMany') }, { status: 429 })
  }

  const { jmeno, email, predmet, zprava } = await req.json().catch(() => ({}))
  if (!jmeno || !email || !predmet || !zprava) {
    return NextResponse.json({ error: t('contactMissing') }, { status: 400 })
  }
  if ([jmeno, email, predmet, zprava].some(v => typeof v !== 'string') || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: t('invalidData') }, { status: 400 })
  }
  if (jmeno.length > 200 || zprava.length > 5000) {
    return NextResponse.json({ error: t('contactTooLong') }, { status: 400 })
  }

  const predmetLabel: Record<string, string> = {
    dotaz: 'Dotaz k produktu',
    'technicka-podpora': 'Technická podpora',
    'fakturace-platba': 'Fakturace a platba',
    spoluprace: 'Spolupráce',
    jine: 'Jiné',
  }

  // Zprávy z cizojazyčné verze webu mají v předmětu jazyk, ať je jasné, v jakém odpovědět.
  const locale = requestLocale(req)
  const subject = `${locale === 'cs' ? '' : `[${locale.toUpperCase()}] `}${predmetLabel[predmet] ?? predmet}`
  const db = createServiceClient()

  const { error } = await db.from('inbox_messages').insert({
    source: 'contact',
    category: predmet,
    name: jmeno,
    email,
    subject,
    message: zprava,
  })

  if (error) {
    logRuntimeError({ source: 'handled', area: 'email', code: 'CONTACT_SAVE_FAILED', method: 'POST' })
    return NextResponse.json({ error: t('contactFailed') }, { status: 500 })
  }

  await notifyOwner(subject, `${jmeno} (${email})`, zprava)

  return NextResponse.json({ success: true })
}
