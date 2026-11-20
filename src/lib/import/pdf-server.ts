import type { createServiceClient } from '@/lib/supabase'
import type { ImportSender } from './types'

type Db = ReturnType<typeof createServiceClient>

export const PDF_BUCKET = 'invoice-pdfs'

export interface ClientMatch {
  id: string
  name: string
  dic: string | null
  address: string | null
  city: string | null
  zip: string | null
  country: string | null
  email: string | null
}

export interface PdfLookup {
  // same = stejné číslo i IČO (nejspíš tatáž faktura), number = číslo už existuje u jiného IČO
  duplicate: 'same' | 'number' | null
  clientMatch: ClientMatch | null
}

// Duplicita a shoda odběratele s adresářem. Všechno jen v rozsahu ověřeného uživatele.
export async function lookupInvoiceAndClient(db: Db, userId: string, number?: string, ico?: string): Promise<PdfLookup> {
  let duplicate: PdfLookup['duplicate'] = null
  if (number) {
    const { data, error } = await db.from('invoices').select('client_ico').eq('user_id', userId).eq('invoice_number', number).limit(1).maybeSingle()
    if (error) throw error
    if (data) duplicate = ico && data.client_ico === ico ? 'same' : 'number'
  }
  let clientMatch: ClientMatch | null = null
  if (ico) {
    const { data, error } = await db.from('clients').select('id, name, dic, address, city, zip, country, email').eq('user_id', userId).eq('ico', ico).limit(1).maybeSingle()
    if (error) throw error
    clientMatch = (data as ClientMatch | null) ?? null
  }
  return { duplicate, clientMatch }
}

// Dodavatel faktury z PDF je sám uživatel: výchozí profil, jinak jméno z účtu.
export async function senderProfile(db: Db, userId: string): Promise<ImportSender> {
  const { data: profile, error } = await db.from('sender_profiles').select('*').eq('user_id', userId)
    .order('is_default', { ascending: false }).limit(1).maybeSingle()
  if (error) throw error
  if (profile) {
    return {
      name: profile.name, ico: profile.ico ?? undefined, dic: profile.dic ?? undefined, email: profile.email ?? undefined,
      phone: profile.phone ?? undefined, address: profile.address ?? undefined, city: profile.city ?? undefined,
      zip: profile.zip ?? undefined, country: profile.country ?? undefined, bank: profile.bank_account ?? undefined, iban: profile.iban ?? undefined,
    }
  }
  const { data: user, error: userError } = await db.from('users').select('full_name, email').eq('id', userId).single()
  if (userError) throw userError
  return { name: user?.full_name || user?.email || 'Dodavatel' }
}

// Odpověď s původním PDF. Soubor se čte na serveru a posílá se přímo; žádná veřejná ani podepsaná adresa nevzniká.
export async function originalPdfResponse(db: Db, userId: string, invoice: { import_file_path?: string | null; import_file_name?: string | null; invoice_number: string }): Promise<Response> {
  const path = invoice.import_file_path
  if (!path || !path.startsWith(`${userId}/`)) return Response.json({ error: 'Not found' }, { status: 404 })
  const { data, error } = await db.storage.from(PDF_BUCKET).download(path)
  if (error || !data) return Response.json({ error: 'Not found' }, { status: 404 })
  const base = (invoice.import_file_name || `${invoice.invoice_number}.pdf`).replace(/[\r\n"\\/]/g, '_')
  const ascii = base.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\x20-\x7e]/g, '_')
  return new Response(await data.arrayBuffer(), {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(base)}`,
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  })
}
