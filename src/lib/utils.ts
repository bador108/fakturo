import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { Invoice, InvoiceItemDraft, VatRate } from '@/types';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Escapuje uživatelský text před vložením do HTML (emaily, PDF šablony) — brání HTML injection. */
export function escapeHtml(v: unknown): string {
  return String(v ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Generuje výchozí číslo faktury (např. 20260001) nebo inkrementuje poslední číslo
 */
export function generateInvoiceNumber(lastNumber?: string): string {
  const currentYear = new Date().getFullYear();
  if (!lastNumber) {
    return `${currentYear}0001`;
  }
  const match = lastNumber.match(/(\d+)$/);
  if (match) {
    const nextNum = parseInt(match[1], 10) + 1;
    return lastNumber.replace(/\d+$/, String(nextNum).padStart(match[1].length, '0'));
  }
  return `${currentYear}0001`;
}

/**
 * Formátuje číslo na měnu (výchozí CZK v českém formátu "1 000,00 Kč")
 */
// formatLocale = BCP 47 podle země uživatele (cs-CZ, en-US, de-DE…), viz lib/countries.
export function formatCurrency(amount: number, currency: string = 'CZK', formatLocale: string = 'cs-CZ'): string {
  return new Intl.NumberFormat(formatLocale, {
    style: 'currency',
    currency: currency || 'CZK',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount ?? 0);
}

/**
 * Formátuje datum do českého tvaru (např. "14. 9. 2026")
 */
export function formatDate(dateString: string, formatLocale: string = 'cs-CZ'): string {
  if (!dateString) return '';
  const date = new Date(dateString);
  return new Intl.DateTimeFormat(formatLocale).format(date);
}

/**
 * Agreguje data faktur podle měsíců pro grafy na dashboardu (CashflowChart a další)
 */
export function buildMonthData(invoices: Invoice[] = []) {
  const monthsMap = new Map<
    string,
    {
      month: string;
      name: string;
      label: string;
      total: number;
      amount: number;
      invoiced: number;
      paid: number;
      revenue: number;
      count: number;
    }
  >();

  const now = new Date();
  for (let i = 11; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const monthName = d.toLocaleDateString('cs-CZ', { month: 'short' });
    monthsMap.set(key, {
      month: monthName,
      name: monthName,
      label: monthName,
      total: 0,
      amount: 0,
      invoiced: 0,
      paid: 0,
      revenue: 0,
      count: 0,
    });
  }

  (invoices || []).forEach((inv) => {
    const dateStr = inv.issue_date || inv.created_at;
    if (!dateStr) return;
    const key = dateStr.slice(0, 7);
    if (monthsMap.has(key)) {
      const curr = monthsMap.get(key)!;
      const amt = Number(inv.total) || 0;
      curr.total += amt;
      curr.amount += amt;
      curr.invoiced += amt;
      curr.count += 1;

      if (inv.status === 'paid') {
        curr.paid += amt;
        curr.revenue += amt;
      }
    }
  });

  return Array.from(monthsMap.values());
}

// Peněžní zaokrouhlování bez chyb plovoucí čárky (0,1 + 0,2, 21,5 × 21 % apod.).
// Počítá se v celých haléřích (centech); polovina se zaokrouhluje od nuly (matematicky),
// takže storno se zápornými částkami vyjde zrcadlově ke kladné faktuře.

/** Zaokrouhlí na celé číslo, polovinu od nuly. Šum plovoucí čárky (2149,9999999997) se nejdřív odstraní. */
export function roundHalfAwayFromZero(n: number): number {
  if (!Number.isFinite(n)) return 0
  const abs = Number(Math.abs(n).toPrecision(15))
  const r = Math.floor(abs + 0.5)
  return n < 0 && r !== 0 ? -r : r
}

/** Částka → celé haléře (centy). */
export function toCents(amount: number): number {
  return roundHalfAwayFromZero((Number(amount) || 0) * 100)
}

/** Celé haléře → částka se dvěma desetinnými místy (bez šumu, 0.3 a ne 0.30000000000000004). */
export function fromCents(cents: number): number {
  return cents / 100
}

/** Zaokrouhlí částku na haléře. */
export function roundMoney(amount: number): number {
  return fromCents(toCents(amount))
}

/** DPH ze základu v haléřích podle § 37 písm. a) ZDPH: základ × sazba, zaokrouhleno na haléře. */
export function vatCentsFromBase(baseCents: number, rate: number): number {
  return roundHalfAwayFromZero((baseCents * (Number(rate) || 0)) / 100)
}

/** DPH z ceny s daní v haléřích podle § 37 písm. b) ZDPH: cena − cena / (1 + sazba), na haléře. */
export function vatCentsFromGross(grossCents: number, rate: number): number {
  const r = Number(rate) || 0
  return roundHalfAwayFromZero((grossCents * r) / (100 + r))
}

export interface VatBreakdownItem {
  rate: VatRate;
  base: number;
  vat: number;
  total: number;
}

/**
 * Spočítá součty a rozpad DPH podle sazeb.
 * Každý řádek (množství × cena) se zaokrouhlí na haléře, základy se sečtou po sazbách a DPH se
 * spočítá jednou za každou sazbu ze součtu základů a zaokrouhlí na haléře (§ 37 písm. a) ZDPH).
 * Celková DPH je součet DPH za sazby, celkem = základ + DPH, takže rekapitulace na faktuře vždy
 * sedí s uloženými součty. Všechno se počítá v celých haléřích, bez chyb plovoucí čárky.
 * Když uživatel není plátce DPH nebo je uplatněn reverse charge, DPH se nepočítá
 * (sazba se pro účely součtu bere jako 0), ale rozpad se pořád vrací dle skutečných sazeb položek.
 */
export function lineAmount(item: Pick<InvoiceItemDraft, 'quantity' | 'unit_price'>): number {
  return fromCents(toCents((Number(item.quantity) || 0) * (Number(item.unit_price) || 0)));
}

export function calcTotals(
  items: InvoiceItemDraft[],
  vatPayer: boolean,
  reverseCharge: boolean
) {
  const chargeVat = vatPayer && !reverseCharge;
  // Sazby podle země dodavatele (21/12/0 v Česku, 23/13,5/9/0 v Irsku…) — mapa se plní podle položek
  const baseCents = new Map<number, number>();

  items.forEach((item) => {
    const cents = toCents((Number(item.quantity) || 0) * (Number(item.unit_price) || 0));
    const rate = Number(item.vat_rate ?? 21);
    baseCents.set(rate, (baseCents.get(rate) ?? 0) + cents);
  });

  let subtotalCents = 0;
  let vatCents = 0;
  const vatBreakdown: VatBreakdownItem[] = [];
  Array.from(baseCents.entries())
    .sort((a, b) => a[0] - b[0])
    .forEach(([rate, base]) => {
      const vat = chargeVat ? vatCentsFromBase(base, rate) : 0;
      subtotalCents += base;
      vatCents += vat;
      // nenulový základ — opravný doklad (storno) má základy záporné a rozpis DPH potřebuje taky
      if (base !== 0) {
        vatBreakdown.push({ rate: rate as VatRate, base: fromCents(base), vat: fromCents(vat), total: fromCents(base + vat) });
      }
    });

  return {
    subtotal: fromCents(subtotalCents),
    vat_amount: fromCents(vatCents),
    total: fromCents(subtotalCents + vatCents),
    vatBreakdown,
  };
}
