const { app, BrowserWindow, globalShortcut, Menu, Tray, nativeImage, ipcMain, dialog, screen } = require('electron');
const path = require('path');
const fs = require('fs');

const WIN_W = 480;
const WIN_H = 720;

/* 沿用旧版数据目录：改名不能让玩家丢存档 */
try {
  app.setPath('userData', path.join(app.getPath('appData'), 'stardew-pet-farm'));
} catch (e) { /* 极端环境忽略 */ }

/* ---------- 开机自启（Electron 官方接口，读写参数必须一致） ---------- */
// 便携版 exe 启动后是从临时目录运行的，若把 process.execPath 写成启动项，
// 系统重启时那个临时目录早没了。优先用打包器给的原始 exe 路径。
function launchTarget() {
  const portable = process.env.PORTABLE_EXECUTABLE_FILE;
  if (portable && fs.existsSync(portable)) return { path: portable, args: [] };
  return { path: process.execPath, args: app.isPackaged ? [] : [app.getAppPath()] };
}

function loginOpts() {
  return launchTarget();
}

function getAutoLaunch() {
  try {
    return !!app.getLoginItemSettings(loginOpts()).openAtLogin;
  } catch (e) {
    return false;
  }
}

function setAutoLaunch(enabled) {
  try {
    app.setLoginItemSettings(Object.assign({ openAtLogin: !!enabled }, loginOpts()));
  } catch (e) { /* 环境不允许时忽略，UI 会如实反映 */ }
  return getAutoLaunch();
}

let win = null;
let tray = null;
let boundsTimer = null;

/* ---------- 运行状态 ---------- */
let trayMode = true;         // 关闭窗口后是否留在托盘
let quitting = false;        // 是否真的退出
let topEnabled = true;       // 用户设置的置顶
let isFull = false;          // 是否处于全屏
let fullSaved = null;        // 进入全屏前的窗口位置
let paused = false;
let status = { day: 1, coins: 0, paused: false };

const stateFile = () => path.join(app.getPath('userData'), 'window-state.json');

/* ---------- 窗口位置记忆 ---------- */
function loadBounds() {
  try {
    const b = JSON.parse(fs.readFileSync(stateFile(), 'utf8'));
    if (b && typeof b.x === 'number' && typeof b.y === 'number') {
      const visible = screen.getAllDisplays().some(d => {
        const a = d.workArea;
        return b.x + WIN_W > a.x && b.x < a.x + a.width && b.y + 40 > a.y && b.y < a.y + a.height;
      });
      if (visible) return b;
    }
  } catch (e) { /* 首次运行没有文件 */ }
  return null;
}

function saveBounds() {
  if (!win || win.isDestroyed() || isFull) return;
  try {
    const b = (isFull && fullSaved) ? fullSaved : win.getBounds();
    fs.writeFileSync(stateFile(), JSON.stringify(b));
  } catch (e) { /* 忽略写入失败 */ }
}

function scheduleSaveBounds() {
  if (boundsTimer) clearTimeout(boundsTimer);
  boundsTimer = setTimeout(() => { boundsTimer = null; saveBounds(); }, 400);
}

/* ---------- 主窗口 ---------- */
function createWindow() {
  const saved = loadBounds();
  const area = screen.getPrimaryDisplay().workArea;

  win = new BrowserWindow({
    width: WIN_W,
    height: WIN_H,
    x: saved ? saved.x : area.x + area.width - WIN_W - 22,
    y: saved ? saved.y : area.y + 46,
    minWidth: 420,
    minHeight: 600,
    frame: false,
    transparent: true,
    resizable: false,
    maximizable: false,
    fullscreenable: false,
    alwaysOnTop: true,
    hasShadow: true,
    skipTaskbar: false,
    backgroundColor: '#00000000',
    title: '星洛谷狂想曲',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      backgroundThrottling: false
    }
  });

  win.loadFile(path.join(__dirname, 'index.html'));
  win.setAlwaysOnTop(true, 'floating');

  win.on('moved', scheduleSaveBounds);
  win.on('resized', scheduleSaveBounds);
  win.on('close', (e) => {
    saveBounds();
    // 后台运行：关闭只是收进托盘，农场继续走
    if (trayMode && !quitting) {
      e.preventDefault();
      win.hide();
      buildTrayMenu();
    }
  });
  win.on('closed', () => { win = null; });
  win.on('show', () => buildTrayMenu());
  win.on('hide', () => buildTrayMenu());
}

