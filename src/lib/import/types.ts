// Normalizovaná data z exportu jiné fakturační aplikace. Parsuje je prohlížeč (ISDOC, CSV),
// server je před uložením znovu zkontroluje — viz /api/import.

export interface ImportParty {
  name: string
  ico?: string
  dic?: string
  email?: string
  phone?: string
  address?: string
  city?: string
  zip?: string
  country?: string
}

export interface ImportSender extends ImportParty {
  bank?: string
  iban?: string
}

export interface ImportItem {
  description: string
  quantity: number
  unit?: string
  unit_price: number
  vat_rate: number
}

export interface ImportInvoice {
  invoice_number: string
  invoice_type: 'faktura' | 'zalohova' | 'opravny'
  issue_date: string
  due_date: string
  duzp?: string
  currency: string
  vat_payer: boolean
  variable_symbol?: string
  notes?: string
  sender?: ImportSender
  client: ImportParty
  items: ImportItem[]
  subtotal?: number
  vat_amount?: number
  total?: number
  // null = soubor stav úhrady neuvádí, rozhodne volba uživatele při importu
  paid: boolean | null
}

export interface ImportResult {
  imported: number
  duplicates: number
  invalid: number
  clientsCreated: number
  clientsSkippedByLimit: number
}
