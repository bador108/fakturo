const fs = require('node:fs')
const path = require('node:path')
const crypto = require('node:crypto')
const { execFileSync } = require('node:child_process')

function compileInstaller({ root, payload, output }) {
  const { version } = require(path.join(root, 'package.json'))
  const framework = path.join(process.env.WINDIR || 'C:\\Windows', 'Microsoft.NET', 'Framework64', 'v4.0.30319')
  const csc = path.join(framework, 'csc.exe')
  if (!fs.existsSync(csc)) throw Error('Windows .NET Framework C# compiler is required to build the installer')
  const generated = path.join(root, 'release', 'installer-source')
  fs.mkdirSync(generated, { recursive: true })
  const checksum = payload ? crypto.createHash('sha256').update(fs.readFileSync(payload)).digest('hex') : 'preview'
  for (const name of ['Installer.cs', 'Installer.xaml']) fs.writeFileSync(path.join(generated, name), fs.readFileSync(path.join(root, 'installer', name), 'utf8').replaceAll('__VERSION__', version).replaceAll('__PAYLOAD_SHA256__', checksum))
  execFileSync(csc, [
    '/nologo', '/target:winexe', '/platform:x64', '/optimize+', `/out:${output}`,
    `/win32manifest:${path.join(root, 'installer/app.manifest')}`, `/win32icon:${path.join(root, 'assets/icon.ico')}`,
    `/reference:${path.join(framework, 'WPF/PresentationFramework.dll')}`, `/reference:${path.join(framework, 'WPF/PresentationCore.dll')}`, `/reference:${path.join(framework, 'WPF/WindowsBase.dll')}`, '/reference:System.Xaml.dll',
    `/resource:${path.join(generated, 'Installer.xaml')},Fakturo.Layout`, `/resource:${path.join(root, 'assets/icon.png')},Fakturo.Icon`,
    ...(payload ? [`/resource:${payload},Fakturo.Payload`] : []), path.join(generated, 'Installer.cs'),
  ], { stdio: 'inherit', windowsHide: true })
  return output
}
module.exports = { compileInstaller }
