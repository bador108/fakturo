// Sloučí fragment JSON do src/i18n/messages/<locale>.json (hluboce, zachová pořadí klíčů).
// Použití: node scripts/i18n/add.mjs <locale> <fragment.json>   (fragment může mít víc jmenných prostorů)
import { readFileSync, writeFileSync, existsSync } from 'node:fs'

const [locale, fragPath] = process.argv.slice(2)
const file = `src/i18n/messages/${locale}.json`
const base = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {}
const frag = JSON.parse(readFileSync(fragPath, 'utf8'))

function merge(a, b) {
  for (const [k, v] of Object.entries(b)) {
    if (v && typeof v === 'object' && !Array.isArray(v)) a[k] = merge(a[k] && typeof a[k] === 'object' ? a[k] : {}, v)
    else a[k] = v
  }
  return a
}
writeFileSync(file, JSON.stringify(merge(base, frag), null, 2) + '\n')
console.log(`✓ ${file}`)
