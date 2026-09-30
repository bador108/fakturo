import { clamp, progressive, result, type Brackets, type TaxModule } from './types'

// Francie 2026, micro-entrepreneur: sociální odvody z tržeb (BNC 25,6 %, služby BIC 21,2 %,
// zboží 12,3 %). Daň buď progresivně po paušální srážce 34 / 50 / 71 % (min. 305 €), jedna část,
// nebo versement libératoire 2,2 / 1,7 / 1 % z tržeb. Limity tržeb 77 700 € (služby) / 188 700 € (zboží).
const FR_ACTIVITY = {
  bnc: { social: 0.256, allowance: 0.34, liberatory: 0.022, ceiling: 77_700 },
  services: { social: 0.212, allowance: 0.5, liberatory: 0.017, ceiling: 77_700 },
  goods: { social: 0.123, allowance: 0.71, liberatory: 0.01, ceiling: 188_700 },
} as const

export const FR: TaxModule = {
  country: 'FR',
  year: 2026,
  options: [
    { key: 'activity', values: ['bnc', 'services', 'goods'] },
    { key: 'mode', values: ['scale', 'liberatory'] },
  ],
  ignoresExpenses: () => true,
  notes: ['frCfp', 'frLiberatory'],
  sources: [
    { label: 'impots.gouv.fr – micro-entrepreneur', url: 'https://www.impots.gouv.fr/professionnel/questions/en-tant-que-micro-entrepreneur-ai-je-toujours-interet-opter-pour-le' },
    { label: 'BOFiP – barème 2026', url: 'https://bofip.impots.gouv.fr/bofip/2491-PGP.html/identifiant=BOI-IR-LIQ-20-10-20260407' },
  ],
  estimate: ({ income, options }) => {
    const a = FR_ACTIVITY[(options.activity as keyof typeof FR_ACTIVITY) ?? 'bnc'] ?? FR_ACTIVITY.bnc
    const social = income * a.social
    const taxable = Math.max(0, income - Math.max(305, income * a.allowance))
    const incomeTax = options.mode === 'liberatory'
      ? income * a.liberatory
      : progressive(taxable, [[11_600, 0], [29_579, 0.11], [84_577, 0.3], [181_917, 0.41], [Infinity, 0.45]])
    return result(income, [
      { key: 'incomeTax', amount: incomeTax },
      { key: 'social', amount: social },
    ], income > a.ceiling ? 'frCeiling' : undefined)
  },
}

// Španělsko 2026, autónomo v estimación directa simplificada. Cuota podle pásma čistého měsíčního
// příjmu (po srážce 7 %) z minimálního základu × ~31,5 %. IRPF: obecná státní + průměrná regionální
// stupnice, osobní minimum 5 550 €, gastos de difícil justificación 5 % (max. 2 000 €).
const ES_CUOTA_BASES: [number, number][] = [
  [670, 653.59], [900, 718.95], [1_166.7, 849.67], [1_300, 950.98], [1_500, 960.78], [1_700, 960.78],
  [1_850, 1_143.79], [2_030, 1_209.15], [2_330, 1_274.51], [2_760, 1_356.21], [3_190, 1_437.91],
  [3_620, 1_519.61], [4_050, 1_601.31], [6_000, 1_732.03], [Infinity, 1_928.1],
]
const ES_IRPF: Brackets = [[12_450, 0.19], [20_200, 0.24], [35_200, 0.3], [60_000, 0.37], [300_000, 0.45], [Infinity, 0.47]]

export const ES: TaxModule = {
  country: 'ES',
  year: 2026,
  notes: ['esRegional', 'esFlatRate'],
  sources: [
    { label: 'Seguridad Social – cotización autónomos', url: 'https://www.seg-social.es/wps/portal/wss/internet/Trabajadores/CotizacionRecaudacionTrabajadores/10721/10724/1320/1322' },
    { label: 'BOE – Orden de cotización 2026', url: 'https://www.boe.es/diario_boe/txt.php?id=BOE-A-2026-7296' },
    { label: 'Agencia Tributaria – IRPF', url: 'https://sede.agenciatributaria.gob.es/Sede/irpf.html' },
  ],
  estimate: ({ income, expenses }) => {
    const profit = Math.max(0, income - expenses)
    const monthly = (profit * 0.93) / 12
    const base = ES_CUOTA_BASES.find(([upTo]) => monthly <= upTo)![1]
    const social = base * 0.315 * 12
    const net = Math.max(0, profit - social)
    const irpfBase = net - Math.min(net * 0.05, 2_000)
    const incomeTax = Math.max(0, progressive(irpfBase, ES_IRPF) - progressive(5_550, ES_IRPF))
    return result(profit, [
      { key: 'incomeTax', amount: incomeTax },
      { key: 'social', amount: social },
    ])
  },
}

// Itálie 2026, regime forfettario (tržby do 85 000 €): zdanitelný příjem = tržby × koeficient
// (78 % profese, 67 % ostatní služby, 40 % obchod), náhradní daň 15 % (5 % prvních 5 let) po odečtení
// zaplacených příspěvků. INPS: profese Gestione Separata 26,07 %, ostatní commercianti 24,48 %
// (minimum 4 611,64 € ročně).
const IT_COEFFICIENT = { professional: 0.78, services: 0.67, commerce: 0.4 } as const

