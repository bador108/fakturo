const { app, BrowserWindow, WebContentsView, Menu, ipcMain, shell, session, protocol, net } = require('electron')
const path = require('node:path')
const { pathToFileURL } = require('node:url')
const { startConnection, openTicket } = require('./handoff.cjs')
const { barePath, isAppUrl, isSignInUrl, isDownloadUrl, externalUrl } = require('./navigation.cjs')
const config = require('./config.json')

const origin = new URL((!app.isPackaged && process.env.FAKTURO_DESKTOP_ORIGIN) || config.origin).origin
if (!origin.startsWith('https://') && !(!app.isPackaged && /^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(origin))) throw Error('HTTPS origin required')
const SHELL = 'fakturo-ui://app/'
const HEADER = 52
protocol.registerSchemesAsPrivileged([{ scheme: 'fakturo-ui', privileges: { standard: true, secure: true, supportFetchAPI: true } }])
let window, view, state = { mode: 'loading', canGoBack: false, page: 'app', version: app.getVersion() }
let connection, pendingTicket, connectionUrl, loadTimer, lastAllowed = `${origin}/dashboard`, failed = false, closing = false

const allowed = url => isAppUrl(url, origin) || isSignInUrl(url, origin)
function update(changes) {
  state = { ...state, ...changes }
  if (!window || window.isDestroyed()) return
  if (view) view.setVisible(state.mode === 'ready')
  window.webContents.send('fakturo:state', state)
}
function position() {
  if (!view || !window) return
  const { width, height } = window.getContentBounds()
  view.setBounds({ x: 0, y: HEADER, width, height: Math.max(0, height - HEADER) })
}
async function load(url = `${origin}/dashboard`) {
  if (!view || closing || !allowed(url)) return
  clearTimeout(loadTimer)
  failed = false
  update({ mode: 'loading' })
  loadTimer = setTimeout(() => { failed = true; view.webContents.stop(); update({ mode: 'offline' }) }, 30_000)
  try { await view.webContents.loadURL(url) }
  catch { if (!closing && !failed) { failed = true; clearTimeout(loadTimer); update({ mode: 'offline' }) } }
}
function openExternal(url) {
  const safe = externalUrl(url)
  if (safe) void shell.openExternal(safe).catch(() => update({ mode: 'offline' }))
}
function trusted(event, shellOnly = false) {
  const contents = shellOnly ? window?.webContents : view?.webContents
  return contents && event.sender === contents && event.senderFrame === contents.mainFrame &&
    (shellOnly ? event.senderFrame.url === SHELL : allowed(event.senderFrame.url))
}
async function browserSignIn() {
  try {
    const response = await net.fetch(`${origin}/api/desktop/status`, { signal: AbortSignal.timeout(8000) })
    const status = response.ok && response.headers.get('content-type')?.includes('application/json') ? await response.json() : null
    if (status?.protocolVersion !== 1) { update({ mode: 'google' }); return }
    connection = startConnection()
    pendingTicket = undefined
    const url = new URL('/desktop/connect', origin)
    url.searchParams.set('state', connection.state)
    url.searchParams.set('key', connection.key)
    connectionUrl = url.href
    await shell.openExternal(connectionUrl)
    update({ mode: 'connecting' })
  } catch { update({ mode: 'google' }) }
}
async function callback(value) {
  if (!connection || !value) return
  try {
    pendingTicket = openTicket(connection, value)
    connection = undefined
    await load(`${origin}/desktop/callback`)
  } catch { update({ mode: 'google' }) }
}
function registerShell() {
  const files = { '/': ['shell/index.html', 'text/html'], '/style.css': ['shell/style.css', 'text/css'], '/shell.js': ['shell/shell.js', 'application/javascript'], '/icon.png': ['assets/icon.png', 'image/png'], '/font.woff': ['assets/font.woff', 'font/woff'] }
  protocol.handle('fakturo-ui', async request => {
    const url = new URL(request.url)
    const file = url.host === 'app' && files[url.pathname]
    if (!file || request.method !== 'GET') return new Response('Not found', { status: 404 })
    const response = await net.fetch(pathToFileURL(path.join(__dirname, file[0])).href)
    return new Response(response.body, { headers: { 'Content-Type': file[1], 'X-Content-Type-Options': 'nosniff' } })
  })
}
function createWindow() {
  window = new BrowserWindow({
    width: 1440, height: 960, minWidth: 960, minHeight: 680, title: 'Fakturo', show: false,
    backgroundColor: '#fffcf6', icon: path.join(__dirname, 'assets/icon.png'),
    titleBarStyle: 'hidden', titleBarOverlay: { color: '#fffcf6', symbolColor: '#293b2c', height: HEADER - 1 },
    webPreferences: { preload: path.join(__dirname, 'shell-preload.cjs'), nodeIntegration: false, contextIsolation: true, sandbox: true, devTools: !app.isPackaged },
  })
  window.on('resize', position)
  window.on('close', () => { closing = true; clearTimeout(loadTimer); view?.webContents.close() })
  window.on('closed', () => { window = undefined; view = undefined })
  window.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
  window.webContents.on('will-navigate', event => event.preventDefault())
  view = new WebContentsView({ webPreferences: {
    preload: path.join(__dirname, 'preload.cjs'), partition: 'persist:fakturo',
    nodeIntegration: false, contextIsolation: true, sandbox: true, webSecurity: true,
    allowRunningInsecureContent: false, webviewTag: false, devTools: !app.isPackaged,
  } })
  view.setBackgroundColor('#fffcf6')
  window.contentView.addChildView(view)
  view.setVisible(false)
  position()
  const contents = view.webContents
  contents.on('will-attach-webview', event => event.preventDefault())
  const navigate = (event, url) => {
    if (allowed(url)) return
    event.preventDefault()
    if (isDownloadUrl(url, origin)) contents.downloadURL(url)
    else if (/^https:\/\/(accounts\.google\.com|clerk\.fakturo\.online)\//.test(url)) void browserSignIn()
    else openExternal(url)
  }
  contents.on('will-navigate', navigate)
  contents.on('will-redirect', (event, url, _inPlace, isMainFrame) => { if (event.isMainFrame ?? isMainFrame) navigate(event, url) })
  contents.on('did-navigate-in-page', (_event, url, isMainFrame) => {
    if (!isMainFrame) return
    if (allowed(url)) { lastAllowed = url; refreshStatus(url); return }
    void load(lastAllowed)
    openExternal(url)
  })
  contents.on('did-navigate', (_event, url, statusCode) => {
    if (statusCode >= 400) { failed = true; clearTimeout(loadTimer); update({ mode: 'offline' }); return }
    if (allowed(url)) lastAllowed = url
  })
  contents.on('did-finish-load', () => {
    clearTimeout(loadTimer)
    if (!failed && !closing) { refreshStatus(contents.getURL()); update({ mode: 'ready' }) }
  })
  contents.on('did-fail-load', (_event, code, _description, _url, isMainFrame) => {
    if (!isMainFrame || code === -3 || closing) return
    failed = true
    clearTimeout(loadTimer)
    update({ mode: 'offline' })
  })
  contents.on('render-process-gone', () => { if (!closing) update({ mode: 'offline' }) })
  contents.setWindowOpenHandler(({ url }) => {
    if (isDownloadUrl(url, origin)) contents.downloadURL(url)
    else if (allowed(url)) void load(url)
    else openExternal(url)
    return { action: 'deny' }
  })
  // A hidden WebContentsView can delay ready-to-show indefinitely. Show the
  // locally loaded shell explicitly; network requests never block the window.
  void window.loadURL(SHELL).then(() => { window.show(); return load() })
}
function refreshStatus(url) {
  update({ canGoBack: view.webContents.navigationHistory.canGoBack(), page: isSignInUrl(url, origin) ? 'auth' : 'app' })
}

if (!app.requestSingleInstanceLock()) app.quit()
else {
  app.setAppUserModelId('online.fakturo.desktop')
  app.on('second-instance', (_event, argv) => {
    if (!window) return
    if (window.isMinimized()) window.restore()
    window.show(); window.focus()
    void callback(argv.find(value => value.startsWith('fakturo://')))
  })
  app.whenReady().then(() => {
    if (app.isPackaged) app.setAsDefaultProtocolClient('fakturo')
    Menu.setApplicationMenu(null)
    registerShell()
    const persistent = session.fromPartition('persist:fakturo')
    persistent.setPermissionRequestHandler((_contents, _permission, answer) => answer(false))
    persistent.setPermissionCheckHandler(() => false)
    ipcMain.handle('fakturo:sign-in', event => { if (!trusted(event)) throw Error('Untrusted sender'); return browserSignIn() })
    ipcMain.handle('fakturo:consume-ticket', event => {
      if (!trusted(event) || barePath(new URL(event.senderFrame.url).pathname) !== '/desktop/callback') throw Error('Untrusted sender')
      const ticket = pendingTicket; pendingTicket = undefined
      return ticket && ticket.expiresAt > Date.now() ? ticket.ticket : null
    })
    ipcMain.handle('fakturo:shell', (event, action) => {
      if (!trusted(event, true)) throw Error('Untrusted sender')
      if (action === 'ready') update({})
      else if (action === 'reload') return load(lastAllowed)
      else if (action === 'email') return load(`${origin}/sign-in`)
      else if (action === 'reopen-login' && connection && Date.now() < connection.expiresAt) return shell.openExternal(connectionUrl)
      else if (action === 'browser') openExternal(`${origin}/dashboard`)
      else if (action === 'back' && view.webContents.navigationHistory.canGoBack()) view.webContents.navigationHistory.goBack()
    })
    createWindow()
  })
  app.on('window-all-closed', () => app.quit())
  app.on('before-quit', () => { closing = true; clearTimeout(loadTimer); connection = undefined; pendingTicket = undefined })
}
