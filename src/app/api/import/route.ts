import { auth } from '@clerk/nextjs/server'
import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase'
import { ensureUser } from '@/lib/ensureUser'
import { getUserPlan, isPaid, FREE_CLIENT_LIMIT } from '@/lib/plan'
import { calcTotals } from '@/lib/utils'
import { nameKey } from '@/lib/import/parse-utils'
import { sanitizeInvoice, sanitizeParty } from '@/lib/import/sanitize'
import type { ImportInvoice, ImportParty, ImportResult, ImportSender } from '@/lib/import/types'
import type { VatRate } from '@/types'
import { apiT } from '@/lib/apiLocale'

export const maxDuration = 60

// Prohlížeč posílá data po dávkách, jedna dávka = nejvýš tolik záznamů.
const MAX_BATCH = 200

type Db = ReturnType<typeof createServiceClient>

const round2 = (n: number) => Math.round(n * 100) / 100

// Založí klienty, kteří v adresáři ještě nejsou (shoda podle IČO, jinak podle názvu). Free plán má strop.
async function createMissingClients(db: Db, userId: string, parties: ImportParty[], paidPlan: boolean) {
  const { data: existing, error } = await db.from('clients').select('name, ico').eq('user_id', userId)
  if (error) throw error
  const known = new Set<string>()
  for (const c of existing ?? []) {
    if (c.ico) known.add(`ico:${c.ico}`)
    known.add(`name:${nameKey(c.name)}`)
  }

  let room = paidPlan ? Number.POSITIVE_INFINITY : Math.max(0, FREE_CLIENT_LIMIT - (existing?.length ?? 0))
  let skipped = 0
  const rows = []
  for (const p of parties) {
    const keys = [p.ico ? `ico:${p.ico}` : null, `name:${nameKey(p.name)}`].filter((k): k is string => !!k)
    if (keys.some(k => known.has(k))) continue
    keys.forEach(k => known.add(k))
    if (room <= 0) { skipped++; continue }
    room--
    rows.push({
      user_id: userId, name: p.name, ico: p.ico ?? null, dic: p.dic ?? null, email: p.email ?? null,
      phone: p.phone ?? null, address: p.address ?? null, city: p.city ?? null, zip: p.zip ?? null, country: p.country ?? 'CZ',
    })
  }
  if (rows.length) {
    const { error: insertError } = await db.from('clients').insert(rows)
    if (insertError) throw insertError
  }
  return { created: rows.length, skipped }
}

// Dodavatel pro faktury z CSV, které údaje o dodavateli nemají: výchozí profil, jinak jméno z účtu.
async function fallbackSender(db: Db, userId: string): Promise<ImportSender> {
  const { data: profile } = await db.from('sender_profiles').select('*').eq('user_id', userId)
    .order('is_default', { ascending: false }).limit(1).maybeSingle()
  if (profile) {
    return {
      name: profile.name, ico: profile.ico ?? undefined, dic: profile.dic ?? undefined, email: profile.email ?? undefined,
      phone: profile.phone ?? undefined, address: profile.address ?? undefined, city: profile.city ?? undefined,
      zip: profile.zip ?? undefined, country: profile.country ?? undefined, bank: profile.bank_account ?? undefined, iban: profile.iban ?? undefined,
    }
  }
  const { data: user } = await db.from('users').select('full_name, email').eq('id', userId).single()
  return { name: user?.full_name || user?.email || 'Dodavatel' }
}

function invoiceRow(userId: string, inv: ImportInvoice, sender: ImportSender, defaultStatus: 'paid' | 'sent') {
  const computed = calcTotals(
    inv.items.map(i => ({ description: i.description, quantity: i.quantity, unit: i.unit ?? 'ks', unit_price: i.unit_price, vat_rate: i.vat_rate as VatRate })),
    inv.vat_payer, false,
  )
  // Součty bereme z původního dokladu (to je, co klient zaplatil); dopočítáme je jen, když chybí.
  const subtotal = inv.subtotal ?? round2(computed.subtotal)
  const total = inv.total ?? round2(computed.total)
  return {
    user_id: userId,
    invoice_number: inv.invoice_number,
    invoice_type: inv.invoice_type,
    status: inv.paid === true ? 'paid' : inv.paid === false ? 'sent' : defaultStatus,
    sender_name: sender.name, sender_address: sender.address ?? null, sender_city: sender.city ?? null,
    sender_zip: sender.zip ?? null, sender_country: sender.country ?? 'CZ', sender_ico: sender.ico ?? null,
    sender_dic: sender.dic ?? null, sender_email: sender.email ?? null, sender_phone: sender.phone ?? null,
    sender_bank: sender.bank ?? null, sender_iban: sender.iban ?? null,
    client_name: inv.client.name, client_address: inv.client.address ?? null, client_city: inv.client.city ?? null,
    client_zip: inv.client.zip ?? null, client_country: inv.client.country ?? 'CZ', client_ico: inv.client.ico ?? null,
    client_dic: inv.client.dic ?? null, client_email: inv.client.email ?? null,
    issue_date: inv.issue_date, due_date: inv.due_date, duzp: inv.duzp ?? inv.issue_date,
    currency: inv.currency, vat_payer: inv.vat_payer, reverse_charge: false,
    subtotal, vat_amount: inv.vat_amount ?? round2(total - subtotal), total,
    variable_symbol: inv.variable_symbol ?? null, notes: inv.notes ?? null, payment_method: 'bank_transfer',
  }
}

