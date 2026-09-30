import { clamp, progressive, result, type Brackets, type TaxModule } from './types'

// USA 2026, federální daň pro svobodného poplatníka (single). Standardní odpočet 16 100 $,
// self-employment tax 15,3 % z 92,35 % zisku (Social Security do 184 500 $), QBI odpočet 20 %.
const US_BRACKETS: Brackets = [
  [12_400, 0.10], [50_400, 0.12], [105_700, 0.22], [201_775, 0.24],
  [256_225, 0.32], [640_600, 0.35], [Infinity, 0.37],
]

export const US: TaxModule = {
  country: 'US',
  year: 2026,
  notes: ['usState', 'usQbi', 'usEstimated'],
  sources: [
    { label: 'IRS – Self-employment tax', url: 'https://www.irs.gov/businesses/small-businesses-self-employed/self-employment-tax-social-security-and-medicare-taxes' },
    { label: 'IRS – Federal income tax rates', url: 'https://www.irs.gov/filing/federal-income-tax-rates-and-brackets' },
  ],
  estimate: ({ income, expenses }) => {
    const profit = Math.max(0, income - expenses)
    const net = profit * 0.9235
    const base = net < 400 ? 0 : 0.124 * Math.min(net, 184_500) + 0.029 * net
    const selfEmployment = base + (net < 400 ? 0 : 0.009 * Math.max(0, net - 200_000))
    // Polovina SE tax (bez dodatečné Medicare) se odečítá od příjmu
    const agi = profit - base / 2
    const beforeQbi = Math.max(0, agi - 16_100)
    // QBI jen pod hranicí, kde začínají omezení pro služby (SSTB) — nad ní raději bez odpočtu
    const qbi = beforeQbi <= 197_300 ? 0.2 * Math.min(Math.max(0, agi), beforeQbi) : 0
    const incomeTax = progressive(beforeQbi - qbi, US_BRACKETS)
    return result(profit, [
      { key: 'incomeTax', amount: incomeTax },
      { key: 'selfEmployment', amount: selfEmployment },
    ])
  },
}

// Velká Británie 2026/27 (Anglie, Wales, Severní Irsko). Osobní nezdanitelná částka 12 570 £
// se nad 100 000 £ snižuje o 1 £ za každé 2 £. Class 4 NIC 6 % / 2 %, Class 2 už povinná není.
export const GB: TaxModule = {
  country: 'GB',
  year: 2026,
  notes: ['gbScotland', 'gbPayments'],
  sources: [
    { label: 'GOV.UK – Income Tax rates', url: 'https://www.gov.uk/income-tax-rates' },
    { label: 'GOV.UK – Self-employed National Insurance', url: 'https://www.gov.uk/self-employed-national-insurance-rates' },
  ],
  estimate: ({ income, expenses }) => {
    const profit = Math.max(0, income - expenses)
    const allowance = Math.max(0, 12_570 - Math.max(0, profit - 100_000) / 2)
    const taxable = Math.max(0, profit - allowance)
    const incomeTax = progressive(taxable, [[37_700, 0.2], [125_140, 0.4], [Infinity, 0.45]])
    const nic = 0.06 * (clamp(profit, 12_570, 50_270) - 12_570) + 0.02 * Math.max(0, profit - 50_270)
    return result(profit, [
      { key: 'incomeTax', amount: incomeTax },
      { key: 'nationalInsurance', amount: nic },
    ])
  },
}

// Irsko 2026, svobodný poplatník: 20 % do 44 000 €, 40 % nad, kredity 2 000 € + 2 000 € (earned income).
// USC od 13 000 € příjmu, +3 % nad 100 000 € u OSVČ. PRSI Class S 4,2 % / 4,35 % od října, min. 650 €.
export const IE: TaxModule = {
  country: 'IE',
  year: 2026,
  notes: ['iePreliminary'],
  sources: [
    { label: 'Revenue – Budget 2026 summary', url: 'https://www.revenue.ie/en/corporate/press-office/budget-information/current-year/budget-summary.pdf' },
    { label: 'gov.ie – PRSI Class S rates', url: 'https://www.gov.ie/en/department-of-social-protection/publications/prsi-class-s-rates/' },
  ],
  estimate: ({ income, expenses }) => {
    const profit = Math.max(0, income - expenses)
    const incomeTax = Math.max(0, progressive(profit, [[44_000, 0.2], [Infinity, 0.4]]) - 4_000)
    const usc = profit <= 13_000 ? 0
      : progressive(profit, [[12_012, 0.005], [28_700, 0.02], [70_044, 0.03], [Infinity, 0.08]]) + 0.03 * Math.max(0, profit - 100_000)
    const prsi = profit < 5_000 ? 0 : Math.max(650, profit * 0.042375)
    return result(profit, [
      { key: 'incomeTax', amount: incomeTax },
      { key: 'usc', amount: usc },
      { key: 'prsi', amount: prsi },
    ])
  },
}
