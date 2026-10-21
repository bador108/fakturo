import test, { after } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createRequire } from 'node:module'
import ts from 'typescript'
import puppeteer from 'puppeteer-core'

const require = createRequire(import.meta.url)
const root = path.resolve('.')
const build = fs.mkdtempSync(path.join(os.tmpdir(), 'fakturo-form-rendering-'))
after(() => fs.rmSync(build, { recursive: true, force: true }))

const chrome = [
  process.env.PUPPETEER_EXECUTABLE_PATH,
  process.env.CHROME_BIN,
  path.join(process.env.PROGRAMFILES ?? 'C:/Program Files', 'Google/Chrome/Application/chrome.exe'),
  path.join(process.env['PROGRAMFILES(X86)'] ?? 'C:/Program Files (x86)', 'Microsoft/Edge/Application/msedge.exe'),
  '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
].find(candidate => candidate && fs.existsSync(candidate))

function transpile(source) {
  return ts.transpileModule(source, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX } }).outputText
}

// Exercise the real persistence callbacks, recovery effects and cleanup effects.
// The fixture substitutes the surrounding form UI and the authenticated account
// lookup; it does not copy their lifecycle or cache implementation into this test.
function persistenceSource(file, componentName, firstVariable) {
  const source = fs.readFileSync(file, 'utf8')
  const ast = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)
  const component = ast.statements.find(statement => ts.isFunctionDeclaration(statement) && statement.name?.text === componentName)
  assert(component?.body, `${componentName} component must exist`)
  const statements = [...component.body.statements]
  const first = statements.findIndex(statement => ts.isVariableStatement(statement) && statement.declarationList.declarations.some(declaration => declaration.name.getText(ast) === firstVariable))
  const last = statements.findIndex(statement => ts.isExpressionStatement(statement) && ts.isCallExpression(statement.expression) && statement.expression.expression.getText(ast) === 'useEffect' && statement.getText(ast).includes("window.addEventListener('pagehide', flush)"))
  assert(first >= 0 && last > first, `${componentName} persistence lifecycle must be found`)
  return statements.slice(first, last + 1).map(statement => statement.getText(ast)).join('\n')
}

const invoiceLifecycle = persistenceSource('src/components/invoice/InvoiceForm.tsx', 'InvoiceForm', 'initialForm')
const expenseLifecycle = persistenceSource('src/components/ExpensesPageClient.tsx', 'ExpensesPageClient', '[editBase, setEditBase]')
const invoiceFields = ['sender_name', 'sender_address', 'sender_city', 'sender_zip', 'sender_country', 'sender_ico', 'sender_dic', 'sender_bank', 'sender_iban', 'sender_email', 'sender_phone', 'sender_logo_url', 'sender_business_registry', 'sender_web', 'client_name', 'client_address', 'client_city', 'client_zip', 'client_country', 'client_ico', 'client_dic', 'client_email', 'invoice_number', 'issue_date', 'duzp', 'due_date', 'variable_symbol', 'notes']
const initialInvoice = { ...Object.fromEntries(invoiceFields.map(field => [field, ''])), invoice_type: 'faktura', currency: 'CZK', payment_method: 'bank_transfer', vat_payer: false, reverse_charge: false, items: [{ description: '', unit: 'h', quantity: 1, unit_price: 0, vat_rate: 21 }], accent_color: '#059669', language: 'cs' }

