/* =========================================================
   _smoke48.js —— FX4.8 加载冒烟（隔离 partition，不改真实存档）
   重点：页面照常起来，新层六个挂载点全在，历史包装标记一个不丢，
   两个新场景能进能玩，节庆日有摊子、平日只有空板，
   手札记得下，题面快照里读不到答案。
   ========================================================= */
'use strict';
const { app, BrowserWindow } = require('electron');
const path = require('path');
const wait = ms => new Promise(r => setTimeout(r, ms));

app.whenReady().then(async () => {
  const errs = [];
  const win = new BrowserWindow({
    width: 480, height: 720, useContentSize: true, show: false,
    webPreferences: { contextIsolation: false, nodeIntegration: false, partition: 'smoke48' }
  });
  win.webContents.on('console-message', (e, lvl, msg) => {
    const m = String(msg);
    if (lvl >= 2 && !/Security Warning|deprecated|Electron Security|Autofill|GPU state|ERR_FILE_NOT_FOUND|Failed to load resource|net::ERR|portraits\//i.test(m))
      errs.push(m.slice(0, 260));
  });
  try { await win.webContents.session.clearStorageData({ storages: ['localstorage'] }); } catch(e){}
  await win.loadFile(path.join(__dirname, '..', 'index.html'));
  await wait(2600);

  const out = await win.webContents.executeJavaScript(`(function(){
    const o = {};
    try {
      window.save = function(){}; window.saveSoon = function(){};
      if (typeof World !== 'undefined' && World) World.save = function(){};
      o.ver = (typeof DATA !== 'undefined' && DATA.FX48_VERSION) || '';
      o.fx48 = typeof FX48 !== 'undefined';
      o.ui48 = typeof UI48 !== 'undefined';
      o.wraps = {
        scene: UI.renderScene._fx48Wrapped === true,
        bar: UI.renderSceneBar._fx48Wrapped === true,
        unlock: World.sceneUnlocked._fx48Wrapped === true,
        town: UI.townHTML._fx48Wrapped === true,
        map: FX29.mapEntries._fx48Wrapped === true
      };
      o.sceneMarks = Object.keys(UI.renderScene).filter(k => k.indexOf('_fx') === 0).sort();
      o.barMarks = Object.keys(UI.renderSceneBar).filter(k => k.indexOf('_fx') === 0).sort();
      o.hotUntouched = !FX29.rollDay._fx48Wrapped && !UI.renderWorld._fx48Wrapped;
      o.chips = {
        river: document.querySelectorAll('.fx17-bar-row .fx48-chip-river').length,
        square: document.querySelectorAll('.fx17-bar-row .fx48-chip-square').length,
        total: document.querySelectorAll('.fx17-bar-row .scene-chip').length
      };
      /* 河湾：进得去、翻得开、手札有字 */
      state.day = 200; FX48.tickDay(); state.coins = 5000;
      UI.actions.fx48GoRiver(); UI.renderWorld(true);
      o.riverHTML = (document.getElementById('sceneBody')||{}).innerHTML.indexOf('fx48-stones') >= 0;
      o.flip = UI.actions.fx48Flip('s:0');
      o.flipped = FX48.state().flipped.slice();
      o.journal = FX48.state().journal.length;
      /* 广场：节庆日有灯谜，快照里没有答案 */
      state.day = 8; FX48.tickDay();
      UI.actions.fx48GoSquare(); UI.renderWorld(true);
      o.squareHTML = (document.getElementById('sceneBody')||{}).innerHTML.indexOf('fx48-riddle') >= 0;
      const s8 = FX48.state();
      o.event = s8.event && s8.event.name;
      o.riddleKeys = Object.keys(s8.riddle || {}).sort();
      o.answer = UI.actions.fx48Answer('s:0');
      o.last = !!(FX48.state().last);
      /* 平日：只剩空板 */
      state.day = 7; FX48.tickDay();
      UI.actions.fx48GoSquare(); UI.renderWorld(true);
      o.quietHTML = (document.getElementById('sceneBody')||{}).innerHTML.indexOf('fx48Listen') >= 0;
      o.listen = UI.actions.fx48Listen();
      o.coinsInt = Number.isInteger(state.coins);
      o.stateOk = !!(state && state.world && state.world.fx48);
    } catch(e){ o.threw = String(e && e.stack || e).slice(0, 500); }
    return o;
  })()`, true);

  console.log('SMOKE48 ' + JSON.stringify(out));
  console.log('CONSOLE_ERRORS ' + JSON.stringify(errs));
  await win.destroy();
  app.exit(0);
});
