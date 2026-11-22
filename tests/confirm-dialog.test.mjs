import test, { after, before } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createRequire } from 'node:module'
import puppeteer from 'puppeteer-core'

// Žádná nativní okna prohlížeče (confirm/alert/prompt): všechna potvrzení jdou přes vlastní dialog Fakturo.
const require = createRequire(import.meta.url)

function sourceFiles(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) return sourceFiles(full)
    return /\.(tsx?|jsx?|mjs)$/.test(entry.name) ? [full] : []
  })
}

test('src has no native confirm, alert or prompt dialogs', () => {
  const offenders = []
  for (const file of sourceFiles('src')) {
    const lines = fs.readFileSync(file, 'utf8').split('\n')
    lines.forEach((line, index) => {
      if (/^\s*(\*|\/\*)/.test(line)) return
      const code = line.replace(/\/\*.*?\*\//g, '').replace(/\/\/.*$/, '').replace(/function\s+(confirm|alert|prompt)\s*\(/g, '')
      if (/\b(window|globalThis|self)\s*\.\s*(confirm|alert|prompt)\b/.test(code) || /(?<![\w.$])(confirm|alert|prompt)\s*\(/.test(code)) {
        offenders.push(`${file}:${index + 1}: ${line.trim()}`)
      }
    })
  }
  assert.deepEqual(offenders, [], `native browser dialogs left:\n${offenders.join('\n')}`)
})

test('Irreversible actions ask through the danger dialog', () => {
  const layout = fs.readFileSync('src/app/[locale]/layout.tsx', 'utf8')
  assert.match(layout, /<ConfirmDialogProvider>\{children\}<\/ConfirmDialogProvider>/)
  const sites = {
    'src/components/invoice/InvoiceLockBanner.tsx': /action === 'storno' && !await confirmAction\(\{[\s\S]*?t\('lock\.stornoTitle'\)[\s\S]*?tone: 'danger'/,
    'src/components/RecurringPageClient.tsx': /confirmAction\(\{ title: t\('deleteTitle'\)[^}]*tone: 'danger' \}\)/,
    'src/components/SenderProfilesManager.tsx': /confirmAction\(\{ title: t\('deleteTitle'\)[^}]*tone: 'danger' \}\)/,
    'src/components/ExpensesPageClient.tsx': /confirmAction\(\{ title: t\('regenerateTitle'\)[^}]*tone: 'danger' \}\)/,
    'src/components/invoice/InvoiceForm.tsx': /askText\(\{ title: t\('copyLinkTitle'\), defaultValue: url, copy: true \}\)/,
    'src/components/AccountantLink.tsx': /askText\(\{ title: labels\.copyTitle, defaultValue: url, copy: true \}\)/,
    'src/components/AccountantLink.tsx#revoke': /token && method === 'DELETE' && !await confirmAction\(\{ title: labels\.revokeTitle[^}]*tone: 'danger' \}\)/,
    'src/components/AccountantLink.tsx#renew': /token && method === 'POST' && !await confirmAction\(\{ title: labels\.renewTitle[^}]*tone: 'danger' \}\)/,
  }
  for (const [file, pattern] of Object.entries(sites)) assert.match(fs.readFileSync(file.split('#')[0], 'utf8'), pattern, file)
  const dialog = fs.readFileSync('src/components/ui/confirm-dialog.tsx', 'utf8')
  assert.match(dialog, /aria-modal="true"/)
  assert.match(dialog, /aria-labelledby=\{titleId\}/)
  assert.match(dialog, /aria-describedby=\{description \? descriptionId : undefined\}/)
  assert.match(dialog, /bg-red-600 text-white/)
  assert.match(dialog, /motion-reduce:animate-none/)
})

