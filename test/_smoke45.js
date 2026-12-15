/* =========================================================
   _smoke45.js —— FX4.5 加载冒烟（隔离 partition，不改真实存档）
   重点验证：包了 addExp / afterFloorWin / renderWorld 之后
   页面还能起来、热路径不递归、历史包装标记没丢。
   ========================================================= */
'use strict';
const { app, BrowserWindow } = require('electron');
const path = require('path');
const wait = ms => new Promise(r => setTimeout(r, ms));

app.whenReady().then(async () => {
  const errs = [];
  const win = new BrowserWindow({
    width: 480, height: 720, useContentSize: true, show: false,
    webPreferences: { contextIsolation: false, nodeIntegration: false, partition: 'smoke45' }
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
      o.fx45 = typeof FX45 !== 'undefined';
      o.ui45 = typeof UI45 !== 'undefined';
      o.ver = (typeof DATA !== 'undefined' && DATA.FX45_VERSION) || '';
      o.expWrapped = (typeof addExp === 'function') && addExp._fx45Wrapped === true;
      o.floorWrapped = (typeof FX18 !== 'undefined') && !!(FX18.afterFloorWin && FX18.afterFloorWin._fx45Wrapped);
      o.floorMarks = (typeof FX18 !== 'undefined' && FX18.afterFloorWin) ?
        Object.keys(FX18.afterFloorWin).filter(k => k.indexOf('_fx') === 0) : [];
      o.renderWrapped = (typeof UI !== 'undefined') && UI.renderWorld._fx45Wrapped === true;
      o.renderMarks = (typeof UI !== 'undefined') ?
        Object.keys(UI.renderWorld).filter(k => k.indexOf('_fx') === 0) : [];
      o.sceneWrapped = (typeof UI !== 'undefined') && UI.renderScene._fx45Wrapped === true;
      o.barWrapped = (typeof UI !== 'undefined') && UI.renderSceneBar._fx45Wrapped === true;
      o.unlockWrapped = (typeof World !== 'undefined') && World.sceneUnlocked._fx45Wrapped === true;
      o.acts = (typeof UI !== 'undefined' && UI.actions) ?
        ['fx45GoGuild','fx45GoObs','fx45Learn','fx45Respec','fx45Deliver','fx45Stake','fx45Bet','fx45Sign','fx45Relic']
          .filter(k => typeof UI.actions[k] === 'function') : [];
      o.chips = document.querySelectorAll('.fx45-chip-guild, .fx45-chip-obs').length;
      o.inRow = !!document.querySelector('.fx17-bar-row .fx45-chip-guild');
      /* 业务方法 */
      o.boards = FX45.guildBoards().length;
      o.clues = FX45.obsClues().length;
      const sp = FX45.openSignpost(2);
      o.signOpts = sp ? sp.opts.length : 0;
      const pick = FX45.chooseSignpost(0);
      o.signOk = !!pick.ok;
      o.relicCand = FX45.relicCandidates().length;
      /* 热路径：加阅历不能抛错、不能让金币变成小数 */
      addExp(100);
      o.coinsInt = Number.isInteger(state.coins);
      o.star = FX45.starLeft();
      o.expOk = isFinite(state.exp);
      o.stateOk = !!(state && state.world && state.world.fx45);
    } catch(e){ o.threw = String(e && e.stack || e).slice(0, 420); }
    return o;
  })()`, true);

  console.log('SMOKE45 ' + JSON.stringify(out));
  console.log('CONSOLE_ERRORS ' + JSON.stringify(errs));
  await win.destroy();
  app.exit(0);
});
