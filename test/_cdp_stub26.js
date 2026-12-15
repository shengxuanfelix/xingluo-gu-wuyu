/* =========================================================
   _cdp_stub26.js —— 打包版 asar 的隔离实机校验宿主
   ---------------------------------------------------------
   用户本机正开着安装版游戏，单实例锁与真实 userData 都不能碰。
   这里不启动第二个游戏 exe，而是让 Electron 直接加载
   build-FX2.6/win-unpacked/resources/app.asar 内的 index.html：
   代码字节与安装包完全一致，存档走 tmp 目录 + 独立 partition。
   用法：
     env -u NODE_OPTIONS -u ELECTRON_RUN_AS_NODE ./node_modules/.bin/electron \
       --remote-debugging-port=9339 test/_cdp_stub26.js
   ========================================================= */
'use strict';
const { app, BrowserWindow } = require('electron');
const path = require('path');
const os = require('os');
const fs = require('fs');

const dir = path.join(os.tmpdir(), 'fx26-cdp-userdata');
try { fs.mkdirSync(dir, { recursive: true }); } catch (e) {}
app.setPath('userData', dir);

const ASAR = path.join(__dirname, '..', 'build-FX2.6', 'win-unpacked', 'resources', 'app.asar');

app.whenReady().then(async () => {
  const win = new BrowserWindow({
    width: 480, height: 720, show: false,
    webPreferences: { contextIsolation: false, nodeIntegration: false, partition: 'fx26cdp' }
  });
  try {
    await win.loadFile(path.join(ASAR, 'index.html'));
    console.log('CDP_STUB_READY pid=' + process.pid + ' asar=' + ASAR);
  } catch (e) {
    console.log('CDP_STUB_LOAD_FAIL ' + (e && e.message));
  }
});
