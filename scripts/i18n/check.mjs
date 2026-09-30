// Porovná klíče všech jazyků s češtinou (zdroj pravdy): co chybí, co přebývá, rozdílné {proměnné}.
import { readFileSync, readdirSync } from 'node:fs'

const dir = 'src/i18n/messages'
const flat = (o, p = '') => Object.entries(o).flatMap(([k, v]) => (v && typeof v === 'object' && !Array.isArray(v) ? flat(v, `${p}${k}.`) : [[`${p}${k}`, Array.isArray(v) ? '' : v]]))
const vars = s => [...String(s).matchAll(/\{(\w+)/g)].map(m => m[1]).sort().join(',')
const cs = new Map(flat(JSON.parse(readFileSync(`${dir}/cs.json`, 'utf8'))))
let bad = 0
for (const f of readdirSync(dir).filter(f => f.endsWith('.json') && f !== 'cs.json')) {
  const m = new Map(flat(JSON.parse(readFileSync(`${dir}/${f}`, 'utf8'))))
  const missing = [...cs.keys()].filter(k => !m.has(k))
  const extra = [...m.keys()].filter(k => !cs.has(k))
  const varDiff = [...cs.keys()].filter(k => m.has(k) && vars(cs.get(k)) !== vars(m.get(k)))
  bad += missing.length + varDiff.length
  console.log(`${f.padEnd(8)} ${m.size}/${cs.size}  missing ${missing.length}  extra ${extra.length}  vars ${varDiff.length}`)
  for (const k of [...missing.slice(0, 8), ...varDiff.slice(0, 8)]) console.log('   ', k)
}
process.exit(bad && process.argv.includes('--strict') ? 1 : 0)
