import type { Expense, Invoice } from '@/types'

// Finanční čísla na přehledu (dashboard). Čisté funkce, ať jdou otestovat bez databáze.

type ToHome = (amount: number, currency: string) => number
type VatInvoice = Pick<Invoice, 'invoice_type' | 'status' | 'vat_payer' | 'reverse_charge' | 'vat_amount' | 'currency' | 'issue_date'>
  & { duzp?: string | null; exchange_rate?: number | null }

// Daňové doklady, ze kterých vzniká povinnost přiznat DPH: faktura, opravný doklad a daňový doklad
// k přijaté platbě (DDPP). Zálohová faktura ani nabídka daňový doklad nejsou.
const VAT_DOCUMENTS = new Set(['faktura', 'opravny', 'ddpp'])

/** Měsíc DUZP dokladu (YYYY-MM); starší doklady bez DUZP spadnou na datum vystavení. */
export function taxPointMonth(inv: Pick<VatInvoice, 'issue_date'> & { duzp?: string | null }): string {
  return (inv.duzp || inv.issue_date || '').slice(0, 7)
}

/**
 * DPH na výstupu k odvodu za zdaňovací období (kalendářní měsíc) podle DUZP — ne podle toho, jestli
 * zákazník zaplatil. Bez návrhů a stornovaných dokladů, bez přenesené daňové povinnosti (daň odvádí
 * zákazník). Doklad v cizí měně se přepočte kurzem ČNB k DUZP uloženým na faktuře, jinak aktuálním.
 * Odpočet DPH z výdajů se neodečítá (výdaje částku DPH neevidují).
 */
export function vatDueForMonth(invoices: VatInvoice[], month: string, toHome: ToHome): number {
  const cents = invoices
    .filter(i => VAT_DOCUMENTS.has(i.invoice_type) && (i.status === 'sent' || i.status === 'paid'))
    .filter(i => i.vat_payer && !i.reverse_charge && taxPointMonth(i) === month)
    .reduce((sum, i) => {
      const vat = Number(i.vat_amount) || 0
      const rate = Number(i.exchange_rate)
      const home = i.currency !== 'CZK' && rate > 0 ? toHome(vat * rate, 'CZK') : toHome(vat, i.currency || 'CZK')
      return sum + Math.round(home * 100)
    }, 0)
  return cents / 100
}

/** Příjmy bez DPH (základ zaplacených faktur) — DPH není příjem podnikatele, jen ji vybírá pro stát. */
export function paidRevenueExVat(invoices: Pick<Invoice, 'status' | 'subtotal' | 'currency'>[], toHome: ToHome): number {
  return invoices.filter(i => i.status === 'paid').reduce((s, i) => s + toHome(Number(i.subtotal) || 0, i.currency || 'CZK'), 0)
}

/** Čistý zisk bez DPH: základ zaplacených faktur minus evidované výdaje. */
export function netProfitExVat(invoices: Pick<Invoice, 'status' | 'subtotal' | 'currency'>[], expenses: Pick<Expense, 'amount' | 'currency'>[], toHome: ToHome): number {
  const expensesTotal = expenses.reduce((s, e) => s + toHome(Number(e.amount) || 0, e.currency || 'CZK'), 0)
  return paidRevenueExVat(invoices, toHome) - expensesTotal
}
