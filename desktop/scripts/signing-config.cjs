// Signing identities belong to the publisher; never put credentials in package.json.
function signingOptions(env = process.env) {
  if (env.ELECTRON_BUILDER_OFFLINE === 'true') throw Error('Release signing requires an online timestamp server. Disable ELECTRON_BUILDER_OFFLINE.')
  const azureKeys = ['FAKTURO_SIGNING_PUBLISHER', 'FAKTURO_SIGNING_ENDPOINT', 'FAKTURO_SIGNING_ACCOUNT', 'FAKTURO_SIGNING_PROFILE']
  const hasAzure = azureKeys.some(name => !!env[name])
  const hasCertificate = !!(env.WIN_CSC_LINK || env.CSC_LINK || env.WIN_CSC_SHA1)
  if (hasAzure && hasCertificate) throw Error('Choose one signing provider: a certificate or Microsoft Artifact Signing.')
  if (hasAzure) {
    if (!azureKeys.every(name => !!env[name]?.trim())) throw Error('Microsoft Artifact Signing requires FAKTURO_SIGNING_PUBLISHER, FAKTURO_SIGNING_ENDPOINT, FAKTURO_SIGNING_ACCOUNT and FAKTURO_SIGNING_PROFILE.')
    const endpoint = new URL(env.FAKTURO_SIGNING_ENDPOINT)
    if (endpoint.protocol !== 'https:' || endpoint.username || endpoint.password) throw Error('The signing endpoint must use HTTPS without embedded credentials.')
    return { azureSignOptions: {
      publisherName: env.FAKTURO_SIGNING_PUBLISHER.trim(), endpoint: endpoint.href,
      codeSigningAccountName: env.FAKTURO_SIGNING_ACCOUNT.trim(), certificateProfileName: env.FAKTURO_SIGNING_PROFILE.trim(),
      fileDigest: 'SHA256', timestampDigest: 'SHA256',
    } }
  }
  if (!hasCertificate) throw Error('No Windows code-signing identity configured. Use a trusted code-signing certificate (WIN_CSC_LINK or WIN_CSC_SHA1) or Microsoft Artifact Signing. For a local unsigned preview only, run npm run desktop:build:unsigned.')
  const thumbprint = env.WIN_CSC_SHA1?.replace(/\s/g, '')
  if (thumbprint && !/^[a-f0-9]{40}$/i.test(thumbprint)) throw Error('WIN_CSC_SHA1 must be the 40-character certificate thumbprint from the Windows certificate store.')
  return { signtoolOptions: { signingHashAlgorithms: ['sha256'], ...(thumbprint && { certificateSha1: thumbprint }) } }
}

module.exports = { signingOptions }