export const IT: TaxModule = {
  country: 'IT',
  year: 2026,
  options: [
    { key: 'activity', values: ['professional', 'services', 'commerce'] },
    { key: 'startup', values: ['no', 'yes'] },
  ],
  ignoresExpenses: () => true,
  notes: ['itInpsReduction', 'itAdvances'],
  sources: [
    { label: 'INPS – Gestione Separata 2026', url: 'https://www.inps.it/it/it/inps-comunica/notizie/dettaglio-news-page.news.2026.02.gestione-separata-le-aliquote-contributive-per-il-2026.html' },
    { label: 'INPS – Artigiani e commercianti 2026', url: 'https://www.inps.it/it/it/inps-comunica/notizie/dettaglio-news-page.news.2026.02.gestioni-artigiani-e-commercianti-i-contributi-per-il-2026.html' },
    { label: 'Agenzia delle Entrate – regime forfetario', url: 'https://www.agenziaentrate.gov.it/portale/regime-forfetario' },
  ],
  estimate: ({ income, options }) => {
    const activity = (options.activity as keyof typeof IT_COEFFICIENT) in IT_COEFFICIENT ? options.activity as keyof typeof IT_COEFFICIENT : 'professional'
    const taxableIncome = income * IT_COEFFICIENT[activity]
    const social = activity === 'professional'
      ? Math.min(taxableIncome, 122_295) * 0.2607
      : Math.max(4_611.64, taxableIncome * 0.2448)
    const substituteTax = Math.max(0, taxableIncome - social) * (options.startup === 'yes' ? 0.05 : 0.15)
    return result(taxableIncome, [
      { key: 'substituteTax', amount: substituteTax },
      { key: 'social', amount: social },
    ], income > 85_000 ? 'itCeiling' : undefined)
  },
}

// Portugalsko 2026, trabalhador independente v regime simplificado: zdaňuje se 75 % příjmů ze služeb
// (tabulka čl. 151 CIRS) podle stupnice IRS 2026. Sociální pojištění 21,4 % ze 70 % příjmů,
// strop základu 12 IAS (6 445,56 € měsíčně).
const PT_IRS: Brackets = [
  [8_342, 0.125], [12_587, 0.157], [17_838, 0.212], [23_089, 0.241], [29_397, 0.311],
  [43_090, 0.349], [46_566, 0.431], [86_634, 0.446], [Infinity, 0.48],
]

export const PT: TaxModule = {
  country: 'PT',
  year: 2026,
  ignoresExpenses: () => true,
  notes: ['ptFirstYear', 'ptSolidarity'],
  sources: [
    { label: 'Diário da República – Lei 73-A/2025 (OE 2026)', url: 'https://diariodarepublica.pt/dr/detalhe/lei/73-a-2025-993270096-994060475-994018875' },
    { label: 'Segurança Social – trabalhadores independentes', url: 'https://www.seg-social.pt/trabalhadores-independentes' },
  ],
  estimate: ({ income }) => {
    const taxable = income * 0.75
    const social = 0.214 * Math.min(income * 0.7, 6_445.56 * 12)
    return result(taxable, [
      { key: 'incomeTax', amount: progressive(taxable, PT_IRS) },
      { key: 'social', amount: social },
    ])
  },
}

// Nizozemsko 2026, zzp'er pod věkem AOW: zelfstandigenaftrek 1 200 € (urencriterium 1 225 h),
// MKB-winstvrijstelling 12,7 %, box 1 35,75 / 37,56 / 49,50 %, slevy algemene heffingskorting
// a arbeidskorting. Zvw 4,85 % do příjmu 79 409 €.
function arbeidskorting2026(x: number): number {
  if (x <= 11_965) return 0.08324 * x
  if (x <= 25_845) return 996 + 0.31009 * (x - 11_965)
  if (x <= 45_592) return 5_300 + 0.0195 * (x - 25_845)
  if (x <= 132_920) return 5_685 - 0.0651 * (x - 45_592)
  return 0
}

export const NL: TaxModule = {
  country: 'NL',
  year: 2026,
  notes: ['nlHours', 'nlStartersaftrek'],
  sources: [
    { label: 'Belastingdienst – tarieven 2026', url: 'https://www.belastingdienst.nl/wps/wcm/connect/nl/voorlopige-aanslag/content/voorlopige-aanslag-tarieven-en-heffingskortingen' },
    { label: 'Belastingdienst – arbeidskorting 2026', url: 'https://www.belastingdienst.nl/wps/wcm/connect/bldcontentnl/belastingdienst/prive/inkomstenbelasting/heffingskortingen_boxen_tarieven/heffingskortingen/arbeidskorting/tabel-arbeidskorting-2026' },
    { label: 'Belastingdienst – bijdrage Zvw', url: 'https://www.belastingdienst.nl/wps/wcm/connect/fisin/fisin2026/inkomensafhankelijke_bijdrage_zorgverzekeringswet' },
  ],
  estimate: ({ income, expenses }) => {
    const profit = Math.max(0, income - expenses)
    const taxable = Math.max(0, profit - 1_200) * (1 - 0.127)
    const box1 = progressive(taxable, [[38_883, 0.3575], [78_426, 0.3756], [Infinity, 0.495]])
    const general = clamp(3_115 - 0.06398 * Math.max(0, taxable - 29_736), 0, 3_115)
    const incomeTax = Math.max(0, box1 - general - arbeidskorting2026(taxable))
    const health = 0.0485 * Math.min(taxable, 79_409)
    return result(profit, [
      { key: 'incomeTax', amount: incomeTax },
      { key: 'health', amount: health },
    ])
  },
}
