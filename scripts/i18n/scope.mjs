// Přidá jmenné prostory do APP_NAMESPACES (klientské komponenty appky): node scripts/i18n/scope.mjs ns1 ns2 …
import { readFileSync, writeFileSync } from 'node:fs'

const file = 'src/i18n/scopes.ts'
const s = readFileSync(file, 'utf8')
const m = s.match(/export const APP_NAMESPACES = \[(.*)\] as const/)
if (!m) throw new Error('APP_NAMESPACES nenalezeno')
const current = m[1].split(',').map(x => x.trim().replace(/'/g, '')).filter(Boolean)
const next = [...current, ...process.argv.slice(2).filter(n => !current.includes(n))]
writeFileSync(file, s.replace(m[0], `export const APP_NAMESPACES = [${next.map(n => `'${n}'`).join(', ')}] as const`))
console.log('✓', next.join(', '))
