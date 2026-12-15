/* _smoke53.js —— FX5.3 加载冒烟（隔离 partition，不碰真实存档） */
'use strict';
const { app, BrowserWindow } = require('electron');
const path = require('path');
const wait = ms => new Promise(r => setTimeout(r, ms));

app.whenReady().then(async () => {
  const errors = [];
  const win = new BrowserWindow({
    width: 480, height: 720, show: false,
    webPreferences: { contextIsolation: false, nodeIntegration: false, partition: 'smoke53' }
  });
  win.webContents.on('console-message', (e, lvl, msg) => {
    const m = String(msg);
    if (lvl >= 2 && !/Security Warning|deprecated|Electron Security|Autofill|GPU state|ERR_FILE_NOT_FOUND|Failed to load resource|net::ERR|portraits\//i.test(m))
      errors.push(m.slice(0, 240));
  });
  try { await win.webContents.session.clearStorageData({ storages: ['localstorage'] }); } catch(e){}
  await win.loadFile(path.join(__dirname, '..', 'index.html'));
  await wait(2500);

  const o = await win.webContents.executeJavaScript(`(function(){
    const r = {};
    window.save=function(){}; window.saveSoon=function(){}; try{World.save=function(){}}catch(e){}
    r.fx53 = typeof FX53!=='undefined' && typeof FX53.settle==='function';
    r.ui53 = typeof UI53!=='undefined' && typeof UI53.echoCard==='function';
    r.version = (typeof DATA!=='undefined'&&DATA.FX53_VERSION)||'';
    r.wrapMod = !!(typeof FX22!=='undefined'&&FX22.mod._fx53Wrapped);
    r.wrapFinish = !!(typeof FX22!=='undefined'&&FX22.finishHook._fx53Wrapped);
    r.keepHistory = !!(typeof FX22!=='undefined'&&FX22.finishHook._fx50Wrapped);
    r.hotClean = !!(typeof FX29!=='undefined'&&!FX29.rollDay._fx53Wrapped);
    r.hard = (typeof DATA!=='undefined')&&DATA.SCENES.length===25&&Object.keys(DATA.ITEMS).length===383;
    return r;
  })()`);
  console.log('SMOKE53', JSON.stringify(o), 'ERRORS', errors.length);
  app.quit();
}).catch(e => { console.error('FATAL', e && e.stack || e); app.exit(1); });
