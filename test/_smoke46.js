/* =========================================================
   _smoke46.js —— FX4.6 加载冒烟（隔离 partition，不改真实存档）
   重点验证：在最外层又包了 renderScene / renderSceneBar /
   sceneUnlocked / townHTML / mapEntries 之后页面还能起来，
   历史包装标记没丢，夜市场景能渲染，三摊跑得通。
   ========================================================= */
'use strict';
const { app, BrowserWindow } = require('electron');
const path = require('path');
const wait = ms => new Promise(r => setTimeout(r, ms));

app.whenReady().then(async () => {
  const errs = [];
  const win = new BrowserWindow({
    width: 480, height: 720, useContentSize: true, show: false,
    webPreferences: { contextIsolation: false, nodeIntegration: false, partition: 'smoke46' }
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
      o.fx46 = typeof FX46 !== 'undefined';
      o.ui46 = typeof UI46 !== 'undefined';
      o.ver = (typeof DATA !== 'undefined' && DATA.FX46_VERSION) || '';
      o.sceneWrapped = UI.renderScene._fx46Wrapped === true;
      o.sceneMarks = Object.keys(UI.renderScene).filter(k => k.indexOf('_fx') === 0);
      o.barWrapped = UI.renderSceneBar._fx46Wrapped === true;
      o.barMarks = Object.keys(UI.renderSceneBar).filter(k => k.indexOf('_fx') === 0);
      o.unlockWrapped = World.sceneUnlocked._fx46Wrapped === true;
      o.townWrapped = UI.townHTML._fx46Wrapped === true;
      o.mapWrapped = FX29.mapEntries._fx46Wrapped === true;
      o.acts = ['fx46GoFest','fx46Tab','fx46Machine','fx46Claw','fx46RaceStake',
        'fx46RaceBet','fx46TossStake','fx46TossPick','fx46TossClear','fx46TossBet','fx46Redeem']
        .filter(k => typeof UI.actions[k] === 'function');
      o.chips = document.querySelectorAll('.fx46-chip-festival').length;
      o.inRow = !!document.querySelector('.fx17-bar-row .fx46-chip-festival');
      o.unlocked = World.sceneUnlocked('festival') === true;
      o.compact = document.querySelectorAll('#sceneBar .scene-chip').length <= 10;
      o.plush = DATA.FX46_PLUSH.length;
      o.runners = DATA.FX46_RUNNERS.length;
      o.cells = DATA.FX46_CELLS.length;
      o.odds = FX46.oddsOf([34,27,22,17]).map(x => Math.round(x*100)/100);
      o.cardSame = JSON.stringify(FX46.raceCard(7,0)) === JSON.stringify(FX46.raceCard(7,0));
      o.payout = FX46.payout();
      /* 三摊各跑一次，不能抛错 */
      state.coins = 5000;
      o.claw = FX46.clawPlay(0).ok;
      o.race = FX46.raceBet(100,'r1').ok;
      o.toss = FX46.tossBet(90,['c5']).ok;
      o.net = FX46.econState().net;
      o.coinsInt = Number.isInteger(state.coins);
      o.stateOk = !!(state && state.world && state.world.fx46);
      /* 渲染夜市场景 */
      World.w().scene = 'festival';
      UI.renderWorld(true);
      o.rendered = (document.getElementById('sceneBody')||{}).innerHTML.indexOf('fx46-fest') >= 0;
      o.tabs = document.querySelectorAll('.fx46-tab').length;
    } catch(e){ o.threw = String(e && e.stack || e).slice(0, 500); }
    return o;
  })()`, true);

  console.log('SMOKE46 ' + JSON.stringify(out));
  console.log('CONSOLE_ERRORS ' + JSON.stringify(errs));
  await win.destroy();
  app.exit(0);
});
