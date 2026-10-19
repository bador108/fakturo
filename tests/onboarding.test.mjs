import test, { after } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createRequire } from 'node:module'
import ts from 'typescript'

const build = fs.mkdtempSync(path.join(os.tmpdir(), 'fakturo-onboarding-'))
after(() => fs.rmSync(build, { recursive: true, force: true }))
for (const name of ['onboarding', 'onboarding-copy']) {
  fs.writeFileSync(path.join(build, `${name}.cjs`), ts.transpileModule(fs.readFileSync(`src/lib/${name}.ts`, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText)
}
const require = createRequire(import.meta.url)
const { nextOnboardingStep, supplierOnboardingProgress, readOnboardingPreference, writeOnboardingPreference, onboardingStepFromEvent } = require(path.join(build, 'onboarding.cjs'))
const { onboardingCopy } = require(path.join(build, 'onboarding-copy.cjs'))

test('An actual usable supplier profile and bank precede client/invoice onboarding', () => {
  const empty = supplierOnboardingProgress(null)
  assert.deepEqual(empty, { supplier: false, bank: false })
  assert.equal(nextOnboardingStep({ ...empty, client: false, invoice: false }), 'supplier')
  const profile = { name: 'Example', address: 'Street 1', city: 'Brno', zip: '60200', iban: 'CZ6508000000192000145399' }
  assert.deepEqual(supplierOnboardingProgress(profile), { supplier: true, bank: true })
  assert.deepEqual(supplierOnboardingProgress({ ...profile, city: ' ', iban: '' }), { supplier: false, bank: false })
  assert.equal(nextOnboardingStep({ ...supplierOnboardingProgress(profile), client: false, invoice: false }), 'client')
  assert.equal(nextOnboardingStep({ ...supplierOnboardingProgress(profile), client: true, invoice: false }), 'invoice')
})

test('Guide dismissal and completion are scoped to the verified account, with storage failures non-fatal', () => {
  const values = new Map()
  const storage = { getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value) }
  const a = 'a'.repeat(64), b = 'b'.repeat(64)
  writeOnboardingPreference(a, { version: 1, dismissed: true, enrolled: true, completed: false }, storage)
  assert.equal(readOnboardingPreference(a, storage).dismissed, true)
  assert.deepEqual(readOnboardingPreference(b, storage), { version: 1, dismissed: false, enrolled: false, completed: false })
  assert.equal(JSON.stringify([...values]).includes('Example'), false)
  writeOnboardingPreference(a, { version: 1, dismissed: true, enrolled: true, completed: true }, storage)
  assert.equal(readOnboardingPreference(a, storage).completed, true)
  const denied = { getItem() { throw Error('Storage disabled') }, setItem() { throw Error('Storage disabled') } }
  assert.doesNotThrow(() => writeOnboardingPreference(a, readOnboardingPreference(a, denied), denied))
  assert.equal(readOnboardingPreference(a, null).dismissed, false)
  assert.equal(readOnboardingPreference('user_raw_id', storage).enrolled, false)
  storage.setItem(`fakturo:onboarding:v1:${a}`, JSON.stringify({ version: 42, enrolled: true }))
  assert.equal(readOnboardingPreference(a, storage).enrolled, false)
})

test('Chat bridge accepts only known guide intents and provides deterministic questions in ten languages', () => {
  for (const step of ['supplier', 'client', 'invoice']) assert.equal(onboardingStepFromEvent({ step }), step)
  for (const invalid of [null, 'invoice', {}, { step: 'execute_sql' }, { step: { operation: 'create_invoice' } }, { step: 'delete_invoice' }]) assert.equal(onboardingStepFromEvent(invalid), null)
  const recipientQuestions = new Set()
  for (const locale of ['cs', 'en', 'de', 'fr', 'es', 'it', 'pl', 'nl', 'pt', 'sk']) {
    const copy = onboardingCopy(locale)
    for (const field of ['title', 'hide', 'show', 'help', 'supplierAction']) assert(copy[field].length > 0, `${locale}/${field}`)
    for (const step of ['supplier', 'client', 'invoice']) assert(copy.guide[step].length > 30, `${locale}/${step}`)
    recipientQuestions.add(copy.guide.invoice)
  }
  assert.equal(recipientQuestions.size, 10)
})
