import { exportUserId } from '@/lib/accountant'
import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase'
import { getUserPlan, isPaid } from '@/lib/plan'
import { apiT } from '@/lib/apiLocale'

type Row = (string | number | boolean | null | undefined)[]

// Excel v českém prostředí čeká středník; BOM zajistí správnou diakritiku. Buňky, které by Excel
// vyhodnotil jako vzorec (=, +, -, @), dostanou apostrof, ať se z cizího textu nespustí vzorec.
function cell(value: Row[number]): string {
  if (value === null || value === undefined) return ''
  let s = String(value)
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`
  return /[;"\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

function toCsv(header: string[], rows: Row[]): string {
  return '﻿' + [header, ...rows].map(r => r.map(cell).join(';')).join('\r\n') + '\r\n'
}

const num = (n: unknown) => (n === null || n === undefined ? '' : String(Number(n)).replace('.', ','))

// Export vlastních dat uživatele (právo na přenositelnost). Faktury a klienti jsou v každém plánu,
// výdaje jsou součástí placených plánů stejně jako jejich evidence.
export async function GET(req: Request) {
  const t = await apiT(req)
  // přihlášený uživatel, nebo účetní s odkazem (?ucetni=token)
  const userId = await exportUserId(req)
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const type = new URL(req.url).searchParams.get('type') ?? 'invoices'
  const db = createServiceClient()
  const stamp = new Date().toISOString().slice(0, 10)
  let body: string

  if (type === 'invoices') {
    const { data } = await db.from('invoices').select('*').eq('user_id', userId).order('issue_date', { ascending: false })
    body = toCsv(
      t.raw('csvInvoices') as string[],
      (data ?? []).map(i => [i.invoice_number, i.invoice_type, i.status, i.issue_date, i.duzp, i.due_date, i.client_name, i.client_ico, i.client_dic, i.client_email, i.currency, num(i.subtotal), num(i.vat_amount), num(i.total), i.variable_symbol]),
    )
  } else if (type === 'clients') {
    const { data } = await db.from('clients').select('*').eq('user_id', userId).order('name')
    body = toCsv(
      t.raw('csvClients') as string[],
      (data ?? []).map(c => [c.name, c.ico, c.dic, c.email, c.phone, c.address, c.city, c.zip, c.country]),
    )
  } else if (type === 'expenses') {
    if (!isPaid(await getUserPlan(userId))) {
      return NextResponse.json({ error: t('expensesPaid'), code: 'START_REQUIRED' }, { status: 403 })
    }
    const { data } = await db.from('expenses').select('*').eq('user_id', userId).order('date', { ascending: false })
    body = toCsv(
      t.raw('csvExpenses') as string[],
      (data ?? []).map(e => [e.date, e.vendor, e.description, e.category, num(e.amount), e.currency, e.vat_claimable ? t('yes') : t('no')]),
    )
  } else {
    return NextResponse.json({ error: t('unknownExport') }, { status: 400 })
  }

  return new NextResponse(body, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="fakturo-${type}-${stamp}.csv"`,
      'Cache-Control': 'private, no-store',
    },
  })
}
