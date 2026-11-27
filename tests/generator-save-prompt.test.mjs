import test, { after, before } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import vm from 'node:vm'
import { createRequire } from 'node:module'
import ts from 'typescript'
import puppeteer from 'puppeteer-core'

// "Save the invoice to your account" prompt after a generator PDF download.
const require = createRequire(import.meta.url)
const compile = file => ts.transpileModule(fs.readFileSync(file, 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText
const load = (file, globals = {}) => {
  const module = { exports: {} }
  vm.runInNewContext(compile(file), { ...globals, module, exports: module.exports, require: name => { throw new Error(`Unexpected dependency: ${name}`) } })
  return module.exports
}
const owner = 'a'.repeat(64)
const LOCALES = ['cs', 'en', 'de', 'fr', 'es', 'it', 'pl', 'nl', 'pt', 'sk']
const page = fs.readFileSync('src/components/generator/InvoiceGenerator.tsx', 'utf8')
const component = fs.readFileSync('src/components/generator/SavePrompt.tsx', 'utf8')

test('Prompt is visible only for a verified anonymous visitor after a successful download, until closed', () => {
  const { visibleSavePrompt, savePromptAfterDownload } = load('src/lib/forms/save-prompt.ts')
  const ready = { status: 'ready', dismissed: false }
  assert.equal(visibleSavePrompt({ ...ready, scope: null, anchor: null }), null, 'nothing before a download')
  assert.equal(visibleSavePrompt({ ...ready, scope: null, anchor: 'top' }), 'top')
  assert.equal(visibleSavePrompt({ ...ready, scope: null, anchor: 'bottom' }), 'bottom')
  assert.equal(visibleSavePrompt({ ...ready, scope: owner, anchor: 'top' }), null, 'signed-in visitors never see it')
  assert.equal(visibleSavePrompt({ ...ready, scope: undefined, anchor: 'top' }), null, 'unverified session stays hidden')
  for (const status of ['verifying', 'unavailable']) assert.equal(visibleSavePrompt({ ...ready, status, scope: null, anchor: 'top' }), null)
  assert.equal(visibleSavePrompt({ ...ready, dismissed: true, scope: null, anchor: 'top' }), null, 'closing hides it')
  assert.equal(savePromptAfterDownload(false, null, 'top', null), null, 'a failed download never opens it')
  assert.equal(savePromptAfterDownload(true, null, 'bottom', null), 'bottom')
  assert.equal(savePromptAfterDownload(true, owner, 'top', null), null, 'signed-in download never opens it')
  assert.equal(savePromptAfterDownload(true, undefined, 'top', null), null)
  assert.equal(savePromptAfterDownload(true, null, 'top', 'bottom'), 'top', 'follows the button that was used')
})

test('Generator opens the prompt only on the success path and reuses the existing transfer', () => {
  const start = page.indexOf('async function downloadPdf(anchor: SavePromptAnchor)')
  const end = page.indexOf('async function continueInAccount', start)
  assert(start > 0 && end > start)
  const download = page.slice(start, end)
  const calls = download.match(/savePrompt\.downloaded\(/g) ?? []
  assert.equal(calls.length, 1)
  const at = download.indexOf('savePrompt.downloaded(anchor, requestScope)')
  for (const guard of ['if (!res.ok)', 'await res.blob()', 'if (initializedScope.current !== requestScope) return', 'a.click()', "trackProductEvent('generator_pdf_downloaded'"]) {
    const position = download.indexOf(guard)
    assert(position > 0 && position < at, `${guard} must precede the prompt`)
  }
  assert(!download.slice(at).includes('catch'), 'no error branch may open the prompt')
  // Both prompt placements call the same existing transfer (no new storage or auth path).
  assert.equal((page.match(/onSave=\{\(\) => continueInAccount\('save_prompt'\)\}/g) ?? []).length, 2)
  const transfer = page.slice(end, page.indexOf('function forgetDraft'))
  for (const existing of ['session.verify()', 'saveGeneratorDraft(form, verifiedScope)', 'createInvoiceTransfer(', 'invoiceTransferTarget(id)', "authReturnHref('/sign-up', target)"]) assert(transfer.includes(existing), existing)
  assert(!/localStorage|sessionStorage|fetch\(|router|createInvoiceTransfer/.test(component), 'prompt component must not add another transfer mechanism')
})

test('Invoice editor still requires an explicit save and reports first_invoice_saved for generator transfers', () => {
  const form = fs.readFileSync('src/components/invoice/InvoiceForm.tsx', 'utf8')
  assert(form.includes("source.current = 'generator'"))
  assert(form.includes("if (!invoiceId && data.isFirstInvoice === true) trackProductEvent('first_invoice_saved', { source: source.current, locale })"))
  const claim = form.slice(form.indexOf('claimInvoiceTransfer(generatorTransferId'), form.indexOf("source.current = cached.source"))
  assert(!/fetch\(|\/api\/invoices/.test(claim), 'claiming a transfer must not save the invoice automatically')
})

test('Prompt copy exists for every generator locale', () => {
  const { savePromptCopy } = load('src/lib/forms/save-prompt-copy.ts')
  for (const locale of LOCALES) {
    const copy = savePromptCopy(locale)
    for (const key of ['title', 'text', 'save', 'close']) assert(copy[key]?.trim().length > 1, `${locale}.${key}`)
    if (locale !== 'cs') assert.notEqual(copy.save, savePromptCopy('cs').save, locale)
  }
  assert.equal(savePromptCopy('cs').save, 'Uložit fakturu do účtu')
})

test('GA4 accepts the funnel events and keeps only allowlisted labels', () => {
  const consent = { exports: {} }, landing = { exports: {} }, analytics = { exports: {} }
  const document = { cookie: 'fakturo_consent=granted', referrer: '' }
  const cache = new Map()
  const window = { location: { pathname: '/faktura-online-zdarma', href: 'https://fakturo.online/faktura-online-zdarma' }, sessionStorage: { getItem: key => cache.get(key) ?? null, setItem: (key, value) => cache.set(key, value) } }
  const globals = { window, document, URL, TextEncoder, Uint8Array, process: { env: {} } }
  vm.runInNewContext(compile('src/components/consent/consent.ts'), { ...globals, module: consent, exports: consent.exports })
  const csOnly = { exports: {} }
  vm.runInNewContext(compile('src/lib/seo/cs-only-paths.ts'), { module: csOnly, exports: csOnly.exports })
  vm.runInNewContext(compile('src/lib/seo/landing-routes.ts'), {
    module: landing, exports: landing.exports,
    require: name => name === '@/lib/seo/cs-only-paths' || name === './cs-only-paths' ? csOnly.exports : (() => { throw new Error(name) })(),
  })
  vm.runInNewContext(compile('src/lib/analytics/product-events.ts'), { ...globals, module: analytics, exports: analytics.exports, __FAKTURO_BLOG_SLUGS__: [],
    require: name => name === '@/components/consent/consent' ? consent.exports : name === '@/lib/seo/landing-routes' ? landing.exports : (() => { throw new Error(name) })() })
  const { trackProductEvent } = analytics.exports
  assert.equal(trackProductEvent('generator_pdf_downloaded', { locale: 'cs', invoice_type: 'faktura', sender_name: 'Jan Novák' }), true)
  assert.equal(trackProductEvent('generator_save_prompt_shown', { locale: 'cs' }), true)
  assert.equal(trackProductEvent('generator_transfer_started', { locale: 'cs', placement: 'save_prompt', client_email: 'x@example.test' }), true)
  assert.equal(trackProductEvent('first_invoice_saved', { locale: 'cs', source: 'generator' }), true)
  const events = Array.from(window.dataLayer, row => Array.from(row)).filter(row => row[0] === 'event')
  assert.deepEqual(events.map(row => row[1]), ['generator_pdf_downloaded', 'generator_save_prompt_shown', 'generator_transfer_started', 'first_invoice_saved'])
  assert.equal(events[2][2].placement, 'save_prompt')
  assert.equal(events[3][2].source, 'generator')
  assert(!JSON.stringify(events).match(/Novák|example\.test/))
})

// Real component, hook and analytics helper in Chrome. Every network request is
// answered locally or aborted, so nothing reaches Google or the app providers.
const chrome = process.env.CHROME_EXECUTABLE_PATH ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe'
const available = fs.existsSync(chrome)
let build, css = ''
before(async () => {
  if (!available) return
  // Real Tailwind utilities of the component, so sizes match production.
  const postcss = require('postcss')
  const tailwind = require('tailwindcss')
  css = (await postcss([tailwind({ content: [path.resolve('src/components/generator/SavePrompt.tsx')], theme: { extend: { colors: { brand: { DEFAULT: '#16a34a', dark: '#15803d', soft: '#dcfce7' } } } } })]).process('@tailwind base; @tailwind utilities;', { from: undefined })).css
  build = fs.mkdtempSync(path.join(os.tmpdir(), 'fakturo-save-prompt-'))
  fs.writeFileSync(path.join(build, 'loader.cjs'), `const ts = require(${JSON.stringify(require.resolve('typescript'))}); module.exports = function (source) { return ts.transpileModule(source, { compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText }`)
  fs.writeFileSync(path.join(build, 'entry.tsx'), `
    import React, { useEffect, useState } from 'react'
    import { createRoot } from 'react-dom/client'
    import { SavePrompt, useSavePrompt } from ${JSON.stringify(path.resolve('src/components/generator/SavePrompt.tsx'))}
    function Fixture() {
      const [session, setSession] = useState({ scope: null, status: 'ready' })
      const [saves, setSaves] = useState(0)
      const prompt = useSavePrompt(session, 'cs')
      useEffect(() => { window.fixture = { setSession, downloaded: prompt.downloaded, reset: prompt.reset } })
      return <main style={{ padding: 16 }}>
        <button id="download">Stáhnout PDF</button>
        {prompt.visible && <SavePrompt copy={prompt.copy} busy={false} onSave={() => setSaves(n => n + 1)} onClose={prompt.dismiss} />}
        <output id="state">{JSON.stringify({ visible: prompt.visible, saves })}</output>
      </main>
    }
    createRoot(document.getElementById('root')).render(<Fixture />)
  `)
  const webpack = require('next/dist/compiled/webpack/webpack')
  webpack.init()
  await new Promise((resolve, reject) => {
    const compiler = webpack.webpack({
      mode: 'development', devtool: false, entry: path.join(build, 'entry.tsx'),
      output: { path: build, filename: 'bundle.js' },
      resolve: { extensions: ['.tsx', '.ts', '.js'], modules: [path.resolve('node_modules')], alias: { '@': path.resolve('src') } },
      module: { rules: [{ test: /\.tsx?$/, use: path.join(build, 'loader.cjs') }] },
    })
    compiler.run((error, result) => compiler.close(() => {
      if (error) reject(error)
      else if (result.hasErrors()) reject(new Error(result.toString({ all: false, errors: true })))
      else resolve()
    }))
  })
})
after(() => { if (build) fs.rmSync(build, { recursive: true, force: true }) })

test('Browser: prompt shows once after download, closes, stays hidden for signed-in users and sends only safe GA fields', { skip: !available }, async () => {
  const browser = await puppeteer.launch({ executablePath: chrome, headless: true })
  try {
    const tab = await browser.newPage()
    await tab.setViewport({ width: 375, height: 740, isMobile: true, hasTouch: true })
    const bundle = fs.readFileSync(path.join(build, 'bundle.js'), 'utf8')
    const errors = []
    tab.on('pageerror', error => errors.push(error.message))
    await tab.setRequestInterception(true)
    tab.on('request', request => {
      const url = request.url()
      if (url === 'https://fakturo.online/faktura-online-zdarma') return request.respond({ contentType: 'text/html; charset=utf-8', body: '<!doctype html><html lang="cs"><head><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/app.css"></head><body style="margin:0"><div id="root"></div><script>window.process = { env: { NODE_ENV: \'development\' } }</script><script src="/bundle.js"></script></body></html>' })
      if (url === 'https://fakturo.online/app.css') return request.respond({ contentType: 'text/css; charset=utf-8', body: css })
      if (url === 'https://fakturo.online/bundle.js') return request.respond({ contentType: 'text/javascript; charset=utf-8', body: bundle })
      return request.abort()
    })
    await tab.setCookie({ name: 'fakturo_consent', value: 'granted', domain: 'fakturo.online', path: '/' })
    await tab.goto('https://fakturo.online/faktura-online-zdarma')
    await tab.waitForFunction(() => Boolean(window.fixture), { timeout: 10_000 }).catch(error => { throw new Error(`${error.message}: ${errors.join('; ')}`) })
    const state = () => tab.$eval('#state', element => JSON.parse(element.textContent))
    const events = () => tab.evaluate(() => Array.from(window.dataLayer ?? [], row => JSON.parse(JSON.stringify(Array.from(row)))).filter(row => row[0] === 'event'))
    const prompt = '[data-testid="generator-save-prompt"]'

    assert.equal(await tab.$(prompt), null)
    assert.deepEqual(await events(), [])

    await tab.evaluate(owner => { window.fixture.setSession({ scope: owner, status: 'ready' }) }, owner)
    await tab.evaluate(owner => window.fixture.downloaded('top', owner), owner)
    await new Promise(resolve => setTimeout(resolve, 50))
    assert.equal(await tab.$(prompt), null, 'signed-in user')
    assert.deepEqual(await events(), [])

    await tab.evaluate(() => { window.fixture.setSession({ scope: null, status: 'ready' }) })
    await tab.evaluate(() => window.fixture.downloaded('top', null))
    await tab.waitForSelector(prompt)
    assert.match(await tab.$eval(prompt, element => element.textContent), /Uložit fakturu do účtu/)
    const shown = await events()
    assert.equal(shown.length, 1)
    assert.equal(shown[0][1], 'generator_save_prompt_shown')
    assert.deepEqual(shown[0][2], { locale: 'cs', page_location: 'https://fakturo.online/faktura-online-zdarma', page_referrer: '', page_title: 'Fakturo', send_to: 'G-9EVBD9KGW0' })

    // A repeated download while it is already open does not repeat the event.
    await tab.evaluate(() => window.fixture.downloaded('top', null))
    await new Promise(resolve => setTimeout(resolve, 50))
    assert.equal((await events()).length, 1)
    // Session re-verification (e.g. clicking save, regaining focus) hides it briefly; still one event.
    await tab.evaluate(() => { window.fixture.setSession({ scope: null, status: 'verifying' }) })
    await tab.waitForFunction(selector => !document.querySelector(selector), {}, prompt)
    await tab.evaluate(() => { window.fixture.setSession({ scope: null, status: 'ready' }) })
    await tab.waitForSelector(prompt)
    assert.equal((await events()).length, 1)

    // Touch targets and layout at the smallest supported phone width.
    const boxes = await tab.$$eval(`${prompt} button`, buttons => buttons.map(button => { const r = button.getBoundingClientRect(); return { w: r.width, h: r.height, right: r.right } }))
    for (const box of boxes) { assert(box.h >= 44 && box.w >= 44, JSON.stringify(box)); assert(box.right <= 375) }
    assert(await tab.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth))

    await tab.click(`${prompt} button:not([aria-label])`)
    assert.equal((await state()).saves, 1, 'save button starts the existing transfer handler')
    await tab.click(`${prompt} button[aria-label="Zavřít"]`)
    await tab.waitForFunction(selector => !document.querySelector(selector), {}, prompt)
    await tab.evaluate(() => window.fixture.downloaded('bottom', null))
    await new Promise(resolve => setTimeout(resolve, 50))
    assert.equal(await tab.$(prompt), null, 'closed prompt stays closed on this page')
    assert.equal((await events()).length, 1)
    assert(!JSON.stringify(await events()).match(/@|IČO|CZ\d{8}/))
  } finally {
    await browser.close()
  }
})
