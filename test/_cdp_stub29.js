/* =========================================================
   _cdp_stub29.js —— FX2.8 打包版 asar 的隔离实机校验宿主
   ---------------------------------------------------------
   不启动第二个游戏 exe（main.js 有单实例锁 + 硬编码 userData），
   直接让 Electron 加载 build-FX2.8/win-unpacked/resources/app.asar
   里的 index.html：字节与安装包一致，存档走临时目录 + 独立 partition。
   用法：
     env -u NODE_OPTIONS -u ELECTRON_RUN_AS_NODE ./node_modules/.bin/electron \
       --remote-debugging-port=9339 test/_cdp_stub29.js
   ========================================================= */
'use strict';
const { app, BrowserWindow } = require('electron');
const path = require('path');
const os = require('os');
const fs = require('fs');

const dir = path.join(os.tmpdir(), 'fx28-cdp-userdata');
try { fs.mkdirSync(dir, { recursive: true }); } catch (e) {}
app.setPath('userData', dir);

const ASAR = path.join(__dirname, '..', 'build-FX2.8', 'win-unpacked', 'resources', 'app.asar');

app.whenReady().then(async () => {
  const win = new BrowserWindow({
    width: 480, height: 720, show: false,
    webPreferences: { contextIsolation: false, nodeIntegration: false, partition: 'fx28cdp' }
  });
  try {
    await win.loadFile(path.join(ASAR, 'index.html'));
    console.log('CDP_STUB_READY pid=' + process.pid + ' asar=' + ASAR);
  } catch (e) {
    console.log('CDP_STUB_LOAD_FAIL ' + (e && e.message));
  }
});
