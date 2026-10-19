import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createRequire } from 'node:module'
import ts from 'typescript'

// Small Node-only compiler for operational scripts; it never loads client code or environment files.
export function assistantRuntime() {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'faktik-runtime-'))
  const require = createRequire(import.meta.url)
  function compile(source, destination) {
    fs.mkdirSync(path.dirname(destination), { recursive: true })
    const text = fs.readFileSync(source, 'utf8')
    fs.writeFileSync(destination, source.endsWith('.json') ? text : ts.transpileModule(text, {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
    }).outputText)
  }
  try {
    for (const folder of ['ai', 'assistant']) {
      for (const name of fs.readdirSync(`src/lib/${folder}`)) {
        if (!/\.(ts|json)$/.test(name)) continue
        compile(`src/lib/${folder}/${name}`, path.join(directory, folder, name.replace(/\.ts$/, '.js')))
      }
    }
    for (const name of ['pricing', 'expenseCategory', 'countries']) compile(`src/lib/${name}.ts`, path.join(directory, `${name}.js`))
  } catch (error) { fs.rmSync(directory, { recursive: true, force: true }); throw error }
  return { load: name => require(path.join(directory, name)), cleanup: () => fs.rmSync(directory, { recursive: true, force: true }) }
}