let bundlePromise
function bundle() {
  bundlePromise ??= (async () => {
    fs.writeFileSync(path.join(build, 'form-cache.js'), transpile(fs.readFileSync('src/lib/forms/form-cache.ts', 'utf8')))
    fs.writeFileSync(path.join(build, 'account-session.js'), transpile(fs.readFileSync('src/lib/forms/use-account-form-session.ts', 'utf8')))
    fs.writeFileSync(path.join(build, 'account-lookup.js'), 'exports.readConversationScope = async () => window.fixtureScope;')
    const entry = `
      const React = require('react');
      const {useState, useRef, useMemo, useCallback, useEffect} = React;
      const {createRoot} = require('react-dom/client');
      const {browserFormStorage, clearFormCache, formFingerprint, readFormCache, sanitizeInvoiceFormData, sanitizeExpenseWorkspace, saveFormCache} = require('./form-cache');
      const {useAccountFormSession} = require('./account-session');
      const emptyInvoice = ${JSON.stringify(initialInvoice)};
      const emptyForm = {date:'2026-10-21',vendor:'',description:'',amount:'',currency:'CZK',category:'ostatni',vat_claimable:false};
      const noop = () => {};
      const claimInvoiceTransfer = () => null;
      const completeInvoiceTransfer = noop;
      const shared = {currencyAllowed: () => true};
      window.fixtureScope = 'a'.repeat(64);
      window.fixtureErrors = [];
      window.fixtureRenders = 0;
      function controls(kind, form, setForm, draftNotice, session) {
        window.fixtureRenders++;
        return React.createElement('div', null,
          ...['name', 'address', 'city', 'zip', 'email', 'notes'].map((name, index) => {
            const field = kind === 'invoice' ? ['client_name','client_address','client_city','client_zip','client_email','notes'][index] : ['vendor','description','vendor','description','vendor','description'][index];
            return React.createElement('input', {key:name,id:name,value:form[field],onChange:event => setForm(previous => ({...previous,[field]:event.target.value}))});
          }),
          React.createElement('output',{id:'state'},JSON.stringify({form,draftNotice,status:session.status})),
        );
      }
      function Invoice() {
        const assistantScope = window.fixtureScope, locked = false, invoiceId = undefined, defaultValues = undefined, generatorTransferId = undefined, isPaidPlan = true;
        const currencyAllowed = shared.currencyAllowed;
        const setSenderProfiles = noop, setSendModal = noop, setAssistantDraftApplied = noop;
        const [currentVatRate, setCurrentVatRate] = useState(21);
        const [form, setForm] = useState(() => structuredClone(emptyInvoice));
        ${invoiceLifecycle}
        return controls('invoice',form,setForm,draftNotice,session);
      }
      function Expense() {
        const accountScope = window.fixtureScope, isPaidPlan = true, loading = false, failed = false;
        const [form,setForm] = useState(() => ({...emptyForm}));
        const [expenses,setExpenses] = useState([]);
        const [receiptFile,setReceiptFile] = useState(null);
        const [quickText,setQuickText] = useState('');
        const [showForm,setShowForm] = useState(false);
        const [editingId,setEditingId] = useState(null);
        const blankForm = useMemo(() => ({...emptyForm}), []);
        const ocrRun = useRef(0);
        const setInboxAddress = noop, setParseNote = noop;
        ${expenseLifecycle}
        return controls('expense',form,setForm,draftNotice,session);
      }
      let root;
      window.mountFixture = kind => {
        if (root) root.unmount();
        root = createRoot(document.getElementById('root'), {onUncaughtError:error => window.fixtureErrors.push(String(error))});
        root.render(React.createElement(kind === 'invoice' ? Invoice : Expense));
      };
      window.unmountFixture = () => {root?.unmount();root = undefined};
    `
    fs.writeFileSync(path.join(build, 'entry.js'), transpile(entry))
    const webpack = require('next/dist/compiled/webpack/webpack')
    webpack.init()
    await new Promise((resolve, reject) => {
      const compiler = webpack.webpack({
        mode: 'production', devtool: false, target: 'web',
        entry: path.join(build, 'entry.js'), output: {path:build, filename:'fixture.js'},
        optimization: {minimize:false},
        resolve: {modules:[path.join(root,'node_modules')], alias:{'@/lib/assistant/session':path.join(build,'account-lookup.js')}},
      })
      compiler.run((error, stats) => compiler.close(closeError => {
        if (error || closeError || stats?.hasErrors()) reject(error ?? closeError ?? new Error(stats.toString({all:false,errors:true})))
        else resolve()
      }))
    })
    return path.join(build, 'fixture.js')
  })()
  return bundlePromise
}

