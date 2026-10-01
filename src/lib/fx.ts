// Kurzy ČNB (Kč za 1 jednotku měny) a přepočet mezi měnami přes korunu.
// Volá se přímo ze serveru — dřív se přehled ptal vlastního /api/cnb-rates bez přihlášení,
// API ho odmítlo a částky se pak „převáděly“ 1:1 (50 000 Kč → £50 000).

const CNB_URL = 'https://www.cnb.cz/cs/financni-trhy/devizovy-trh/kurzy-devizoveho-trhu/kurzy-devizoveho-trhu/denni_kurz.txt'

// Záloha, když ČNB neodpoví — orientační kurzy, ať se aspoň řádově přepočítá.
const FALLBACK: Record<string, number> = { CZK: 1, EUR: 24.5, USD: 21.5, GBP: 28.5, PLN: 5.8 }

export type Rates = Record<string, number>

export async function getCnbRates(): Promise<Rates> {
  try {
    const res = await fetch(CNB_URL, { next: { revalidate: 14400 } })
    if (!res.ok) throw new Error(String(res.status))
    const rates: Rates = { CZK: 1 }
    for (const line of (await res.text()).split('\n').slice(2)) {
      const parts = line.split('|')
      if (parts.length < 5) continue
      const amount = parseFloat(parts[2])
      const rate = parseFloat(parts[4].replace(',', '.'))
      if (parts[3] && rate && amount) rates[parts[3]] = rate / amount
    }
    return { ...FALLBACK, ...rates }
  } catch {
    return FALLBACK
  }
}

// Částka z jedné měny do druhé přes Kč: EUR → CZK → GBP.
export function convert(amount: number, from: string, to: string, rates: Rates): number {
  if (from === to) return amount
  const czkPerFrom = rates[from] ?? FALLBACK[from] ?? 1
  const czkPerTo = rates[to] ?? FALLBACK[to] ?? 1
  return (amount * czkPerFrom) / czkPerTo
}
