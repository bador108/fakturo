const { contextBridge, ipcRenderer } = require('electron')

// Narrow capabilities only; remote pages never receive Electron or Node APIs.
contextBridge.exposeInMainWorld('fakturoDesktop', Object.freeze({
  platform: 'win32',
  signIn: () => ipcRenderer.invoke('fakturo:sign-in'),
  consumeTicket: () => ipcRenderer.invoke('fakturo:consume-ticket'),
}))
