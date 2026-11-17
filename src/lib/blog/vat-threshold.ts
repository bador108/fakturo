// Limity povinné registrace k DPH podle článku kdy-se-stat-platcem-dph
// (zákon o DPH, pravidla platná od roku 2025). Nástroj nepočítá zákonný obrat,
// jen porovná zadanou částku s limity uvedenými v článku.

export const VAT_TURNOVER_LIMIT = 2_000_000
export const VAT_IMMEDIATE_LIMIT = 2_536_500

export type VatThresholdResult =
  | { status: 'below'; limit: number }
  | { status: 'next-year'; limit: number; immediate: number }
  | { status: 'immediate'; immediate: number }

export function vatThresholdStatus(turnover: number): VatThresholdResult | null {
  if (!Number.isFinite(turnover) || turnover < 0) return null
  if (turnover > VAT_IMMEDIATE_LIMIT) return { status: 'immediate', immediate: VAT_IMMEDIATE_LIMIT }
  if (turnover > VAT_TURNOVER_LIMIT) {
    return { status: 'next-year', limit: VAT_TURNOVER_LIMIT, immediate: VAT_IMMEDIATE_LIMIT }
  }
  return { status: 'below', limit: VAT_TURNOVER_LIMIT }
}
