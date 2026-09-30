import { clamp, progressive, result, type TaxModule } from './types'

// Slovensko 2026 (konsolidační balíček): 15 % pro SZČO s příjmy do 100 000 €, jinak 19/25/30/35 %.
// Nezdanitelná část 5 966,73 € do základu 26 083 €, pak klesá k nule při 43 983,32 €.
// Pojistné z (příjmy − výdaje) / 1,486: sociální 33,15 % (min. 914,40 €, max. 16 764 € měsíčně),
// zdravotní 16 % (min. 762 €).
export const SK: TaxModule = {
  country: 'SK',
  year: 2026,
  options: [{ key: 'expenses', values: ['real', 'flat'] }],
  notes: ['skSocialFirstYear', 'skAdvances'],
  sources: [
    { label: 'Sociálna poisťovňa – poistné 2026', url: 'https://www.socpoist.sk/en/social-insurance/contribution-payment-tables-january-1-2026' },
    { label: 'Finančná správa – daň z príjmov', url: 'https://www.financnasprava.sk/sk/obcania/dane/dan-z-prijmov' },
  ],
  estimate: ({ income, expenses, options }) => {
    const costs = options.expenses === 'flat' ? Math.min(income * 0.6, 20_000) : expenses
    const profit = Math.max(0, income - costs)
    const monthlyBase = profit / 1.486 / 12
    const social = clamp(monthlyBase, 914.4, 16_764) * 12 * 0.3315
    const health = Math.max(monthlyBase, 762) * 12 * 0.16
    // Zaplacené pojistné snižuje základ daně
    const base = Math.max(0, profit - social - health)
    const allowance = Math.min(5_966.73, Math.max(0, (43_983.32 - base) / 3))
    const taxBase = Math.max(0, base - allowance)
    const incomeTax = income <= 100_000
      ? taxBase * 0.15
      : progressive(taxBase, [[43_983.32, 0.19], [60_349.21, 0.25], [75_010.32, 0.3], [Infinity, 0.35]])
    return result(profit, [
      { key: 'incomeTax', amount: incomeTax },
      { key: 'social', amount: social },
      { key: 'health', amount: health },
    ])
  },
}

// Německo 2026: tarif § 32a EStG (Grundfreibetrag 12 348 €), solidární přirážka nad 20 350 € daně.
// Dobrovolné zákonné zdravotní pojištění 14,6 % + průměrný Zusatzbeitrag 2,9 %, pečovatelské 4,2 %
// (bezdětní) z příjmu mezi 1 318,33 € a 5 812,50 € měsíčně. Důchodové pojištění většina
// freelancerů povinně neplatí.
function einkommensteuer2026(x: number): number {
  x = Math.floor(x)
  if (x <= 12_348) return 0
  if (x <= 17_799) { const y = (x - 12_348) / 10_000; return Math.floor((914.51 * y + 1_400) * y) }
  if (x <= 69_878) { const z = (x - 17_799) / 10_000; return Math.floor((173.1 * z + 2_397) * z + 1_034.87) }
  if (x <= 277_825) return Math.floor(0.42 * x - 11_135.63)
  return Math.floor(0.45 * x - 19_470.38)
}

export const DE: TaxModule = {
  country: 'DE',
  year: 2026,
  notes: ['dePension', 'deTrade', 'deChurch'],
  sources: [
    { label: 'BMF – § 32a EStG 2026', url: 'https://lsth.bundesfinanzministerium.de/lsth/2026/A-Einkommensteuergesetz/IV-Tarif-31-34b/Paragraf-32a/inhalt.html' },
    { label: 'BMF – Das ändert sich 2026', url: 'https://www.bundesfinanzministerium.de/Content/DE/Standardartikel/Themen/Steuern/das-aendert-sich-2026.html' },
  ],
  estimate: ({ income, expenses }) => {
    const profit = Math.max(0, income - expenses)
    const base = clamp(profit / 12, 1_318.33, 5_812.5) * 12
    const health = base * (0.146 + 0.029)
    const care = base * 0.042
    // Příspěvky na zdravotní a pečovatelské pojištění jsou odečitatelné (Vorsorgeaufwendungen)
    const incomeTax = einkommensteuer2026(Math.max(0, profit - health - care))
    const solidarity = incomeTax <= 20_350 ? 0 : Math.min(0.055 * incomeTax, 0.119 * (incomeTax - 20_350))
    return result(profit, [
      { key: 'incomeTax', amount: incomeTax },
      { key: 'solidarity', amount: solidarity },
      { key: 'health', amount: health },
      { key: 'care', amount: care },
    ])
  },
}

