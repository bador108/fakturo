// Podklady pro odhad daní z faktur a výdajů za letošní rok (jen v domácí měně uživatele).
export interface TaxData {
  incomePaid: number
  incomePending: number
  paidCount: number
  expenses: number
  expenseCount: number
  skippedForeign: number
  vatPayer: boolean
}
