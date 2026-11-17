// Jediný zdroj pravdy o plánech: ceník na webu, llms.txt i strukturovaná data pro vyhledávače.
// Musí sedět s tím, co appka opravdu hlídá v kódu (FREE_CLIENT_LIMIT, isPaid / isPro).

export type Tier = 'free' | 'start' | 'pro'
export const RANK: Record<Tier, number> = { free: 0, start: 1, pro: 2 }

// key = klíč překladu v plans.features (u Free varianty s omezením plans.features.<key>Free).
// czOnly = funkce, která dává smysl jen pro české podnikatele (ARES) — v jiných jazycích se nenabízí.
// text/free zůstávají česky pro llms.txt a strukturovaná data české verze.
export const FEATURES: { key: string; text: string; free?: string; from: Tier; czOnly?: boolean }[] = [
  { key: 'invoices', text: 'Neomezené faktury', from: 'free' },
  { key: 'clients', text: 'Neomezení klienti', free: 'Až 5 klientů', from: 'free' },
  { key: 'pdfEmailQr', text: 'PDF, odeslání e-mailem a QR platba', from: 'free' },
  { key: 'clientLink', text: 'Odkaz na fakturu pro klienta', from: 'free' },
  { key: 'ares', text: 'Doplnění firmy z ARESu', from: 'free', czOnly: true },
  { key: 'bankMatching', text: 'Párování plateb z nahraného výpisu banky podle částky a měny, po potvrzení', from: 'free' },
  { key: 'currencies', text: 'EUR a USD s kurzem ČNB', from: 'start' },
  { key: 'quotes', text: 'Cenové nabídky', from: 'start' },
  { key: 'expenses', text: 'Výdaje a účtenky', from: 'start' },
  { key: 'cashflow', text: 'Cashflow, grafy a odhad daní', from: 'start' },
  { key: 'invoiceColor', text: 'Vlastní barva faktury', from: 'start' },
  { key: 'recurring', text: 'Pravidelné faktury', from: 'pro' },
  { key: 'reminders', text: 'Automatické upomínky klientům', from: 'pro' },
  { key: 'accounting', text: 'Exporty do účetních programů a odkaz pro účetní', from: 'start' },
  { key: 'logo', text: 'Logo na faktuře', from: 'start' },
  { key: 'templates', text: 'Šablony položek a víc profilů dodavatele', from: 'pro' },
]

export function featuresFor(tier: Tier) {
  return FEATURES.map(f => ({ text: tier === 'free' && f.free ? f.free : f.text, included: RANK[tier] >= RANK[f.from] }))
}

// Seznam funkcí plánu pro ceník v daném jazyce: klíč překladu + jestli je v plánu.
export function featureKeysFor(tier: Tier, locale: string) {
  return FEATURES.filter(f => !f.czOnly || locale === 'cs').map(f => ({
    key: tier === 'free' && f.free ? `${f.key}Free` : f.key,
    included: RANK[tier] >= RANK[f.from],
  }))
}

// Ceny v Kč za měsíc; „annual“ = měsíční cena při roční platbě.
export const PRICES: Record<Tier, { name: string; monthly: number; annual: number }> = {
  free: { name: 'Zdarma', monthly: 0, annual: 0 },
  start: { name: 'Start', monthly: 99, annual: 79 },
  pro: { name: 'Pro', monthly: 249, annual: 199 },
}

// Co plán přidává oproti nižšímu — pro stručné popisy mimo ceník.
export const addedIn = (tier: Tier) =>
  FEATURES.filter(f => f.from === tier).map(f => (tier === 'free' && f.free ? f.free : f.text))
