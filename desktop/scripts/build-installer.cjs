const { build, Platform, Arch } = require('electron-builder')
const path = require('node:path')
const fs = require('node:fs')
const crypto = require('node:crypto')
const { compileInstaller } = require('./compile-installer.cjs')
const { signingOptions } = require('./signing-config.cjs')
const { verifySignatures } = require('./verify-signatures.cjs')
const root = path.resolve(__dirname, '..')
const { version } = require('../package.json')
const signed = !process.argv.includes('--unsigned')
const releaseDir = path.join(root, 'release', ...(signed ? [] : ['unsigned']))
const output = path.join(releaseDir, `FAKTURO-Desktop-Setup-${version}.exe`)
let built = false, appOutDir

async function main() {
  if (process.argv.includes('--signed') && !signed) throw Error('Choose either a signed release or an unsigned local preview.')
  const win = signed ? signingOptions() : { signExecutable: false }
  await build({ projectDir: root, targets: Platform.WINDOWS.createTarget('nsis', Arch.x64), publish: 'never', config: {
    directories: { output: releaseDir }, forceCodeSigning: signed, win,
    afterPack: context => { appOutDir = context.appOutDir },
    artifactBuildCompleted: async event => {
      if (!event.file.endsWith(`Fakturo-Payload-${version}.exe`)) return
      compileInstaller({ root, payload: event.file, output })
      if (signed) {
        await event.packager.signIf(output)
        await verifySignatures([output, event.file, path.join(appOutDir, 'Fakturo.exe')])
      }
      const hash = crypto.createHash('sha256').update(fs.readFileSync(output)).digest('hex')
      fs.writeFileSync(`${output}.sha256`, `${hash}  ${path.basename(output)}\n`)
      built = true
      console.log(`${signed ? 'Signed release' : 'UNSIGNED LOCAL PREVIEW (not for public distribution)'} ready: ${output}`)
    },
  } })
  if (!built) throw Error('FAKTURO Desktop installer was not generated')
}
main().catch(error => { console.error(error.message); process.exitCode = 1 })
