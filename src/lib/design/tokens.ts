// Jedna sada vzhledu pro veřejný web (homepage, ceník, generátor, ukázka appky).
// Stejné hodnoty jsou jako CSS proměnné v globals.css (--fk-*) a jako Tailwind barvy `fk-*`
// (tailwind.config.ts); test tests/design-tokens.test.mjs hlídá, že se nerozejdou.
// Teplá neutrální škála místo slate: vychází z krémové plochy appky (#fffcf6).
// Text `muted` má na bílé i na krémové kontrast nad 4,5:1; `subtle` je jen na ikony a placeholdery.
export const FK = {
  canvas: '#fffcf6',
  surface: '#ffffff',
  sunken: '#f6f3ec',
  line: '#ece7dc',
  lineStrong: '#ddd7ca',
  ink: '#0c0c0e',
  ink2: '#1f1f23',
  body: '#44403b',
  muted: '#6b665d',
  subtle: '#a8a29e',
  accent: '#15803d',
  accentStrong: '#166534',
  accentSoft: '#dcfce7',
  accentTint: '#f0fdf4',
} as const

export const FK_RADIUS = { card: '16px', control: '10px', doc: '6px' } as const

// Veřejné marketingové stránky (homepage, landing stránky): typografie a rozměry na jednom místě.
// Rozhraní dělí jemné linky (FK.line), ne stíny — stíny zůstávají jen u plovoucích prvků appky.
export const FK_TYPE = {
  font: "var(--font-dm-sans), -apple-system, system-ui, sans-serif",
  mono: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
  // Nadpisy jako u Stripe/Linear: velký nadpis těsněji (-0,03 em, řádkování 1,03), menší nadpisy volněji.
  // Tracking roste s velikostí písma; text pod nadpisem má 1,55–1,6 a nejvýš ~34 znaků na em šířky.
  display: { fontWeight: 600, letterSpacing: '-0.03em', lineHeight: 1.03 },
  h2: { fontWeight: 600, letterSpacing: '-0.022em', lineHeight: 1.08 },
} as const

export const FK_LAYOUT = { maxWidth: 1180, gutter: 'clamp(20px, 5vw, 32px)', measure: '34em' } as const

export const FK_SHADOW = {
  card: '0 1px 2px rgba(41,37,36,0.04), 0 8px 24px rgba(41,37,36,0.05)',
  raised: '0 2px 8px rgba(41,37,36,0.05), 0 24px 64px rgba(41,37,36,0.12)',
} as const
