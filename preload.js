const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('petAPI', {
  isElectron: true,
  hide: () => ipcRenderer.invoke('win-hide'),
  close: () => ipcRenderer.invoke('win-close'),
  setAlwaysOnTop: (v) => ipcRenderer.invoke('set-always-on-top', v),
  getAlwaysOnTop: () => ipcRenderer.invoke('get-always-on-top'),
  setAutoLaunch: (v) => ipcRenderer.invoke('set-auto-launch', v),
  getAutoLaunch: () => ipcRenderer.invoke('get-auto-launch'),
  saveFile: (name, content) => ipcRenderer.invoke('dialog-save', name, content),
  openFile: () => ipcRenderer.invoke('dialog-open'),

  /* 第六轮：全屏 / 托盘后台 / 暂停 */
  setFullscreen: (v) => ipcRenderer.invoke('set-fullscreen', v),
  getFullscreen: () => ipcRenderer.invoke('get-fullscreen'),
  setTrayMode: (v) => ipcRenderer.invoke('set-tray-mode', v),
  getTrayMode: () => ipcRenderer.invoke('get-tray-mode'),
  setPaused: (v) => ipcRenderer.invoke('set-paused', v),
  setStatus: (s) => ipcRenderer.send('set-status', s),
  ready: () => ipcRenderer.invoke('get-fullscreen'),

  onPause: (cb) => ipcRenderer.on('menu-pause', () => cb()),
  onFull: (cb) => ipcRenderer.on('menu-full', () => cb()),
  onFullscreen: (cb) => ipcRenderer.on('win-fullscreen', (e, v) => cb(!!v)),
  onAutoLaunch: (cb) => ipcRenderer.on('sync-autolaunch', (e, v) => cb(!!v))
});
