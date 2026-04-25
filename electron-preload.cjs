const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('valorantHub', {
  applyResolution: (width, height) =>
    ipcRenderer.invoke('display:apply-resolution', { width, height }),
  getDisplayModes: () => ipcRenderer.invoke('display:get-modes'),
})
