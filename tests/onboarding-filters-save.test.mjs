// Průvodce po registraci, pochvala po první faktuře, filtry seznamu faktur a potvrzení uložení.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { createRequire } from 'node:module'
import ts from 'typescript'

const require = createRequire(import.meta.url)
const { IntlMessageFormat } = require('intl-messageformat')

function compile(file) {
  const module = { exports: {} }
  const code = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
  }).outputText
  vm.runInNewContext(code, { module, exports: module.exports, require, JSON, Map, Set, Date, Number, String, Math, Object })
  return module.exports
}
const plain = value => JSON.parse(JSON.stringify(value))
const memoryStorage = () => {
  const values = new Map()
  return { values, getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, String(value)), removeItem: key => values.delete(key) }
}
// CI běží na Windows (CRLF checkout) – sjednotit konce řádků, aby regexy platily všude.
const read = file => fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n')
const uuid = n => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`
const scope = 'a'.repeat(64)

const onboarding = compile('src/lib/onboarding.ts')
const filters = compile('src/lib/invoices/list-filters.ts')
const feedback = compile('src/lib/invoices/save-feedback.ts')

test('průvodce: tři kroky v pořadí, „Doplním později“ posune dál a na konci zavře', () => {
  assert.deepEqual(plain(onboarding.ONBOARDING_STEPS), ['supplier', 'client', 'invoice'])
  assert.equal(onboarding.nextWizardStep('supplier'), 'client')
  assert.equal(onboarding.nextWizardStep('client'), 'invoice')
  assert.equal(onboarding.nextWizardStep('invoice'), null)
  assert.deepEqual(['supplier', 'client', 'invoice'].map(onboarding.wizardStepNumber), [1, 2, 3])
  const wizard = read('src/components/onboarding/OnboardingWizard.tsx')
  // „Doplním později“ volá advance(), které na posledním kroku průvodce zavře (onClose)
  assert.match(wizard, /onClick=\{\(\) => advance\(step\)\}[^>]*>\{t\('later'\)\}/)
  assert.match(wizard, /if \(next\) setStep\(next\)\s*else onClose\(\)/)
  assert.match(wizard, /aria-label=\{t\('close'\)\}/)
  assert.match(wizard, /onClick=\{onClose\}/)
})

test('průvodce vidí jen nový/nedokončený účet; účet s fakturou nikdy, zavřený se nevnucuje', () => {
  const fresh = { version: 1, dismissed: false, enrolled: true, completed: false }
  assert.equal(onboarding.shouldShowWizard({ invoice: false }, fresh), true)
  assert.equal(onboarding.shouldShowWizard({ invoice: true }, fresh), false, 'stávající účet s fakturou')
  assert.equal(onboarding.shouldShowWizard({ invoice: false }, { ...fresh, dismissed: true }), false, 'zavřený průvodce')
  assert.equal(onboarding.shouldShowWizard({ invoice: false }, { ...fresh, completed: true }), false)
  // Začíná prvním nehotovým krokem: kdo má údaje i klienta, jde rovnou na fakturu.
  assert.equal(onboarding.nextOnboardingStep({ supplier: true, bank: true, client: true, invoice: false }), 'invoice')
  const guide = read('src/components/onboarding/FirstInvoiceGuide.tsx')
  assert.match(guide, /if \(verifiedScope !== scope \|\| !preference \|\| progress\.invoice\) return null/)
  assert.match(guide, /<OnboardingWizard initialStep=\{nextOnboardingStep\(progress\)\}/)
  assert.match(guide, /t\('reopen'\)/, 'zavřený průvodce jde otevřít znovu')
  const dashboard = read('src/app/[locale]/(dashboard)/dashboard/page.tsx')
  assert.match(dashboard, /<FirstInvoiceGuide scope=/)
})

test('průvodce ukládá přes existující API a ARES z aplikace, Faktík je existující portrét', () => {
  const wizard = read('src/components/onboarding/OnboardingWizard.tsx')
  assert.match(wizard, /fetch\(`\/api\/ares\?ico=\$\{encodeURIComponent\(ico\)\}`\)/)
  assert.match(wizard, /home\.registry === 'ares'/)
  assert.match(wizard, /'\/api\/sender-profiles'/)
  assert.match(wizard, /fetch\('\/api\/clients'/)
  assert.match(wizard, /\/assistant\/faktik-profile\.png/)
  assert.ok(fs.existsSync('public/assistant/faktik-profile.png'))
  // Klíče posílané do API projdou existující validací vstupu (neznámé klíče API odmítne).
  const input = read('src/lib/accountInput.ts')
  for (const key of ['name', 'ico', 'dic', 'address', 'city', 'zip', 'bank_account', 'is_default', 'country', 'email']) assert.match(input, new RegExp(`\\b${key}\\b`), key)
})

test('pochvala po první faktuře se ukáže právě jednou a jen u té první faktury', () => {
  const storage = memoryStorage()
  assert.equal(onboarding.takeFirstInvoiceCelebration(scope, uuid(1), storage), false, 'bez první faktury nic')
  onboarding.markFirstInvoiceCelebration(scope, uuid(1), storage)
  assert.equal(onboarding.takeFirstInvoiceCelebration(scope, uuid(2), storage), false, 'jiná faktura')
  assert.equal(onboarding.takeFirstInvoiceCelebration(scope, uuid(1), storage), true)
  assert.equal(onboarding.takeFirstInvoiceCelebration(scope, uuid(1), storage), false, 'podruhé už ne')
  onboarding.markFirstInvoiceCelebration(scope, uuid(3), storage)
  assert.equal(onboarding.takeFirstInvoiceCelebration(scope, uuid(3), storage), false, 'ukázaná pochvala se nepřepíše')
  assert.equal(onboarding.takeFirstInvoiceCelebration('b'.repeat(64), uuid(1), storage), false, 'jiný účet')
  const denied = { getItem() { throw Error('blocked') }, setItem() { throw Error('blocked') } }
  assert.doesNotThrow(() => onboarding.markFirstInvoiceCelebration(scope, uuid(1), denied))
  assert.equal(onboarding.takeFirstInvoiceCelebration(scope, uuid(1), denied), false)

  const form = read('src/components/invoice/InvoiceForm.tsx')
  assert.match(form, /const firstInvoice = !invoiceId && data\.isFirstInvoice === true && form\.invoice_type !== 'nabidka'/)
  assert.match(form, /if \(firstInvoice\) markFirstInvoiceCelebration\(/)
  assert.match(form, /takeFirstInvoiceCelebration\(assistantScope, invoiceId, storage\)/)
  assert.match(form, /trackProductEvent\('onboarding_completed', \{ source: 'onboarding', locale \}\)/)
  const sheet = read('src/components/onboarding/FirstInvoiceCelebration.tsx')
  for (const key of ['praise.title', 'praise.email', 'praise.pdf', 'praise.close']) assert.match(sheet, new RegExp(`t\\('${key.replace('.', '\\.')}'`), key)
  assert.match(sheet, /motion-safe:animate-\[fk-confetti/, 'konfety jen bez omezeného pohybu')
})

test('filtry: období podle data vystavení, výchozí Letos, odkaz ze stavu ukáže celé období', () => {
  const today = '2026-01-15'
  const inv = (issue_date, extra = {}) => ({ status: 'draft', invoice_type: 'faktura', issue_date, due_date: '2026-02-01', client_name: 'Novák s.r.o.', invoice_number: '2026-001', total: 100, currency: 'CZK', ...extra })
  assert.equal(filters.matchesPeriod(inv('2026-01-03'), 'month', today), true)
  assert.equal(filters.matchesPeriod(inv('2025-12-31'), 'month', today), false)
  assert.equal(filters.matchesPeriod(inv('2025-12-31'), 'lastMonth', today), true, 'leden → prosinec loni')
  assert.equal(filters.matchesPeriod(inv('2025-12-31'), 'year', today), false)
  assert.equal(filters.matchesPeriod(inv('2025-06-01'), 'lastYear', today), true)
  assert.equal(filters.matchesPeriod(inv('2019-06-01'), 'all', today), true)
  assert.equal(filters.matchesPeriod(inv('2026-10-01'), 'lastMonth', '2026-11-10'), true)
  assert.equal(filters.DEFAULT_PERIOD, 'year')
  assert.equal(filters.initialPeriod(new URLSearchParams('')), 'year')
  assert.equal(filters.initialPeriod(new URLSearchParams('filter=overdue')), 'all', 'upozornění po splatnosti musí sedět se seznamem')
  assert.equal(filters.initialPeriod(new URLSearchParams('filter=overdue&period=month')), 'month')
  assert.equal(filters.initialPeriod(new URLSearchParams('filter=hack&period=x')), 'year')
  assert.equal(filters.parseStatusFilter('nabidka'), 'nabidka')
  assert.equal(filters.parseStatusFilter('delete'), null)
  assert.equal(filters.matchesSearch(inv('2026-01-01'), '  novák '), true)
  assert.equal(filters.matchesSearch(inv('2026-01-01'), '001'), true)
  assert.equal(filters.matchesSearch(inv('2026-01-01'), 'pekárna'), false)
})

test('filtry: počty pro všechna tlačítka a součet po splatnosti po měnách', () => {
  const today = '2026-11-10'
  const row = (status, due_date, total, extra = {}) => ({ status, invoice_type: 'faktura', issue_date: '2026-10-01', due_date, client_name: 'X', invoice_number: '1', total, currency: 'CZK', ...extra })
  const rows = [
    row('draft', '2026-12-01', 100), row('draft', '2026-12-01', 50, { invoice_type: 'nabidka' }),
    row('sent', '2026-11-20', 200), row('sent', '2026-11-01', 7600), row('sent', '2026-10-20', '9900'),
    row('sent', '2026-10-01', 200, { currency: 'EUR' }), row('sent', '2026-10-01', 999, { invoice_type: 'nabidka' }),
    row('paid', '2026-10-01', 300),
  ]
  assert.deepEqual(plain(filters.countByStatus(rows, today)), { all: 8, draft: 1, sent: 1, overdue: 3, paid: 1, nabidka: 2 })
  assert.deepEqual(plain(filters.overdueTotals(rows, today)), [{ currency: 'CZK', total: 17500 }, { currency: 'EUR', total: 200 }])
  assert.deepEqual(plain(filters.STATUS_FILTERS), ['all', 'draft', 'sent', 'overdue', 'paid', 'nabidka'])
  const list = read('src/app/[locale]/(dashboard)/invoices/page.tsx')
  assert.match(list, /matchesPeriod\(inv, period, today\) && matchesSearch\(inv, search\)/)
  assert.match(list, /data-testid="period-filter"/)
  assert.match(list, /aria-pressed=\{active\}/)
  assert.match(list, /f\.key === 'overdue' && counts\.overdue > 0/, 'Po splatnosti červeně')
  assert.match(list, /t\('summary', \{ count: filtered\.length \}\)/)
  assert.doesNotMatch(list, /overflow-x-auto/, 'stavy se už neschovávají do vodorovného posouvání')
})

test('filtry: texty ve všech jazycích, stavy používají existující štítky', () => {
  const cs = JSON.parse(read('src/i18n/messages/cs.json'))
  assert.equal(new IntlMessageFormat(cs.invoiceList.summary, 'cs').format({ count: 9 }), '9 dokladů')
  assert.equal(new IntlMessageFormat(cs.invoiceList.summary, 'cs').format({ count: 3 }), '3 doklady')
  assert.equal(new IntlMessageFormat(cs.invoiceList.summary, 'cs').format({ count: 1 }), '1 doklad')
  assert.equal(cs.invoiceList.period.year, 'Letos')
  assert.equal(cs.invoiceList.filters.sent, 'Odesláno')
  assert.equal(cs.invoiceList.filters.paid, 'Zaplaceno')
  assert.equal(cs.common.status.sent, 'Odesláno', 'tlačítko i štítek faktury říkají totéž')
  const keys = obj => JSON.stringify(Object.keys(obj).sort())
  for (const file of fs.readdirSync('src/i18n/messages')) {
    const locale = file.slice(0, 2)
    const m = JSON.parse(read(path.join('src/i18n/messages', file)))
    assert.equal(keys(m.invoiceList.period), keys(cs.invoiceList.period), file)
    assert.equal(keys(m.onboarding), keys(cs.onboarding), file)
    for (const ns of ['supplier', 'client', 'invoice', 'praise', 'steps']) assert.equal(keys(m.onboarding[ns]), keys(cs.onboarding[ns]), `${file} ${ns}`)
    for (const key of ['savedButton', 'savedDraft', 'savedIssued']) assert.ok(m.invoiceForm[key], `${file} ${key}`)
    new IntlMessageFormat(m.invoiceList.summary, locale).format({ count: 2 })
    const overdue = new IntlMessageFormat(m.invoiceList.summaryOverdue, locale).format({ amount: 'X', b: chunks => `[${chunks}]` })
    assert.match(String(Array.isArray(overdue) ? overdue.join('') : overdue), /\[X\]/, file)
    new IntlMessageFormat(m.onboarding.stepOf, locale).format({ step: 1, total: 3 })
    new IntlMessageFormat(m.onboarding.praise.text, locale).format({ number: '2026-001', client: 'Novák s.r.o.' })
  }
  assert.match(read('src/i18n/scopes.ts'), /'onboarding'\] as const/)
})

test('uložení: toast až po úspěchu, dole, s číslem a klientem; tlačítko krátce „Uloženo“', () => {
  assert.equal(feedback.savedToastDetail('2026-001', 'Novák s.r.o.'), '2026-001 · Novák s.r.o.')
  assert.equal(feedback.savedToastDetail('', ' Novák s.r.o. '), 'Novák s.r.o.')
  assert.equal(feedback.savedToastDetail(null, undefined), '')
  const storage = memoryStorage()
  feedback.markJustSaved(uuid(1), storage, 1000)
  assert.equal(feedback.takeJustSaved(uuid(2), storage, 1500), false)
  assert.equal(feedback.takeJustSaved(uuid(1), storage, 1500), true)
  assert.equal(feedback.takeJustSaved(uuid(1), storage, 1600), false, 'jen jednou')
  feedback.markJustSaved(uuid(1), storage, 1000)
  assert.equal(feedback.takeJustSaved(uuid(1), storage, 60_000), false, 'starý příznak se ignoruje')
  feedback.markJustSaved('not-an-id', storage)
  assert.equal(storage.values.size, 0)

  const form = read('src/components/invoice/InvoiceForm.tsx')
  const save = form.slice(form.indexOf('async function save('), form.indexOf('async function downloadPdf'))
  const failure = save.indexOf('if (!res.ok) {')
  const success = save.indexOf('showSuccess(')
  assert.ok(failure > 0 && success > failure, 'potvrzení až za kontrolou chyby')
  assert.match(save.slice(failure, success), /return\n\s*\}/, 'chyba skončí dřív, než se ukáže potvrzení')
  assert.doesNotMatch(save.slice(save.lastIndexOf('    } catch {')), /showSuccess/, 'žádná falešná hláška při chybě')
  assert.match(save, /showSuccess\(t\(status === 'draft' \? 'savedDraft' : 'savedIssued'\), \{ detail: savedToastDetail\(.*placement: 'bottom' \}\)/)
  assert.match(form, /\{savedFlash \? t\('savedButton'\) : t\('saveDraft'\)\}/)
  assert.match(form, /!bg-emerald-50/)
  const toast = read('src/components/Toast.tsx')
  assert.match(toast, /placement\?: ToastPlacement/)
  assert.match(toast, /bottom\.map\(renderToast\)/)
  assert.match(toast, /fixed top-4 right-4/, 'ostatní toasty zůstávají nahoře')
  assert.match(read('src/components/BotcraftWidget.module.css'), /html\[data-onboarding='open'\]\) \.launcher/)
})
