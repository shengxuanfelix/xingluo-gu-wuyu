/* _dbg33.js —— 定位 FX37 包装 rollDay 后卡死的位置 */
'use strict';
const { app, BrowserWindow } = require('electron');
const path = require('path');
const wait = ms => new Promise(r => setTimeout(r, ms));

app.whenReady().then(async () => {
  const win = new BrowserWindow({
    width: 480, height: 720, show: false,
    webPreferences: { contextIsolation: false, nodeIntegration: false, partition: 'dbg33' }
  });
  try { await win.webContents.session.clearStorageData({ storages: ['localstorage'] }); } catch (e) {}
  await win.loadFile(path.join(__dirname, '..', 'index.html'));
  await wait(2200);
  const js = c => win.webContents.executeJavaScript(c);

  console.log('STEP1 ' + JSON.stringify(await js(`(function(){
    const t0 = Date.now();
    const f = FX29.ensure();
    return { ms:Date.now()-t0, hasPrices:!!f.prices, day:f.day };
  })()`)));

  console.log('STEP2 ' + JSON.stringify(await js(`(function(){
    const t0 = Date.now();
    const g = FX29.ensure(); g.day = 0; g.prices = {}; g.history = {};
    FX29.rollDay();
    return { ms:Date.now()-t0, day:FX29.ensure().day, n:Object.keys(FX29.ensure().prices).length };
  })()`)));

  console.log('STEP3 ' + JSON.stringify(await js(`(function(){
    const t0 = Date.now();
    let n = 0;
    for (let i = 0; i < 50; i++){ FX29.price('AGRI'); n++; }
    return { ms:Date.now()-t0, n:n, day:FX29.ensure().day, stateDay:state.day };
  })()`)));

  console.log('STEP4 ' + JSON.stringify(await js(`(function(){
    const t0 = Date.now();
    const s = FX37.series('AGRI', 40);
    return { ms:Date.now()-t0, bars:s.bars.length };
  })()`)));

  console.log('STEP5 ' + JSON.stringify(await js(`(function(){
    const t0 = Date.now();
    for (let i = 0; i < 5; i++){ UI.renderWorld(true); }
    return { ms:Date.now()-t0 };
  })()`)));

  console.log('DONE');
  app.exit(0);
});