/* ---------- 全屏（无边框窗口铺满整块屏幕，避开透明窗口的真全屏黑屏问题） ---------- */
function setFull(v) {
  if (!win || win.isDestroyed()) return false;
  v = !!v;
  if (v === isFull) return isFull;
  isFull = v;
  try {
    if (v) {
      if (!fullSaved) fullSaved = win.getBounds();
      const d = screen.getDisplayMatching(win.getBounds()).bounds;
      win.setResizable(true);
      win.setAlwaysOnTop(false, 'normal');
      win.setSkipTaskbar(true);
      win.setBounds({ x: d.x, y: d.y, width: d.width, height: d.height });
      win.focus();
    } else {
      win.setSkipTaskbar(false);
      win.setAlwaysOnTop(!!topEnabled, 'floating');
      if (fullSaved) win.setBounds(fullSaved);
      fullSaved = null;
      win.setResizable(false);
    }
  } catch (e) { /* 极端情况下保持原窗口 */ }
  if (win && !win.isDestroyed()) win.webContents.send('win-fullscreen', isFull);
  buildTrayMenu();
  return isFull;
}

/* ---------- 托盘 ---------- */
function trayIcon() {
  let img = null;
  try {
    let p = path.join(__dirname, 'build', 'icon.png');
    const unpacked = p.replace('app.asar', 'app.asar.unpacked');
    if (fs.existsSync(unpacked)) p = unpacked;
    img = nativeImage.createFromPath(p);
  } catch (e) { img = null; }
  if (!img || img.isEmpty()) return nativeImage.createEmpty();
  return img.resize({ width: 16, height: 16 });
}

function buildTrayMenu() {
  if (!tray) return;
  const visible = !!(win && !win.isDestroyed() && win.isVisible());
  const menu = Menu.buildFromTemplate([
    { label: visible ? '收起到托盘' : '显示小窗', click: () => toggleWindow() },
    { type: 'separator' },
    {
      label: paused ? '继续游戏' : '暂停游戏',
      accelerator: 'Control+Alt+P',
      click: () => sendToWin('menu-pause')
    },
    {
      label: isFull ? '退出全屏' : '全屏',
      accelerator: 'Control+Alt+Return',
      click: () => sendToWin('menu-full')
    },
    { type: 'separator' },
    {
      label: '开机自启',
      type: 'checkbox',
      checked: getAutoLaunch(),
      click: (item) => { setAutoLaunch(item.checked); sendToWin('sync-autolaunch', item.checked); buildTrayMenu(); }
    },
    { type: 'separator' },
    {
      label: '退出星洛谷狂想曲',
      click: () => {
        quitting = true;
        saveBounds();
        app.quit();
      }
    }
  ]);
  tray.setContextMenu(menu);
  const tip = '星洛谷狂想曲 · 第 ' + (status.day || 1) + ' 天 · 🪙 ' + (status.coins || 0) +
    (paused ? ' · 已暂停' : '');
  tray.setToolTip(tip);
}

function createTray() {
  if (tray) return;
  try {
    tray = new Tray(trayIcon());
  } catch (e) {
    tray = null;
    return;
  }
  tray.setToolTip('星洛谷狂想曲');
  tray.on('click', () => toggleWindow());
  tray.on('double-click', () => { showWindow(); });
  buildTrayMenu();
}

function sendToWin(channel, payload) {
  if (win && !win.isDestroyed()) win.webContents.send(channel, payload);
}

function showWindow() {
  if (!win || win.isDestroyed()) return;
  if (!win.isVisible()) win.show();
  win.focus();
}

function toggleWindow() {
  if (!win || win.isDestroyed()) return;
  if (win.isVisible() && !win.isMinimized()) win.hide();
  else showWindow();
  buildTrayMenu();
}

