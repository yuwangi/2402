const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  selectFolder: () => ipcRenderer.invoke('select-folder'),
  scanFolders: (folderPaths) => ipcRenderer.invoke('scan-folders', folderPaths),
  readFile: (filePath) => ipcRenderer.invoke('read-file', filePath),
});
