// Veřejné stránky, které existují jen česky (bez jazykové předpony).
// Blog se řeší zvlášť, protože má vnořené slugy /blog/...

export const PRECHOD_PATHS = [
  '/alternativa-k-fakturoidu',
  '/prechod-z-idokladu',
  '/prechod-z-money-s3',
  '/export-faktur-do-pohody',
  '/qr-platba-na-fakture',
] as const

export const TOOL_PATHS = [
  '/generator-qr-platby',
  '/vyhledavani-ico',
  '/sablony-faktur',
] as const

export const CS_ONLY_PATHS = [
  '/kalkulacka-dph',
  '/jak-pisu-navody',
  ...PRECHOD_PATHS,
  ...TOOL_PATHS,
] as const

export type CsOnlyPath = (typeof CS_ONLY_PATHS)[number]

export const PRECHOD_LASTMOD = '2026-11-27'
export const TOOL_LASTMOD = '2026-11-27'

export function isCsOnlyPath(pathname: string): boolean {
  const bare = pathname.length > 1 && pathname.endsWith('/') ? pathname.slice(0, -1) : pathname
  return bare === '/blog' || bare.startsWith('/blog/') || (CS_ONLY_PATHS as readonly string[]).includes(bare)
}