async function importInvoices(db: Db, userId: string, raw: unknown[], defaultStatus: 'paid' | 'sent', paidPlan: boolean): Promise<ImportResult> {
  const valid = raw.map(sanitizeInvoice).filter((i): i is ImportInvoice => !!i)
  const result: ImportResult = { imported: 0, duplicates: 0, invalid: raw.length - valid.length, clientsCreated: 0, clientsSkippedByLimit: 0 }
  if (!valid.length) return result

  // Čísla faktur jsou u uživatele unikátní — co už existuje (i v rámci dávky), přeskočíme.
  const numbers = Array.from(new Set(valid.map(i => i.invoice_number)))
  const { data: existing, error } = await db.from('invoices').select('invoice_number').eq('user_id', userId).in('invoice_number', numbers)
  if (error) throw error
  const taken = new Set((existing ?? []).map(e => e.invoice_number as string))
  const fresh = valid.filter(inv => {
    if (taken.has(inv.invoice_number)) { result.duplicates++; return false }
    taken.add(inv.invoice_number)
    return true
  })
  if (!fresh.length) return result

  const fallback = fresh.some(i => !i.sender) ? await fallbackSender(db, userId) : null
  const { data: inserted, error: insertError } = await db.from('invoices')
    .insert(fresh.map(inv => invoiceRow(userId, inv, inv.sender ?? fallback!, defaultStatus)))
    .select('id, invoice_number')
  if (insertError) throw insertError

  const idByNumber = new Map((inserted ?? []).map(r => [r.invoice_number as string, r.id as string]))
  const items = fresh.flatMap(inv => inv.items.map((item, position) => ({
    invoice_id: idByNumber.get(inv.invoice_number),
    position,
    description: item.description,
    quantity: item.quantity,
    unit: item.unit ?? 'ks',
    unit_price: item.unit_price,
    // total si databáze dopočítá sama (generovaný sloupec)
    vat_rate: item.vat_rate,
  }))).filter(i => i.invoice_id)
  if (items.length) {
    const { error: itemsError } = await db.from('invoice_items').insert(items)
    if (itemsError) {
      // Faktury bez položek nechceme — dávku vrátíme, ať se dá zkusit znovu.
      await db.from('invoices').delete().in('id', Array.from(idByNumber.values()))
      throw itemsError
    }
  }
  result.imported = inserted?.length ?? 0

  const clients = await createMissingClients(db, userId, fresh.map(i => i.client), paidPlan)
  result.clientsCreated = clients.created
  result.clientsSkippedByLimit = clients.skipped
  return result
}

// Převod dat z jiné fakturační aplikace. Importované faktury se nepočítají do měsíčního limitu Free plánu
// (jde o historii), klienti ano.
export async function POST(req: Request) {
  const t = await apiT(req)
  const { userId } = await auth()
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  await ensureUser(userId)

  const body = await req.json().catch(() => null) as { kind?: string; items?: unknown; status?: string } | null
  if (!body || !Array.isArray(body.items)) return NextResponse.json({ error: t('importMissing') }, { status: 400 })
  if (body.items.length > MAX_BATCH) return NextResponse.json({ error: t('tooManyRecords', { max: MAX_BATCH }) }, { status: 400 })

  const db = createServiceClient()
  const paidPlan = isPaid(await getUserPlan(userId))

  try {
    if (body.kind === 'invoices') {
      const status = body.status === 'sent' ? 'sent' : 'paid'
      return NextResponse.json(await importInvoices(db, userId, body.items, status, paidPlan))
    }
    if (body.kind === 'clients') {
      const parties = body.items.map(sanitizeParty).filter((p): p is ImportParty => !!p)
      const clients = await createMissingClients(db, userId, parties, paidPlan)
      const result: ImportResult = {
        imported: clients.created, duplicates: parties.length - clients.created - clients.skipped,
        invalid: body.items.length - parties.length, clientsCreated: clients.created, clientsSkippedByLimit: clients.skipped,
      }
      return NextResponse.json(result)
    }
    return NextResponse.json({ error: t('unknownImport') }, { status: 400 })
  } catch (e) {
    console.error('/api/import:', e)
    return NextResponse.json({ error: t('importFailed') }, { status: 500 })
  }
}
