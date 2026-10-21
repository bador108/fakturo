// One-use Clerk ticket, encrypted for the running app. A different application
// registering fakturo:// cannot redeem an intercepted callback without its key.
const { createECDH, randomBytes, hkdfSync, createCipheriv, createDecipheriv, timingSafeEqual } = require('node:crypto')

const STATE = /^[A-Za-z0-9_-]{43}$/
const KEY = /^B[A-Za-z0-9_-]{86}$/
const CONNECTION_MS = 5 * 60_000
const TICKET_MS = 90_000

function validConnection(value) {
  if (!value || typeof value !== 'object' || !STATE.test(value.state) || !KEY.test(value.key)) return false
  try {
    const ecdh = createECDH('prime256v1')
    ecdh.generateKeys()
    ecdh.computeSecret(Buffer.from(value.key, 'base64url'))
    return true
  } catch { return false }
}

function startConnection(now = Date.now()) {
  const ecdh = createECDH('prime256v1')
  ecdh.generateKeys()
  return { ecdh, state: randomBytes(32).toString('base64url'), key: ecdh.getPublicKey().toString('base64url'), expiresAt: now + CONNECTION_MS }
}

function encryptionKey(ecdh, publicKey, state) {
  return hkdfSync('sha256', ecdh.computeSecret(Buffer.from(publicKey, 'base64url')), Buffer.from(state), Buffer.from('fakturo-desktop-v1'), 32)
}

function sealTicket(connection, ticket, now = Date.now()) {
  if (!validConnection(connection) || typeof ticket !== 'string' || !ticket || ticket.length > 16_384) throw Error('Invalid handoff')
  const server = createECDH('prime256v1')
  server.generateKeys()
  const iv = randomBytes(12)
  const expiresAt = now + TICKET_MS
  const cipher = createCipheriv('aes-256-gcm', encryptionKey(server, connection.key, connection.state), iv)
  cipher.setAAD(Buffer.from(`${connection.state}:${expiresAt}`))
  const data = Buffer.concat([cipher.update(ticket, 'utf8'), cipher.final()])
  const packet = Buffer.from(JSON.stringify({ key: server.getPublicKey().toString('base64url'), iv: iv.toString('base64url'), data: data.toString('base64url'), tag: cipher.getAuthTag().toString('base64url'), expiresAt })).toString('base64url')
  return `fakturo://auth?state=${connection.state}&packet=${packet}`
}

function openTicket(connection, callback, now = Date.now()) {
  if (!connection || now > connection.expiresAt || typeof callback !== 'string' || callback.length > 32_000) throw Error('Expired handoff')
  const url = new URL(callback)
  const state = url.searchParams.get('state') ?? ''
  if (url.protocol !== 'fakturo:' || url.hostname !== 'auth' || url.username || url.password || url.port || (url.pathname && url.pathname !== '/') || url.hash || [...url.searchParams.keys()].sort().join(',') !== 'packet,state' || !STATE.test(state) || !timingSafeEqual(Buffer.from(state), Buffer.from(connection.state))) throw Error('Invalid callback')
  const packet = JSON.parse(Buffer.from(url.searchParams.get('packet') ?? '', 'base64url').toString('utf8'))
  if (!validConnection({ state, key: packet.key }) || !Number.isSafeInteger(packet.expiresAt) || packet.expiresAt < now || packet.expiresAt > now + TICKET_MS || typeof packet.data !== 'string' || packet.data.length > 24_000) throw Error('Invalid packet')
  const iv = Buffer.from(packet.iv, 'base64url'), tag = Buffer.from(packet.tag, 'base64url')
  if (iv.length !== 12 || tag.length !== 16) throw Error('Invalid packet')
  const decipher = createDecipheriv('aes-256-gcm', encryptionKey(connection.ecdh, packet.key, state), iv)
  decipher.setAAD(Buffer.from(`${state}:${packet.expiresAt}`))
  decipher.setAuthTag(tag)
  const ticket = Buffer.concat([decipher.update(Buffer.from(packet.data, 'base64url')), decipher.final()]).toString('utf8')
  if (!ticket) throw Error('Empty ticket')
  return { ticket, expiresAt: packet.expiresAt }
}

module.exports = { startConnection, validConnection, sealTicket, openTicket }
