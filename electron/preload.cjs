const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('electronAPI', {
  saveGame:     (slot, data) => ipcRenderer.invoke('save-game', slot, data),
  saveGameSync: (slot, data) => ipcRenderer.sendSync('save-game-sync', slot, data),
  loadGame:     (slot)       => ipcRenderer.invoke('load-game', slot),
  deleteSave:   (slot)       => ipcRenderer.invoke('delete-save', slot),
})
