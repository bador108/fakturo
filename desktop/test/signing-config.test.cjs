const test = require('node:test')
const assert = require('node:assert/strict')
const { signingOptions } = require('../scripts/signing-config.cjs')

test('Public release refuses missing, ambiguous and offline signing identities', () => {
  assert.throws(() => signingOptions({}), /No Windows code-signing identity/)
  assert.throws(() => signingOptions({ WIN_CSC_LINK: 'private.pfx', ELECTRON_BUILDER_OFFLINE: 'true' }), /timestamp/)
  assert.throws(() => signingOptions({ WIN_CSC_LINK: 'private.pfx', FAKTURO_SIGNING_ACCOUNT: 'account' }), /Choose one/)
  assert.throws(() => signingOptions({ FAKTURO_SIGNING_ACCOUNT: 'account' }), /requires/)
  assert.throws(() => signingOptions({ WIN_CSC_SHA1: 'invalid' }), /thumbprint/)
})

test('Certificate and Artifact Signing options use SHA256 and preserve external secrets', () => {
  const env = { WIN_CSC_LINK: 'private.pfx', WIN_CSC_KEY_PASSWORD: 'secret' }
  const options = signingOptions(env)
  assert.deepEqual(options, { signtoolOptions: { signingHashAlgorithms: ['sha256'] } })
  assert.equal(JSON.stringify(options).includes('secret'), false)
  assert.equal(signingOptions({ WIN_CSC_SHA1: 'ab'.repeat(20) }).signtoolOptions.certificateSha1, 'ab'.repeat(20))
  const azure = { FAKTURO_SIGNING_PUBLISHER: 'Verified Publisher', FAKTURO_SIGNING_ENDPOINT: 'https://weu.codesigning.azure.net', FAKTURO_SIGNING_ACCOUNT: 'account', FAKTURO_SIGNING_PROFILE: 'public-profile' }
  assert.equal(signingOptions(azure).azureSignOptions.certificateProfileName, 'public-profile')
  assert.equal(signingOptions(azure).azureSignOptions.fileDigest, 'SHA256')
  for (const endpoint of ['http://weu.codesigning.azure.net', 'https://user:password@weu.codesigning.azure.net']) assert.throws(() => signingOptions({ ...azure, FAKTURO_SIGNING_ENDPOINT: endpoint }), /HTTPS/)
})