async function openFixture(kind, storageDenied) {
  const browser = await puppeteer.launch({headless:true,executablePath:chrome,args:process.platform === 'linux' ? ['--no-sandbox'] : []})
  try {
    const page = await browser.newPage()
    const errors = []
    page.on('pageerror', error => errors.push(String(error)))
    page.on('console', message => {if (message.type() === 'error') errors.push(message.text())})
    await page.setRequestInterception(true)
    page.on('request', request => request.respond({status:200,contentType:'text/html',body:'<!doctype html><html><body><div id="root"></div></body></html>'}))
    await page.goto('http://fakturo-fixture.test')
    if (storageDenied) await page.evaluate(() => {Storage.prototype.setItem = () => {throw new DOMException('Fixture quota exhausted','QuotaExceededError')}})
    await page.addScriptTag({path:await bundle()})
    await page.evaluate(kind => window.mountFixture(kind), kind)
    await page.waitForFunction(() => JSON.parse(document.querySelector('#state')?.textContent ?? '{}').status === 'ready')
    return {browser,page,errors}
  } catch (error) {await browser.close();throw error}
}

for (const kind of ['invoice','expense']) {
  for (const storageDenied of [false,true]) {
    test(`${kind}: React 19 stays editable through physical keystrokes with ${storageDenied ? 'unavailable' : 'working'} local draft storage`, {skip:chrome ? false : 'Chrome/Chromium unavailable; set PUPPETEER_EXECUTABLE_PATH',timeout:60_000}, async () => {
      const {browser,page,errors} = await openFixture(kind,storageDenied)
      try {
        // More than the 50-update React limit, spread over independent native
        // keyboard events. A fill/setter shortcut does not expose this regression.
        const values = {name:'A'.repeat(104),address:'B'.repeat(83),city:'C'.repeat(67),zip:'1234567890',email:'fixture@example.test',notes:'Draft details '.repeat(11)}
        for (const [field,value] of Object.entries(values)) {
          await page.focus(`#${field}`)
          await page.keyboard.down(process.platform === 'darwin' ? 'Meta' : 'Control')
          await page.keyboard.press('KeyA')
          await page.keyboard.up(process.platform === 'darwin' ? 'Meta' : 'Control')
          await page.keyboard.type(value,{delay:1})
          assert.equal(await page.$eval(`#${field}`,input => input.value),value)
        }
        await page.waitForFunction(expected => JSON.parse(document.querySelector('#state')?.textContent ?? '{}').draftNotice === expected,{},storageDenied ? 'unavailable' : 'saved')
        const before = await page.$eval('#state',output => JSON.parse(output.textContent))
        assert.deepEqual(errors,[])
        assert.deepEqual(await page.evaluate(() => window.fixtureErrors),[])
        const renders = await page.evaluate(() => window.fixtureRenders)
        const characters = Object.values(values).join('').length
        // Each native input needs one controlled-form render. Cache feedback may
        // change a few times, but must not add another render per saved letter.
        assert(renders <= characters + 32,`cache feedback causes excessive renders for ${characters} keystrokes: ${renders}`)
        // The actual effect cleanup/pagehide handlers must flush the last letter.
        await page.evaluate(() => window.dispatchEvent(new Event('pagehide')))
        if (storageDenied) {
          assert.equal(await page.evaluate(() => localStorage.length),0)
        } else {
          await page.evaluate(kind => window.mountFixture(kind),kind)
          await page.waitForFunction(() => JSON.parse(document.querySelector('#state')?.textContent ?? '{}').draftNotice === 'restored')
          const restored = await page.$eval('#state',output => JSON.parse(output.textContent))
          assert.deepEqual(restored.form,before.form)
          await page.focus('#name')
          await page.keyboard.type('Z'.repeat(104),{delay:1})
          await page.waitForFunction(() => JSON.parse(document.querySelector('#state')?.textContent ?? '{}').draftNotice === 'restored')
          assert.equal(await page.$eval('#name',input => input.value),`${before.form[kind === 'invoice' ? 'client_name' : 'vendor']}${'Z'.repeat(104)}`)
        }
        assert.deepEqual(errors,[])
        assert.deepEqual(await page.evaluate(() => window.fixtureErrors),[])
      } finally {await browser.close()}
    })
  }
}
