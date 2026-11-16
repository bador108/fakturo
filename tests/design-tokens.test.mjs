import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

// Jedna sada vzhledu veřejného webu: tokens.ts, CSS proměnné a Tailwind se nesmí rozejít
// a texty z mobilního auditu musí mít kontrast aspoň 4,5:1.
const tokens = fs.readFileSync('src/lib/design/tokens.ts', 'utf8')
const css = fs.readFileSync('src/app/globals.css', 'utf8')
const tailwind = fs.readFileSync('tailwind.config.ts', 'utf8')
const generator = fs.readFileSync('src/components/generator/InvoiceGenerator.tsx', 'utf8')
const pricing = fs.readFileSync('src/components/PricingSection.tsx', 'utf8')
const home = fs.readFileSync('src/app/[locale]/page.tsx', 'utf8')
const kebab = k => k.replace(/([a-z])([A-Z0-9])/g, '$1-$2').toLowerCase()
const FK = Object.fromEntries([...tokens.slice(tokens.indexOf('export const FK = {'), tokens.indexOf('} as const')).matchAll(/(\w+): '(#[0-9a-f]{6})'/g)].map(m => [kebab(m[1]), m[2]]))
const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16))
const lum = hex => { const [r, g, b] = rgb(hex).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 }); return 0.2126 * r + 0.7152 * g + 0.0722 * b }
const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05) }

test('Tokens, CSS variables and Tailwind colors are one set', () => {
  assert(Object.keys(FK).length >= 12)
  assert.equal(FK.canvas, '#fffcf6')
  for (const [name, hex] of Object.entries(FK)) {
    const m = css.match(new RegExp(`--fk-${name}: (\\d+ \\d+ \\d+);`))
    assert(m, `--fk-${name} missing in globals.css`)
    assert.equal(m[1], rgb(hex).join(' '), `--fk-${name} differs from tokens.ts`)
    assert(tailwind.includes(`'${name}': 'rgb(var(--fk-${name}) / <alpha-value>)'`), `Tailwind color fk-${name} missing`)
  }
  for (const v of ['--fk-radius-card', '--fk-radius-control', '--fk-shadow-card', '--fk-shadow-raised']) assert(css.includes(v), v)
})

test('Text colors reach 4.5:1 on every public background', () => {
  for (const fg of ['ink', 'ink-2', 'body', 'muted', 'accent', 'accent-strong']) {
    for (const bg of ['canvas', 'surface', 'sunken', 'accent-tint']) {
      const ratio = contrast(FK[fg], FK[bg])
      assert(ratio >= 4.5, `${fg} on ${bg} is ${ratio.toFixed(2)}:1`)
    }
  }
  assert(contrast('#ffffff', FK.accent) >= 4.5, 'white button text on the accent')
})

test('Audit texts use the accessible tokens', () => {
  assert.match(generator, /<p className="text-sm text-fk-muted mt-0\.5">\{t\('subtitle'\)\}<\/p>/)
  assert.match(generator, /<div className="flex gap-8 text-fk-muted">\s*<span>\{tf\('vatBase'/)
  assert.doesNotMatch(generator, /\b(text|bg|border|placeholder:text)-slate-/, 'generator uses fk tokens, not slate')
  assert.match(pricing, /<span className="text-fk-muted mb-0\.5 text-sm">\{t\('perMonth'\)\}<\/span>/)
  assert.match(pricing, /<p className="text-sm text-fk-muted mt-1\.5">\{t\('foreverFree'\)\}<\/p>/)
  assert.match(pricing, /btnClass: 'bg-fk-accent text-white hover:bg-fk-accent-strong/, '"Vybrat Start" white on the accent green')
  assert.doesNotMatch(pricing, /text-slate-400|bg-green-600 text-white/)
  assert.match(home, /background: FK\.canvas/)
  assert.match(home, /muted: FK\.muted/)
})