/* ---------- 单实例 ---------- */
const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (win) {
      if (!win.isVisible()) win.show();
      win.focus();
    }
  });

  app.whenReady().then(() => {
    // 让 Windows 通知（番茄钟到点提醒）能正确归属到本应用
    if (process.platform === 'win32') app.setAppUserModelId('com.petfarm.stardew.nongchang');
    Menu.setApplicationMenu(null);
    createWindow();
    createTray();

    // Ctrl + Alt + F：显示 / 隐藏小窗
    globalShortcut.register('Control+Alt+F', () => toggleWindow());
    // Ctrl + Alt + P：暂停 / 继续
    globalShortcut.register('Control+Alt+P', () => sendToWin('menu-pause'));
    // Ctrl + Alt + Enter：全屏 / 小窗
    globalShortcut.register('Control+Alt+Return', () => sendToWin('menu-full'));

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
  });
}

app.on('before-quit', () => { quitting = true; });

app.on('will-quit', () => {
  saveBounds();
  globalShortcut.unregisterAll();
  if (tray) { try { tray.destroy(); } catch (e) {} tray = null; }
});
app.on('window-all-closed', () => app.quit());

/* ---------- IPC ---------- */
ipcMain.handle('win-hide', () => {
  if (win) win.hide();
  buildTrayMenu();
  return true;
});

ipcMain.handle('win-close', () => {
  saveBounds();
  if (trayMode) {
    if (win) win.hide();
    buildTrayMenu();
    return { hidden: true };
  }
  quitting = true;
  app.quit();
  return { hidden: false };
});

ipcMain.handle('set-always-on-top', (e, v) => {
  topEnabled = !!v;
  if (win) win.setAlwaysOnTop(topEnabled, 'floating');
  return !!(win && win.isAlwaysOnTop());
});

ipcMain.handle('get-always-on-top', () => !!(win && win.isAlwaysOnTop()));

ipcMain.handle('set-auto-launch', (e, v) => setAutoLaunch(!!v));

ipcMain.handle('get-auto-launch', () => getAutoLaunch());

/* ---------- 第六轮：全屏 / 托盘 / 暂停 ---------- */
ipcMain.handle('set-fullscreen', (e, v) => setFull(!!v));
ipcMain.handle('get-fullscreen', () => isFull);

ipcMain.handle('set-tray-mode', (e, v) => {
  trayMode = !!v;
  buildTrayMenu();
  return trayMode;
});
ipcMain.handle('get-tray-mode', () => trayMode);

ipcMain.handle('set-paused', (e, v) => {
  paused = !!v;
  buildTrayMenu();
  return paused;
});

ipcMain.on('set-status', (e, payload) => {
  if (!payload || typeof payload !== 'object') return;
  status = { day: payload.day || 1, coins: payload.coins || 0, paused: !!payload.paused };
  paused = !!payload.paused;
  if (tray) buildTrayMenu();
});

ipcMain.handle('dialog-save', async (e, defaultName, content) => {
  try {
    const r = await dialog.showSaveDialog(win, {
      title: '导出存档',
      defaultPath: path.join(app.getPath('documents'), defaultName),
      filters: [{ name: '存档文件', extensions: ['json'] }]
    });
    if (r.canceled || !r.filePath) return { canceled: true };
    fs.writeFileSync(r.filePath, content, 'utf8');
    return { ok: true, path: r.filePath };
  } catch (err) {
    return { error: String(err && err.message ? err.message : err) };
  }
});

ipcMain.handle('dialog-open', async () => {
  try {
    const r = await dialog.showOpenDialog(win, {
      title: '导入存档',
      properties: ['openFile'],
      filters: [{ name: '存档文件', extensions: ['json'] }]
    });
    if (r.canceled || !r.filePaths || !r.filePaths.length) return { canceled: true };
    const content = fs.readFileSync(r.filePaths[0], 'utf8');
    return { ok: true, content: content, path: r.filePaths[0] };
  } catch (err) {
    return { error: String(err && err.message ? err.message : err) };
  }
});
