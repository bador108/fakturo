const { contextBridge, ipcRenderer } = require('electron')
contextBridge.exposeInMainWorld('fakturoShell', Object.freeze({
  command: action => ipcRenderer.invoke('fakturo:shell', action),
  onState: callback => {
    const listener = (_event, state) => callback(state)
    ipcRenderer.on('fakturo:state', listener)
    return () => ipcRenderer.removeListener('fakturo:state', listener)
  },
}))
