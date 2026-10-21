const { test } = require('node:test')
const assert = require('node:assert/strict')
const { EventEmitter } = require('node:events')
const fs = require('node:fs')
const vm = require('node:vm')
const path = require('node:path')
const { sealTicket } = require('../handoff.cjs')

async function runtime({ bridgeAvailable = true } = {}) {
  const app = new EventEmitter()
  Object.assign(app, { isPackaged: true, getVersion: () => '1.1.0', requestSingleInstanceLock: () => true, whenReady: async () => {}, setAppUserModelId() {}, setAsDefaultProtocolClient() {}, quit() {} })
  const handlers = new Map(), windows = [], views = [], external = [], timers = new Map(), protocols = new Map()
  let serial = 0
  class Contents extends EventEmitter {
    constructor() { super(); this.mainFrame = { url: '' }; this.loads = []; this.sent = []; this.downloads = []; this.navigationHistory = { canGoBack: () => false }; }
    async loadURL(url) { this.loads.push(url); this.mainFrame.url = url }
    getURL() { return this.mainFrame.url }
    send(channel, value) { this.sent.push({ channel, value }) }
    setWindowOpenHandler(handler) { this.open = handler }
    downloadURL(url) { this.downloads.push(url) }
    stop() {}
    close() {}
  }
  class BrowserWindow extends EventEmitter {
    constructor(options) { super(); this.options = options; this.webContents = new Contents(); this.contentView = { addChildView() {} }; this.shown = false; windows.push(this) }
    loadURL(url) { return this.webContents.loadURL(url) }
    show() { this.shown = true }
    isDestroyed() { return false }
    getContentBounds() { return { width: 1440, height: 960 } }
    isMinimized() { return false }
    focus() {}
  }
  class WebContentsView {
    constructor(options) { this.options = options; this.webContents = new Contents(); views.push(this) }
    setVisible(visible) { this.visible = visible }
    setBackgroundColor() {}
    setBounds(bounds) { this.bounds = bounds }
  }
  const electron = { app, BrowserWindow, WebContentsView, Menu: { setApplicationMenu() {} }, ipcMain: { handle: (name, handler) => handlers.set(name, handler) }, shell: { openExternal: async value => { external.push(value) } }, session: { fromPartition: () => ({ setPermissionRequestHandler() {}, setPermissionCheckHandler() {} }) }, protocol: { registerSchemesAsPrivileged() {}, handle: (name, handler) => protocols.set(name, handler) }, net: { fetch: async url => url.startsWith('file:') ? new Response('fixture') : Response.json(bridgeAvailable ? { protocolVersion: 1 } : {}) } }
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../app.cjs'), 'utf8'), { require: name => name === 'electron' ? electron : name.startsWith('./') ? require('../' + name.slice(2)) : require(name), __dirname: path.join(__dirname, '..'), process: { env: {}, argv: ['Fakturo.exe'] }, URL, Response, Date, AbortSignal, setTimeout: callback => { const id = ++serial; timers.set(id, callback); return id }, clearTimeout: id => timers.delete(id) })
  await new Promise(resolve => setImmediate(resolve))
  const window = windows[0], view = views[0]
  const event = (shell = false) => { const sender = shell ? window.webContents : view.webContents; return { sender, senderFrame: sender.mainFrame } }
  const state = () => window.webContents.sent.at(-1)?.value
  return { app, window, view, handlers, external, event, state, timers, protocols }
}

test('The local window opens before the network and uses the existing dashboard, not an undeployed start page', async () => {
  const { window, view } = await runtime()
  assert.equal(window.shown, true)
  assert.deepEqual(window.webContents.loads, ['fakturo-ui://app/'])
  assert.deepEqual(view.webContents.loads, ['https://fakturo.online/dashboard'])
  assert.equal(view.visible, false)
  view.webContents.emit('did-finish-load')
  assert.equal(view.visible, true)
  assert.equal(view.options.webPreferences.partition, 'persist:fakturo')
  assert.equal(view.options.webPreferences.nodeIntegration, false)
  assert.equal(view.options.webPreferences.contextIsolation, true)
  assert.equal(view.options.webPreferences.sandbox, true)
})

test('Sign-in stays in the app; exports keep their session; marketing and OS protocols are contained', async () => {
  const { view, external } = await runtime()
  view.webContents.emit('will-redirect', { isMainFrame: true, preventDefault: () => assert.fail('Sign-in must work without the desktop bridge') }, 'https://fakturo.online/sign-in', false, true)
  view.webContents.emit('will-redirect', { isMainFrame: false, preventDefault: () => assert.fail('Do not block Clerk subframes') }, 'https://clerk.example.test/redirect', false, false)
  let prevented = false
  view.webContents.emit('will-navigate', { preventDefault: () => { prevented = true } }, 'https://fakturo.online/api/export/json/123')
  assert.equal(prevented, true)
  assert.deepEqual(view.webContents.downloads, ['https://fakturo.online/api/export/json/123'])
  assert.equal(view.webContents.open({ url: 'https://checkout.stripe.com/pay/test' }).action, 'deny')
  assert.deepEqual(external, ['https://checkout.stripe.com/pay/test'])
  view.webContents.open({ url: 'file:///C:/Windows/System32/cmd.exe' })
  assert.equal(external.length, 1)
})

test('An offline request presents a recoverable state, with shell controls isolated from the remote page', async () => {
  const { view, handlers, event, state } = await runtime()
  view.webContents.emit('did-fail-load', {}, -105, '', '', true)
  assert.equal(state().mode, 'offline')
  assert.equal(view.visible, false)
  assert.throws(() => handlers.get('fakturo:shell')(event(), 'reload'))
  await handlers.get('fakturo:shell')(event(true), 'reload')
  assert.equal(state().mode, 'loading')
  view.webContents.emit('did-finish-load')
  assert.equal(state().mode, 'ready')
  assert.equal(view.visible, true)
})

test('The optional browser handoff is advertised by the server and credentials are consumed once', async () => {
  const { app, view, handlers, external, event } = await runtime()
  await handlers.get('fakturo:sign-in')(event())
  const request = new URL(external[0])
  const callback = sealTicket({ state: request.searchParams.get('state'), key: request.searchParams.get('key') }, 'one-use-ticket')
  app.emit('second-instance', null, ['Fakturo.exe', callback])
  await new Promise(resolve => setImmediate(resolve))
  assert.equal(view.webContents.loads.at(-1), 'https://fakturo.online/desktop/callback')
  assert.equal(handlers.get('fakturo:consume-ticket')(event()), 'one-use-ticket')
  assert.equal(handlers.get('fakturo:consume-ticket')(event()), null)
  const fallback = await runtime({ bridgeAvailable: false })
  await fallback.handlers.get('fakturo:sign-in')(fallback.event())
  assert.equal(fallback.state().mode, 'google')
  assert.equal(fallback.external.length, 0)
})

test('The local protocol serves only known UI assets and never arbitrary files', async () => {
  const { protocols } = await runtime()
  const handler = protocols.get('fakturo-ui')
  for (const url of ['fakturo-ui://app/config.json', 'fakturo-ui://evil/', 'fakturo-ui://app/../../config.json']) assert.equal((await handler({ url, method: 'GET' })).status, 404)
  assert.equal((await handler({ url: 'fakturo-ui://app/', method: 'POST' })).status, 404)
  const response = await handler({ url: 'fakturo-ui://app/', method: 'GET' })
  assert.equal(response.headers.get('content-type'), 'text/html')
})
