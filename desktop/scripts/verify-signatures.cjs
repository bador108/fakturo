const { spawn } = require('node:child_process')
const path = require('node:path')

// File names travel as base64-encoded JSON on stdin. They are never interpolated
// into PowerShell source or interpreted as wildcard expressions.
const INSPECT_SCRIPT = `
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
[Console]::OutputEncoding = New-Object System.Text.UTF8Encoding($false)
$encodedPaths = [Console]::In.ReadToEnd()
$json = [Text.Encoding]::UTF8.GetString([Convert]::FromBase64String($encodedPaths))
$paths = ConvertFrom-Json -InputObject $json
$reports = @(
  foreach ($file in $paths) {
    $resolved = (Resolve-Path -LiteralPath $file -ErrorAction Stop).ProviderPath
    if (-not [IO.File]::Exists($resolved)) { throw 'Signature target must be a file.' }
    $signature = Get-AuthenticodeSignature -LiteralPath $resolved -ErrorAction Stop
    $signer = $signature.SignerCertificate
    $timestamp = $signature.TimeStamperCertificate
    [pscustomobject]@{
      path = $resolved
      status = [string]$signature.Status
      signerSubject = $(if ($null -ne $signer) { $signer.Subject } else { $null })
      signerThumbprint = $(if ($null -ne $signer) { $signer.Thumbprint } else { $null })
      timestampSubject = $(if ($null -ne $timestamp) { $timestamp.Subject } else { $null })
      timestampThumbprint = $(if ($null -ne $timestamp) { $timestamp.Thumbprint } else { $null })
    }
  }
)
ConvertTo-Json -InputObject $reports -Depth 3 -Compress
`

function validateSignatureReports(reports, expectedCount) {
  if (!Array.isArray(reports) || reports.length === 0 || (expectedCount != null && reports.length !== expectedCount)) {
    throw new Error('Windows did not return a signature report for every release file.')
  }
  let publisher
  for (const report of reports) {
    const label = typeof report?.path === 'string' ? path.basename(report.path) : 'Release file'
    if (report?.status !== 'Valid') {
      throw new Error(`${label}: Authenticode signature is ${report?.status || 'missing'}; a valid trusted signature is required.`)
    }
    if (typeof report.signerSubject !== 'string' || !report.signerSubject.trim() || !/^[a-f\d]{40}$/i.test(report.signerThumbprint || '')) {
      throw new Error(`${label}: signing publisher certificate is missing.`)
    }
    if (typeof report.timestampSubject !== 'string' || !report.timestampSubject.trim() || !/^[a-f\d]{40}$/i.test(report.timestampThumbprint || '')) {
      throw new Error(`${label}: trusted timestamp is missing.`)
    }
    if (publisher && publisher !== report.signerSubject) {
      throw new Error(`${label}: release files were signed by different publishers.`)
    }
    publisher = report.signerSubject
  }
  // Windows validates the timestamp and certificate chain. Do not reject a
  // correctly timestamped signature merely because its leaf certificate has
  // since expired (Artifact Signing certificates are intentionally short lived).
  // Compare the verified publisher, not the leaf thumbprint: Artifact Signing
  // renews certificates daily, potentially during one release build.
  return reports
}

async function verifySignatures(files) {
  if (process.platform !== 'win32') throw new Error('Authenticode verification requires Windows.')
  if (!Array.isArray(files) || !files.length || files.some(file => typeof file !== 'string' || !file.trim() || file.includes('\0'))) {
    throw new Error('Provide the explicit paths of all release files to verify.')
  }
  const resolvedFiles = files.map(file => path.resolve(file))
  const encodedCommand = Buffer.from(INSPECT_SCRIPT, 'utf16le').toString('base64')
  const input = Buffer.from(JSON.stringify(resolvedFiles), 'utf8').toString('base64')
  // A parent PowerShell 7 session can export its own incompatible module path
  // through Node. Let Windows PowerShell discover its built-in modules instead.
  const childEnv = { ...process.env }
  for (const key of Object.keys(childEnv)) {
    if (key.toLowerCase() === 'psmodulepath') delete childEnv[key]
  }
  const output = await new Promise((resolve, reject) => {
    const child = spawn('powershell.exe', ['-NoLogo', '-NoProfile', '-NonInteractive', '-EncodedCommand', encodedCommand], {
      windowsHide: true,
      stdio: ['pipe', 'pipe', 'pipe'],
      shell: false,
      env: childEnv,
    })
    let stdout = ''
    let stderr = ''
    let failed = false
    const fail = error => {
      if (failed) return
      failed = true
      clearTimeout(timer)
      child.kill()
      reject(error)
    }
    const timer = setTimeout(() => fail(new Error('Windows signature verification timed out.')), 60000)
    timer.unref()
    child.stdout.setEncoding('utf8')
    child.stderr.setEncoding('utf8')
    child.stdout.on('data', value => {
      stdout += value
      if (stdout.length > 1024 * 1024) fail(new Error('Windows signature report exceeded its size limit.'))
    })
    child.stderr.on('data', value => {
      stderr += value
      if (stderr.length > 1024 * 1024) fail(new Error('Windows signature diagnostic exceeded its size limit.'))
    })
    child.on('error', fail)
    child.stdin.on('error', fail)
    child.on('close', code => {
      clearTimeout(timer)
      if (failed) return
      if (code !== 0) {
        reject(new Error(`Windows signature inspection failed (exit ${code}).${stderr.trim() ? ` ${stderr.trim().slice(0, 1000)}` : ''}`))
        return
      }
      resolve(stdout.replace(/^\uFEFF/, '').trim())
    })
    child.stdin.end(input)
  })
  let reports
  try { reports = JSON.parse(output) } catch { throw new Error('Windows returned an unreadable signature report.') }
  return validateSignatureReports(reports, resolvedFiles.length)
}

module.exports = { verifySignatures, validateSignatureReports }

if (require.main === module) {
  verifySignatures(process.argv.slice(2)).then(reports => {
    console.log(`Verified ${reports.length} timestamped release signatures from ${reports[0].signerSubject}.`)
  }).catch(error => {
    console.error(error.message)
    process.exitCode = 1
  })
}
