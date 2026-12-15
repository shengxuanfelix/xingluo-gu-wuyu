/* _smoke51.js —— FX5.1 加载冒烟（隔离 partition，不碰真实存档） */
'use strict';
const { app, BrowserWindow } = require('electron');
const path = require('path');
const wait = ms => new Promise(r => setTimeout(r, ms));

app.whenReady().then(async () => {
  const errors = [];
  const win = new BrowserWindow({
    width: 480, height: 720, show: false,
    webPreferences: { contextIsolation: false, nodeIntegration: false, partition: 'smoke51' }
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
      r.fx51 = typeof FX51 !== 'undefined' && typeof FX51.sanitize === 'function';
      r.ui51 = typeof UI51 !== 'undefined' && typeof UI51.deskCard === 'function';
      r.data = DATA.FX51_VERSION;
      r.init = FX51._init;
      r.uiInit = UI51._init;
      r.wraps = FX29.ensure._fx51Wrapped === true && FX33.order._fx51Wrapped === true &&
        UI.renderScene._fx51Wrapped === true && UI29.exchangeHTML._fx51Wrapped === true;
      r.hotUntouched = !FX29.rollDay._fx51Wrapped && !UI.renderWorld._fx51Wrapped;
      r.hardTables = DATA.DIVAS.reduce(function(s,d){ return s + (d.events||[]).length; }, 0) === 35 &&
        FX38.storyList().length === 3 && FX38.dateList().length === 6;
      r.acts = typeof UI.actions.fx51Tidy === 'function';
      /* 脏档自愈冒烟 */
      const sf = FX29.ensure(), oldDay = sf.day;
      sf.day = null;
      FX51.sanitize();
      r.dayHealed = isFinite(sf.day) && sf.day >= 0;
      sf.day = oldDay;
      /* 卡片可见 */
      try { World.w().scene = 'exchange'; UI.renderWorld(true); } catch(e){}
      const b = (document.getElementById('sceneBody')||{}).innerHTML || '';
      r.deskCard = b.indexOf('fx51-desk') >= 0;
      r.fx50Card = b.indexOf('fx50-note') >= 0;
      const prep = (typeof UI22 !== 'undefined' && UI22.prepCard) ? String(UI22.prepCard()) : '';
      r.dailyCard = prep.indexOf('fx51-daily') >= 0;
      r.prefixed = prep.indexOf('data-id="y:') >= 0 || b.indexOf('data-id="y:') >= 0;
      UI.actions.fx51Tidy('y:tidy');
      r.tidyOk = !!World.w().fx51;
      r.coinsInt = Number.isInteger(state.coins);
      r.stateOk = !!World.w() && !!World.w().fx51;
    } catch(e){ r.ERR = String(e && e.stack || e).slice(0, 400); }
    return r;
  })()`, true);

  console.log('SMOKE51 ' + JSON.stringify(o));
  console.log('CONSOLE_ERRORS ' + JSON.stringify(errors));
  await win.destroy();
  app.exit(errors.length || o.ERR ? 1 : 0);
});