// Rakousko 2026: pásma 0/20/30/40/48/50/55 % po valorizaci, základní Gewinnfreibetrag 15 %
// ze zisku do 33 000 €. SVS pro živnostníky: důchodové 18,5 %, zdravotní 6,8 %,
// Selbständigenvorsorge 1,53 %, úrazové 12,95 € měsíčně; základ 551,10–8 085 € měsíčně.
export const AT: TaxModule = {
  country: 'AT',
  year: 2026,
  notes: ['atSvsBase', 'atNewcomer'],
  sources: [
    { label: 'BMF – Steuertarif', url: 'https://www.bmf.gv.at/themen/steuern/arbeitnehmerveranlagung/steuertarif-steuerabsetzbetraege/steuertarif-steuerabsetzbetraege.html' },
    { label: 'USP – Gewinnfreibetrag', url: 'https://www.usp.gv.at/themen/steuern-finanzen/steuerliche-gewinnermittlung/weitere-informationen-zur-steuerlichen-gewinnermittlung/betriebseinnahmen-und-ausgaben/gewinnfreibetrag.html' },
    { label: 'SVS – Beiträge', url: 'https://www.svs.at' },
  ],
  estimate: ({ income, expenses }) => {
    const profit = Math.max(0, income - expenses)
    const base = clamp(profit / 12, 551.1, 8_085) * 12
    const pension = base * 0.185
    const health = base * 0.068
    const otherSocial = base * 0.0153 + 12.95 * 12
    const afterSocial = Math.max(0, profit - pension - health - otherSocial)
    const taxable = Math.max(0, afterSocial - 0.15 * Math.min(afterSocial, 33_000))
    const incomeTax = progressive(taxable, [
      [13_539, 0], [21_992, 0.2], [36_458, 0.3], [70_365, 0.4], [104_859, 0.48], [1_000_000, 0.5], [Infinity, 0.55],
    ])
    return result(profit, [
      { key: 'incomeTax', amount: incomeTax },
      { key: 'pension', amount: pension },
      { key: 'health', amount: health },
      { key: 'otherSocial', amount: otherSocial },
    ])
  },
}

// Polsko 2026, JDG: standardní ZUS 1 788,29 zł měsíčně (základ 5 652 zł, vč. dobrovolného nemocenského).
// Zdravotní: stupnice 9 %, lineární 4,9 % (minimum 432,54 zł měsíčně), paušál (ryczałt) pevně
// podle pásma tržeb. Ryczałt 12 % = sazba pro IT služby.
const ZUS_SOCIAL = 1_788.29 * 12
const HEALTH_MIN = 432.54 * 12

export const PL: TaxModule = {
  country: 'PL',
  year: 2026,
  options: [{ key: 'form', values: ['scale', 'linear', 'lumpSum'] }],
  ignoresExpenses: o => o.form === 'lumpSum',
  notes: ['plPreferential', 'plLinearHealth'],
  sources: [
    { label: 'ZUS – Składki przedsiębiorców 2026', url: 'https://www.zus.pl/firmy/rozliczenia-z-zus/skladki-na-ubezpieczenia' },
    { label: 'ZUS – składka zdrowotna 2026', url: 'https://www.zus.pl/en/-/informacja-w-sprawie-podstawy-wymiaru-sk%C5%82adki-oraz-kwoty-sk%C5%82adki-na-ubezpieczenie-zdrowotne-w-2026-r.' },
  ],
  estimate: ({ income, expenses, options }) => {
    if (options.form === 'lumpSum') {
      const health = (income <= 60_000 ? 498.35 : income <= 300_000 ? 830.58 : 1_495.04) * 12
      const incomeTax = 0.12 * Math.max(0, income - ZUS_SOCIAL - health / 2)
      return result(income, [
        { key: 'incomeTax', amount: incomeTax },
        { key: 'social', amount: ZUS_SOCIAL },
        { key: 'health', amount: health },
      ])
    }
    const profit = Math.max(0, income - expenses)
    const taxable = Math.max(0, profit - ZUS_SOCIAL)
    const linear = options.form === 'linear'
    const health = Math.max(HEALTH_MIN, taxable * (linear ? 0.049 : 0.09))
    const incomeTax = linear
      ? taxable * 0.19
      : Math.max(0, progressive(taxable, [[120_000, 0.12], [Infinity, 0.32]]) - 3_600)
    return result(profit, [
      { key: 'incomeTax', amount: incomeTax },
      { key: 'social', amount: ZUS_SOCIAL },
      { key: 'health', amount: health },
    ])
  },
}
