import test, { after, before } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createRequire } from 'node:module'
import puppeteer from 'puppeteer-core'

const require = createRequire(import.meta.url)
const chrome = process.env.CHROME_EXECUTABLE_PATH ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe'
const available = fs.existsSync(chrome)
let build

before(async () => {
  if (!available) return
  build = fs.mkdtempSync(path.join(os.tmpdir(), 'fakturo-number-input-'))
  fs.writeFileSync(path.join(build, 'loader.cjs'), `const ts = require(${JSON.stringify(require.resolve('typescript'))}); module.exports = function (source) { return ts.transpileModule(source, { compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText }`)
  fs.writeFileSync(path.join(build, 'entry.tsx'), `
    import React, { useEffect, useRef, useState } from 'react'
    import { createRoot } from 'react-dom/client'
    import { Input } from ${JSON.stringify(path.resolve('src/components/ui/input.tsx'))}
    function Example() {
      const [number, setNumber] = useState(0)
      const [quantity, setQuantity] = useState(1)
      const [text, setText] = useState('0')
      const input = useRef(null)
      useEffect(() => { window.numberFixture = { setNumber, setQuantity, setText, input } }, [])
      const record = (field, event) => window.inputEvents.push({ field, value: event.currentTarget.value, trusted: event.nativeEvent.isTrusted, native: event.nativeEvent.type, sameTarget: event.currentTarget === event.target })
      return <><Input ref={input} id="numeric" label="Price" type="number" min="0" step="0.01" aria-describedby="price-help" value={number} onChange={event => { record('number', event); setNumber(Number(event.target.value)) }} />
        <span id="price-help">Price help</span>
        <Input id="quantity" type="number" min="0" step="0.001" value={quantity} onChange={event => { record('quantity', event); setQuantity(Number(event.target.value)) }} />
        <Input id="string" type="number" step="0.01" value={text} onChange={event => { record('text', event); setText(event.target.value) }} />
        <output id="state">{JSON.stringify({ number, quantity, text })}</output><button id="outside">Outside</button></>
    }
    window.inputEvents = []
    createRoot(document.getElementById('root')).render(<Example />)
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

for (const locale of ['cs-CZ', 'en-US']) {
  test(`Native controlled number input keeps physical decimal edits (${locale})`, { skip: !available }, async () => {
    const browser = await puppeteer.launch({ executablePath: chrome, headless: true, args: [`--lang=${locale}`, `--accept-lang=${locale}`] })
    try {
      const page = await browser.newPage()
      const client = await page.createCDPSession()
      await client.send('Emulation.setLocaleOverride', { locale })
      // All code runs locally. The component cannot contact app providers.
      await page.setRequestInterception(true)
      page.on('request', request => request.abort())
      await page.setContent(`<html lang="${locale}"><body><div id="root"></div></body></html>`)
      await page.addScriptTag({ path: path.join(build, 'bundle.js') })
      await page.waitForFunction(() => Boolean(window.numberFixture))
      const state = () => page.$eval('#state', element => JSON.parse(element.textContent))
      const text = selector => page.$eval(selector, element => element.value)
      async function selectAll(selector) {
        await page.focus(selector)
        await page.keyboard.down('Control')
        await page.keyboard.press('KeyA')
        await page.keyboard.up('Control')
      }
      async function type(selector, value) {
        await selectAll(selector)
        for (const char of value) await page.keyboard.press(char === '.' ? 'Period' : char === ',' ? 'Comma' : char === '-' ? 'Minus' : `Digit${char}`)
      }
      for (const value of ['123.45', '456.78', '0.50']) {
        await type('#numeric', value)
        assert.equal((await state()).number, Number(value))
        assert.equal(Number(await text('#numeric')), Number(value))
        await page.click('#outside')
        assert.equal(await text('#numeric'), String(Number(value)))
      }
      await type('#quantity', '1.25')
      assert.equal((await state()).quantity, 1.25)
      if (locale === 'cs-CZ') {
        await type('#numeric', '123,45')
        assert.equal((await state()).number, 123.45)
      }

      // Empty is an intentional native edit, unlike the transient badInput
      // emitted between the decimal separator and the next digit in Czech.
      await selectAll('#numeric')
      await page.keyboard.press('Backspace')
      assert.equal((await state()).number, 0)
      assert.equal(await text('#numeric'), '')
      await page.click('#outside')
      assert.equal(await text('#numeric'), '0')
      await type('#string', '12.50')
      assert.equal((await state()).text, '12.50')
      await selectAll('#string')
      await page.keyboard.press('Backspace')
      await page.click('#outside')
      assert.equal((await state()).text, '')
      assert.equal(await text('#string'), '')

      // Real model resets must win even while an editor is focused.
      await type('#numeric', '20.50')
      await page.evaluate(() => window.numberFixture.setNumber(87.25))
      await page.waitForFunction(() => document.getElementById('numeric').value === '87.25')
      assert.equal((await state()).number, 87.25)
      await page.keyboard.press('ArrowUp')
      assert.equal((await state()).number, 87.26)

      const native = await page.$eval('#numeric', element => ({ type: element.type, min: element.min, step: element.step, aria: element.getAttribute('aria-describedby'), label: element.labels[0]?.textContent, ref: window.numberFixture.input.current === element }))
      assert.deepEqual(native, { type: 'number', min: '0', step: '0.01', aria: 'price-help', label: 'Price', ref: true })
      const events = await page.evaluate(() => window.inputEvents)
      assert(events.length > 10)
      assert(events.every(event => event.trusted && event.native === 'input' && event.sameTarget), 'Forward original native events without fabricating replacements')
      assert(events.some(event => event.field === 'number' && event.value === ''), 'Forward the deliberate clear to the model')
    } finally {
      await browser.close()
    }
  })
}
