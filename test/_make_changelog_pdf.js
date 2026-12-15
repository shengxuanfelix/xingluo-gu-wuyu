/* 把更新日志 HTML 渲染成 A4 PDF。隔离 userData，避免污染玩家存档。 */
'use strict';
const { app, BrowserWindow } = require('electron');
const path = require('path');
const fs = require('fs');

const ROOT = path.join(__dirname, '..');
const SRC = path.join(ROOT, 'output', '星洛谷狂想曲-更新日志.html');
const OUT = path.join(ROOT, 'output', '星洛谷狂想曲-更新日志.pdf');

app.setPath('userData', path.join(require('os').tmpdir(), 'fx-changelog-pdf'));

app.whenReady().then(async () => {
  const win = new BrowserWindow({
    show: false,
    width: 900,
    height: 1200,
    webPreferences: { nodeIntegration: false, contextIsolation: true, offscreen: true }
  });
  try {
    await win.loadFile(SRC, { waitUntil: 'load' });
    // 等字体与布局稳定
    await new Promise(r => setTimeout(r, 1200));
    const data = await win.webContents.printToPDF({
      printBackground: true,
      preferCSSPageSize: true,
      marginType: 'none',
      landscape: false
    });
    fs.writeFileSync(OUT, data);
    console.log('PDF_OK', OUT, data.length, 'bytes');
    app.quit();
  } catch (e) {
    console.error('PDF_ERR', e && e.stack || e);
    app.exit(1);
  }
});
