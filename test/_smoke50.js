/* _smoke50.js —— FX5.0 加载冒烟（隔离 partition，不碰真实存档） */
'use strict';
const { app, BrowserWindow } = require('electron');
const path = require('path');
const wait = ms => new Promise(r => setTimeout(r, ms));

app.whenReady().then(async () => {
  const errors = [];
  const win = new BrowserWindow({
    width: 480, height: 720, show: false,
    webPreferences: { contextIsolation: false, nodeIntegration: false, partition: 'smoke50' }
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
    try {
      window.save = function(){}; window.saveSoon = function(){};
      if (typeof World !== 'undefined' && World) World.save = function(){};
      try { story.done.ch0 = true; state.story.pending = null; hideSheets(); } catch(e){}
      r.fx50 = typeof FX50 !== 'undefined' && typeof FX50.noteText === 'function';
      r.ui50 = typeof UI50 !== 'undefined' && typeof UI50.noteCard === 'function';
      r.data = DATA.FX50_VERSION;
      r.init = FX50._init;
      r.uiInit = UI50._init;
      r.wraps = FX14.endRun._fx50Wrapped === true &&
        FX22.finishHook._fx50Wrapped === true &&
        FX33.settleOrders._fx50Wrapped === true &&
        FX29.sell._fx50Wrapped === true &&
        FX33.checkShortCall._fx50Wrapped === true;
      r.hotUntouched = !FX29.rollDay._fx50Wrapped && !UI.renderWorld._fx50Wrapped;
      r.hardTables = DATA.DIVAS.reduce(function(s,d){ return s + (d.events||[]).length; }, 0) === 35 &&
        FX38.storyList().length === 3 && FX38.dateList().length === 6;
      r.acts = typeof UI.actions.fx50Echo === 'function' && typeof UI.actions.fx50Fold === 'function';
      try { World.w().scene = 'exchange'; UI.renderWorld(true); } catch(e){}
      const b = (document.getElementById('sceneBody')||{}).innerHTML || '';
      r.noteCard = b.indexOf('fx50-note') >= 0;
      r.ledgerCard = b.indexOf('fx50-ledger') >= 0;
      r.noteText = FX50.noteText();
      r.noteStable = FX50.noteText() === r.noteText;
      const prep = (typeof UI22 !== 'undefined' && UI22.prepCard) ? String(UI22.prepCard()) : '';
      r.prepEcho = prep.indexOf('fx50-echo') >= 0;
      r.prepBestiary = prep.indexOf('fx50-bestiary') >= 0;
      r.prepRoutes = prep.indexOf('fx50-routes') >= 0;
      r.prefixed = prep.indexOf('data-id="z:') >= 0;
      UI.actions.fx50Echo('z:echo');
      r.sheetOpen = !!document.getElementById('fx50Sheet');
      UI.actions.fx50Fold('z:fold');
      r.sheetClosed = !document.getElementById('fx50Sheet');
      r.coinsInt = Number.isInteger(state.coins);
      r.stateOk = !!World.w() && !!World.w().fx50;
    } catch(e){ r.ERR = String(e && e.stack || e).slice(0, 400); }
    return r;
  })()`, true);

  console.log('SMOKE50 ' + JSON.stringify(o));
  console.log('CONSOLE_ERRORS ' + JSON.stringify(errors));
  await win.destroy();
  app.exit(errors.length || o.ERR ? 1 : 0);
});
