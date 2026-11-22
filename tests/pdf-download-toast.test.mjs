import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { createRequire } from 'node:module'
import ts from 'typescript'

const require = createRequire(import.meta.url)

test('a later successful PDF download drops the previous error toast', () => {
  const filename = path.resolve('src/components/Toast.tsx')
  const source = ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.React, esModuleInterop: true },
  }).outputText
  const module = { exports: {} }
  vm.runInNewContext(source, {
    module, exports: module.exports, console,
    require: name => {
      if (name === 'react' || name === 'react/jsx-runtime') return require('react')
      if (name.startsWith('lucide-react')) return new Proxy({}, { get: () => () => null })
      return require(name)
    },
  }, { filename })
  const { withoutKind } = module.exports
  const toasts = [
    { id: 1, kind: 'error', message: 'Nepodařilo se vygenerovat PDF', placement: 'top' },
    { id: 2, kind: 'success', message: 'Uloženo', placement: 'bottom' },
  ]
  assert.deepEqual(withoutKind(toasts, 'error').map(t => t.kind), ['success'])
  assert.equal(withoutKind(toasts, 'error')[0].message, 'Uloženo')
  const generator = fs.readFileSync('src/components/generator/InvoiceGenerator.tsx', 'utf8')
  assert.match(generator, /clearKind\('error'\)/)
  assert.match(generator, /async function downloadPdf[\s\S]*clearKind\('error'\)/)
})
