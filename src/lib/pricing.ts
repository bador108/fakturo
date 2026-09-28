// Jediný zdroj pravdy o plánech: ceník na webu, llms.txt i strukturovaná data pro vyhledávače.
// Musí sedět s tím, co appka opravdu hlídá v kódu (FREE_TIER_LIMIT, FREE_CLIENT_LIMIT, isPaid / isPro).

export type Tier = 'free' | 'start' | 'pro'
export const RANK: Record<Tier, number> = { free: 0, start: 1, pro: 2 }

export const FEATURES: { text: string; free?: string; from: Tier }[] = [
  { text: 'Neomezené faktury', free: '5 faktur měsíčně', from: 'free' },
  { text: 'Neomezení klienti', free: 'Až 5 klientů', from: 'free' },
  { text: 'PDF, odeslání e-mailem a QR platba', from: 'free' },
  { text: 'Odkaz na fakturu pro klienta', from: 'free' },
  { text: 'Doplnění firmy z ARESu', from: 'free' },
  { text: 'Párování plateb z výpisu banky', from: 'free' },
  { text: 'EUR a USD s kurzem ČNB', from: 'start' },
  { text: 'Cenové nabídky', from: 'start' },
  { text: 'Výdaje a účtenky', from: 'start' },
  { text: 'Cashflow, grafy a odhad daní', from: 'start' },
  { text: 'Vlastní barva faktury', from: 'start' },
  { text: 'Pravidelné faktury', from: 'pro' },
  { text: 'Automatické upomínky klientům', from: 'pro' },
  { text: 'Export do Pohody pro účetní', from: 'pro' },
  { text: 'Logo na faktuře', from: 'pro' },
  { text: 'Šablony položek a víc profilů dodavatele', from: 'pro' },
]

export function featuresFor(tier: Tier) {
  return FEATURES.map(f => ({ text: tier === 'free' && f.free ? f.free : f.text, included: RANK[tier] >= RANK[f.from] }))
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
