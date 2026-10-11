// Formáty exportu pro účetní programy — sdílené mezi serverem a prohlížečem (bez závislostí).
export type ExportFormat = 'pohoda' | 'isdoc' | 'ubl' | 'xero' | 'quickbooks'

// V Česku Pohoda a ISDOC, jinde Xero a QuickBooks. UBL je evropský standard, nabízí se všude.
export function exportFormatsFor(countryCode: string): ExportFormat[] {
  return countryCode === 'CZ' ? ['pohoda', 'isdoc', 'ubl'] : ['ubl', 'xero', 'quickbooks']
}
