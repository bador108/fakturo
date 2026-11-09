import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'
import ts from 'typescript'

// Klikací ukázka appky na homepage: autoplay se po výběru zastaví, záložky mají správné ARIA
// a na mobilu se místo zmenšeného desktopu ukáže čitelný náhled.
const load = file => {
  const module = { exports: {} }
  const code = ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText
  vm.runInNewContext(code, { module, exports: module.exports, require: name => { throw new Error(`Unexpected dependency: ${name}`) } })
  return module.exports
}
const { demoPlaying, demoTime, tabFromKey } = load('src/components/app-demo/demo-state.ts')
const demo = fs.readFileSync('src/components/app-demo/AppDemo.tsx', 'utf8')
const mobile = fs.readFileSync('src/components/app-demo/MobilePreview.tsx', 'utf8')
const STILL = [2, 6.2, 11.2, 21.1, 24.5, 29.6, 35]
const base = { inView: true, pageVisible: true, reduced: false, compact: false, pinned: null }

test('Autoplay runs only until the visitor picks a page, then stays on that page', () => {
  assert.equal(demoPlaying(base), true)
  assert.equal(demoPlaying({ ...base, pinned: 2 }), false, 'a click or tap stops autoplay')
  assert.equal(demoPlaying({ ...base, pinned: 0 }), false, 'picking the first page stops it too')
  assert.equal(demoPlaying({ ...base, reduced: true }), false, 'prefers-reduced-motion never autoplays')
  assert.equal(demoPlaying({ ...base, compact: true }), false, 'mobile preview does not autoplay')
  assert.equal(demoPlaying({ ...base, inView: false }), false)
  assert.equal(demoPlaying({ ...base, pageVisible: false }), false)
  assert.equal(demoTime({ ...base, clock: 13.3 }, STILL), 13.3)
  for (let i = 0; i < STILL.length; i++) assert.equal(demoTime({ ...base, pinned: i, clock: 13.3 }, STILL), STILL[i], 'the clock can no longer override the choice')
  assert.equal(demoTime({ ...base, reduced: true, clock: 13.3 }, STILL), STILL[0])
  assert.equal(demoTime({ ...base, compact: true, clock: 13.3 }, STILL), STILL[0])
})

test('Arrow keys, Home and End move between tabs', () => {
  assert.equal(tabFromKey('ArrowRight', 0, 7), 1)
  assert.equal(tabFromKey('ArrowDown', 6, 7), 0)
  assert.equal(tabFromKey('ArrowLeft', 0, 7), 6)
  assert.equal(tabFromKey('Home', 4, 7), 0)
  assert.equal(tabFromKey('End', 1, 7), 6)
  assert.equal(tabFromKey('Enter', 1, 7), null)
})

test('Demo tabs expose role=tab with aria-selected and a matching tabpanel', () => {
  assert.equal((demo.match(/role="tablist"/g) ?? []).length, 2, 'mobile and desktop tab lists')
  assert.match(demo, /role: 'tab' as const/)
  assert.match(demo, /'aria-selected': i === page/)
  assert.match(demo, /'aria-controls': `\$\{uid\}-\$\{variant\}-panel`/)
  assert.equal((demo.match(/role="tabpanel"/g) ?? []).length, 2)
  assert.match(demo, /aria-labelledby=\{`\$\{uid\}-m-tab-\$\{page\}`\}/)
  assert.match(demo, /aria-labelledby=\{`\$\{uid\}-d-tab-\$\{page\}`\}/)
  assert.match(demo, /tabIndex: i === page \? 0 : -1/)
  // a pick pins the page; nothing restarts the loop clock afterwards
  assert.match(demo, /const choose = \(i: number\) => \{ reveal\.current = true; setPinned\(i\) \}/)
  assert.match(demo, /const page = pinned \?\? pageAt\(t\)/)
  assert.match(demo, /useLoopClock\(playing, LOOP\)/)
  assert.doesNotMatch(demo, /seek\(/)
  assert.match(demo, /prefers-reduced-motion: reduce/)
})

test('Mobile shows a readable preview right below the tabs, never under the sticky header', () => {
  assert.match(demo, /<div className="md:hidden">/)
  assert.match(demo, /hidden gap-6 md:grid/)
  assert.match(demo, /<MobilePreview id=\{PAGES\[page\]\.id\}/)
  assert.match(demo, /document\.querySelector\('header'\)\?\.getBoundingClientRect\(\)\.bottom/)
  assert.match(demo, /scrollMarginTop: 96/)
  assert.match(demo, /behavior: reduced \? 'auto' : 'smooth'/)
  const sizes = [...mobile.matchAll(/text-\[(\d+)px\]/g)].map(m => Number(m[1]))
  assert(sizes.length > 20)
  assert(Math.min(...sizes) >= 12, `smallest mobile preview text is ${Math.min(...sizes)}px`)
  assert.doesNotMatch(mobile, /text-(xs|\[1[01]px\]|\[[0-9]px\])/, 'no text under 12 px in the mobile preview')
  assert.doesNotMatch(mobile, /scale\(/, 'mobile preview is laid out for the phone, not a scaled desktop')
})
