const bridge = window.fakturoShell
const actions = { back: 'back', reload: 'reload', retry: 'reload', browser: 'browser', 'email-login': 'email', 'google-browser': 'browser', 'reopen-login': 'reopen-login', 'connecting-email': 'email' }
for (const [id, action] of Object.entries(actions)) document.getElementById(id).addEventListener('click', () => bridge.command(action))
bridge.onState(state => {
  for (const mode of ['loading', 'offline', 'google', 'connecting']) document.getElementById(mode).hidden = state.mode !== mode
  document.getElementById('back').disabled = !state.canGoBack
  document.getElementById('page-label').textContent = state.page === 'auth' ? 'Přihlášení k účtu' : 'Tvůj pracovní prostor'
  document.getElementById('version').textContent = state.version
})
bridge.command('ready')
