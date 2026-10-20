import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import ts from 'typescript'

// Compile only the server's pure modules to a disposable directory; no Next server or keys required.
const build = fs.mkdtempSync(path.join(os.tmpdir(), 'faktik-tests-'))
try {
  for (const dir of ['assistant','ai']) {
    fs.mkdirSync(path.join(build, dir), { recursive: true })
    for (const name of fs.readdirSync(`src/lib/${dir}`)) {
      const source = `src/lib/${dir}/${name}`
      if (name.endsWith('.json')) fs.copyFileSync(source, path.join(build,dir,name))
      if (!name.endsWith('.ts')) continue
      fs.writeFileSync(path.join(build,dir,name.replace(/\.ts$/,'.js')), ts.transpileModule(fs.readFileSync(source,'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true } }).outputText)
    }
  }
  for (const name of ['expenseCategory','pricing','countries']) fs.writeFileSync(path.join(build,`${name}.js`), ts.transpileModule(fs.readFileSync(`src/lib/${name}.ts`,'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText)
  const result = spawnSync(process.execPath, ['--test','tests/assistant.test.mjs','tests/nvidia-models.test.mjs','tests/ai-diagnostics-access.test.mjs','tests/assistant-tasks.test.mjs','tests/assistant-account-pagination.test.mjs','tests/assistant-session.test.mjs','tests/assistant-invoice-workflow.test.mjs','tests/assistant-client-list.test.mjs','tests/assistant-invoice-intake.test.mjs','tests/assistant-provider-contract.test.mjs','tests/assistant-chat-memory.test.mjs','tests/assistant-progressive.test.mjs','tests/assistant-financial-summary.test.mjs','tests/assistant-financial-help.test.mjs','tests/assistant-feature-help.test.mjs'], { stdio: 'inherit', env: { ...process.env, FAKTIK_TEST_BUILD: build } })
  process.exitCode = result.status ?? 1
} finally { fs.rmSync(build, { recursive: true, force: true }) }