test('Dialog texts exist in every language', () => {
  const keys = ['common.dialog.ok', 'common.dialog.copy', 'common.dialog.copyManually', 'invoiceForm.lock.stornoTitle', 'invoiceForm.lock.stornoText', 'invoiceForm.lock.stornoAction', 'invoiceForm.lock.stornoDismiss', 'invoiceForm.copyLinkTitle', 'recurringList.deleteTitle', 'recurringList.deleteText', 'senderProfiles.deleteTitle', 'senderProfiles.deleteText', 'expenses.regenerateTitle', 'expenses.regenerateText', 'settingsPage.accountantLinkCopyTitle', 'settingsPage.accountantLinkRevokeTitle', 'settingsPage.accountantLinkRevokeText', 'settingsPage.accountantLinkKeep', 'settingsPage.accountantLinkRenewTitle', 'settingsPage.accountantLinkRenewText']
  for (const file of fs.readdirSync('src/i18n/messages').filter(f => f.endsWith('.json'))) {
    const messages = JSON.parse(fs.readFileSync(path.join('src/i18n/messages', file), 'utf8'))
    for (const key of keys) {
      const value = key.split('.').reduce((o, k) => o?.[k], messages)
      assert(typeof value === 'string' && value.trim(), `${file}: ${key}`)
    }
  }
})

// Chování v opravdovém prohlížeči: focus, Esc, Enter, past na Tab, návrat focusu a zámek scrollu.
const chrome = process.env.CHROME_EXECUTABLE_PATH ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe'
const available = fs.existsSync(chrome)
let build

before(async () => {
  if (!available) return
  build = fs.mkdtempSync(path.join(os.tmpdir(), 'fakturo-confirm-dialog-'))
  fs.writeFileSync(path.join(build, 'loader.cjs'), `const ts = require(${JSON.stringify(require.resolve('typescript'))}); module.exports = function (source) { return ts.transpileModule(source, { compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText }`)
  const common = JSON.parse(fs.readFileSync('src/i18n/messages/cs.json', 'utf8')).common
  fs.writeFileSync(path.join(build, 'entry.tsx'), `
    import React from 'react'
    import { createRoot } from 'react-dom/client'
    import { NextIntlClientProvider } from 'next-intl'
    import { ConfirmDialogProvider, useConfirmDialog } from ${JSON.stringify(path.resolve('src/components/ui/confirm-dialog.tsx'))}
    function Example() {
      const { confirmAction, askText } = useConfirmDialog()
      return <div style={{ height: 3000 }}>
        <button id="storno" onClick={async () => { window.results.push(await confirmAction({ title: 'Stornovat doklad?', description: 'Akci nejde vrátit.', confirmLabel: 'Stornovat doklad', tone: 'danger' })) }}>Stornovat</button>
        <button id="plain" onClick={async () => { window.results.push(await confirmAction({ title: 'Pokračovat?', confirmLabel: 'Pokračovat' })) }}>Plain</button>
        <button id="text" onClick={async () => { window.results.push(await askText({ title: 'Název', defaultValue: 'ABC' })) }}>Text</button>
      </div>
    }
    window.results = []
    createRoot(document.getElementById('root')).render(<NextIntlClientProvider locale="cs" messages={{ common: ${JSON.stringify(common)} }}><ConfirmDialogProvider><Example /></ConfirmDialogProvider></NextIntlClientProvider>)
  `)
  const webpack = require('next/dist/compiled/webpack/webpack')
  webpack.init()
  await new Promise((resolve, reject) => {
    const compiler = webpack.webpack({
      mode: 'development', devtool: false, entry: path.join(build, 'entry.tsx'),
      output: { path: build, filename: 'bundle.js' },
      resolve: { extensions: ['.tsx', '.ts', '.js', '.mjs'], modules: [path.resolve('node_modules')], alias: { '@': path.resolve('src') } },
      module: { rules: [{ test: /\.tsx?$/, use: path.join(build, 'loader.cjs') }, { test: /\.m?js$/, resolve: { fullySpecified: false } }] },
      plugins: [new webpack.webpack.DefinePlugin({ 'process.env.NODE_ENV': JSON.stringify('development') })],
    })
    compiler.run((error, result) => compiler.close(() => {
      if (error) reject(error)
      else if (result.hasErrors()) reject(new Error(result.toString({ all: false, errors: true })))
      else resolve()
    }))
  })
})

after(() => { if (build) fs.rmSync(build, { recursive: true, force: true }) })

