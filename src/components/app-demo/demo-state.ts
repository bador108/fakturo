// Stav klikací ukázky appky jako čisté funkce (testuje tests/app-demo.test.mjs).
// Autoplay běží jen na širokém displeji, v zorném poli a bez omezeného pohybu. Jakmile návštěvník
// sám vybere stránku (`pinned`), ukázka se zastaví na hotovém stavu té stránky a dál nepřepíná.

export interface DemoPlayInput {
  inView: boolean
  pageVisible: boolean
  reduced: boolean
  /** Úzký displej (mobil): místo zmenšeného desktopu čitelný náhled, bez autoplay. */
  compact: boolean
  pinned: number | null
}

export function demoPlaying({ inView, pageVisible, reduced, compact, pinned }: DemoPlayInput): boolean {
  return inView && pageVisible && !reduced && !compact && pinned === null
}

/** Čas, podle kterého se ukázka vykreslí: běžící hodiny, nebo klidový stav vybrané stránky. */
export function demoTime(input: DemoPlayInput & { clock: number }, still: readonly number[]): number {
  if (input.pinned !== null) return still[input.pinned] ?? still[0]
  if (input.reduced || input.compact) return still[0]
  return input.clock
}

/** Šipky / Home / End mezi záložkami (WAI-ARIA tabs); jinak null. */
export function tabFromKey(key: string, current: number, count: number): number | null {
  if (key === 'ArrowRight' || key === 'ArrowDown') return (current + 1) % count
  if (key === 'ArrowLeft' || key === 'ArrowUp') return (current - 1 + count) % count
  if (key === 'Home') return 0
  if (key === 'End') return count - 1
  return null
}
