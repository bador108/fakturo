const test = require('node:test')
const assert = require('node:assert/strict')
const { validateSignatureReports } = require('../scripts/verify-signatures.cjs')

function validReport(overrides = {}) {
  return {
    path: 'FAKTURO-Desktop-Setup.exe',
    status: 'Valid',
    signerSubject: 'CN=Example Publisher, O=Example Publisher, C=CZ',
    signerThumbprint: 'a'.repeat(40),
    timestampSubject: 'CN=Trusted Timestamp Authority',
    timestampThumbprint: 'b'.repeat(40),
    ...overrides,
  }
}

test('release verification requires all files to have valid Authenticode signatures', () => {
  for (const status of ['NotSigned', 'HashMismatch', 'NotTrusted', 'UnknownError']) {
    assert.throws(() => validateSignatureReports([validReport({ status })], 1), /valid trusted signature is required/)
  }
  assert.throws(() => validateSignatureReports([], 3), /every release file/)
  assert.throws(() => validateSignatureReports([validReport()], 3), /every release file/)
})

test('release verification requires an identified publisher and timestamp', () => {
  assert.throws(() => validateSignatureReports([validReport({ signerSubject: null })]), /publisher certificate is missing/)
  assert.throws(() => validateSignatureReports([validReport({ signerThumbprint: '' })]), /publisher certificate is missing/)
  assert.throws(() => validateSignatureReports([validReport({ timestampThumbprint: null, timestampSubject: null })]), /timestamp is missing/)
})

test('one release cannot mix publisher identities', () => {
  assert.throws(() => validateSignatureReports([validReport(), validReport({ signerSubject: 'CN=Another Publisher' })]), /different publishers/)
})

test('a trusted publisher may rotate its valid timestamped signing certificate during a build', () => {
  const reports = [validReport(), validReport({ signerThumbprint: 'c'.repeat(40) })]
  assert.equal(validateSignatureReports(reports, 2), reports)
})

test('valid timestamped signatures accept certificate expiration and case-insensitive thumbprints', () => {
  const reports = [validReport({ signerNotAfter: '2001-01-01T00:00:00Z' }), validReport({ signerThumbprint: 'A'.repeat(40) })]
  assert.equal(validateSignatureReports(reports, 2), reports)
})
