const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('uspDesktop', {
  isElectron: true,
  platform: process.platform,
  printPage: () => ipcRenderer.invoke('print-page')
});