test('Confirm dialog works from the keyboard and keeps focus', { skip: !available }, async () => {
  const browser = await puppeteer.launch({ executablePath: chrome, headless: true })
  try {
    const page = await browser.newPage()
    await page.setRequestInterception(true)
    page.on('request', request => request.abort())
    await page.setContent('<html lang="cs"><body><div id="root"></div></body></html>')
    await page.addScriptTag({ path: path.join(build, 'bundle.js') })
    await page.waitForSelector('#storno')
    const active = () => page.evaluate(() => document.activeElement?.getAttribute('data-testid') ?? document.activeElement?.id ?? null)
    const results = () => page.evaluate(() => window.results)
    const open = () => page.$('[data-testid="confirm-dialog"]')

    // Danger: role, popisky, focus na Zrušit, Enter jen zavře, focus zpět na Stornovat
    await page.focus('#storno')
    await page.keyboard.press('Enter')
    await page.waitForSelector('[data-testid="confirm-dialog"]')
    const a11y = await page.$eval('[data-testid="confirm-dialog"]', el => ({
      role: el.getAttribute('role'), modal: el.getAttribute('aria-modal'), tone: el.dataset.tone,
      title: document.getElementById(el.getAttribute('aria-labelledby'))?.textContent,
      description: document.getElementById(el.getAttribute('aria-describedby'))?.textContent,
      overflow: document.body.style.overflow,
    }))
    assert.deepEqual(a11y, { role: 'alertdialog', modal: 'true', tone: 'danger', title: 'Stornovat doklad?', description: 'Akci nejde vrátit.', overflow: 'hidden' })
    await page.waitForFunction(() => document.activeElement?.getAttribute('data-testid') === 'confirm-dialog-cancel')
    await page.keyboard.press('Enter')
    await page.waitForFunction(() => !document.querySelector('[data-testid="confirm-dialog"]'))
    assert.deepEqual(await results(), [false])
    await page.waitForFunction(() => document.activeElement?.id === 'storno')
    assert.equal(await page.evaluate(() => document.body.style.overflow), '')

    // Tab zůstává v okně, Esc zavře
    await page.keyboard.press('Enter')
    await page.waitForSelector('[data-testid="confirm-dialog"]')
    await page.waitForFunction(() => document.activeElement?.getAttribute('data-testid') === 'confirm-dialog-cancel')
    await page.keyboard.press('Tab')
    assert.equal(await active(), 'confirm-dialog-confirm')
    await page.keyboard.press('Tab')
    assert.equal(await active(), 'confirm-dialog-cancel')
    await page.keyboard.down('Shift'); await page.keyboard.press('Tab'); await page.keyboard.up('Shift')
    assert.equal(await active(), 'confirm-dialog-confirm')
    await page.keyboard.press('Escape')
    await page.waitForFunction(() => !document.querySelector('[data-testid="confirm-dialog"]'))
    assert.deepEqual(await results(), [false, false])

    // Potvrzení kliknutím
    await page.click('#storno')
    await page.click('[data-testid="confirm-dialog-confirm"]')
    await page.waitForFunction(() => window.results.length === 3)
    assert.deepEqual(await results(), [false, false, true])
    await page.waitForFunction(() => document.activeElement?.id === 'storno')

    // Běžné potvrzení: focus na potvrzení, Enter potvrdí
    await page.focus('#plain')
    await page.keyboard.press('Enter')
    await page.waitForFunction(() => document.activeElement?.getAttribute('data-testid') === 'confirm-dialog-confirm')
    await page.keyboard.press('Enter')
    await page.waitForFunction(() => window.results.length === 4)
    assert.equal((await results())[3], true)

    // Text: Enter v poli potvrdí hodnotu, Esc vrátí null
    await page.click('#text')
    await page.waitForFunction(() => document.activeElement?.tagName === 'INPUT')
    assert.equal(await page.$eval('[data-testid="confirm-dialog"]', el => el.getAttribute('role')), 'dialog')
    await page.keyboard.type('D')
    await page.keyboard.press('Enter')
    await page.waitForFunction(() => window.results.length === 5)
    assert.equal((await results())[4], 'D')
    await page.click('#text')
    await page.waitForSelector('[data-testid="confirm-dialog"]')
    await page.keyboard.press('Escape')
    await page.waitForFunction(() => window.results.length === 6)
    assert.equal((await results())[5], null)
    assert.equal(await open(), null)
  } finally {
    await browser.close()
  }
})
