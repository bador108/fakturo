import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase'
import { getUserPlan, isPaid } from '@/lib/plan'
import { getUserRegion } from '@/lib/userCountry'
import { exportUserId } from '@/lib/accountant'
import { ACCOUNTING_FORMATS, buildAccountingExport, type AccountingFormat, type ExportInvoice } from '@/lib/accountingExport'
import { apiT } from '@/lib/apiLocale'

// Vystavené faktury za rok pro účetní program: ?format=isdoc|ubl|xero|quickbooks&year=2026 (+ ?ucetni=token)
export async function GET(req: Request) {
  const t = await apiT(req)
  const userId = await exportUserId(req)
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const url = new URL(req.url)
  const format = url.searchParams.get('format') as AccountingFormat
  if (!ACCOUNTING_FORMATS.includes(format)) return NextResponse.json({ error: t('unknownExport') }, { status: 400 })
  if (!isPaid(await getUserPlan(userId))) return NextResponse.json({ error: t('accountingPaid'), code: 'START_REQUIRED' }, { status: 403 })

  const year = Number(url.searchParams.get('year')) || new Date().getFullYear()
  // Koncepty, nabídky a zálohové faktury nejsou daňové doklady. Opravné doklady a DDPP umí z formátů jen ISDOC.
  const types = format === 'isdoc' ? ['faktura', 'opravny', 'ddpp'] : ['faktura']
  const db = createServiceClient()
  const { data, error } = await db
    .from('invoices')
    .select('*, invoice_items(*)')
    .eq('user_id', userId)
    .in('invoice_type', types)
    .in('status', ['sent', 'paid', 'overdue', 'cancelled'])
    .gte('issue_date', `${year}-01-01`)
    .lte('issue_date', `${year}-12-31`)
    .order('issue_date', { ascending: true })
  if (error) return NextResponse.json({ error: t('saveFailed') }, { status: 500 })

  const invoices = (data ?? []) as ExportInvoice[]
  for (const inv of invoices) inv.invoice_items.sort((a, b) => (a.position ?? 0) - (b.position ?? 0))
  const { country } = await getUserRegion(userId)
  const { body, type, ext } = buildAccountingExport(format, invoices, country.code === 'US')
  return new NextResponse(body, {
    headers: {
      'Content-Type': type,
      'Content-Disposition': `attachment; filename="fakturo-${format}-${year}.${ext}"`,
      'Cache-Control': 'no-store',
    },
  })
}
