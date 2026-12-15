/* =========================================================
   _smoke47.js —— FX4.7 加载冒烟（隔离 partition，不改真实存档）
   FX4.7 在最外层又包了 raceCard / obsPay / boothRedeem /
   whyLine / boothHTML。重点验证：页面照常起来，历史包装标记
   一个不丢，夜市三摊仍跑得通，闲话不再点名冠军，
   兑换页把已换过的东西写成说明而不是还能点的按钮。
   用法：node 不用管，见质量门报告；Electron 直接跑本文件。
   ========================================================= */
'use strict';
const { app, BrowserWindow } = require('electron');
const path = require('path');
const wait = ms => new Promise(r => setTimeout(r, ms));

app.whenReady().then(async () => {
  const errs = [];
  const win = new BrowserWindow({
    width: 480, height: 720, useContentSize: true, show: false,
    webPreferences: { contextIsolation: false, nodeIntegration: false, partition: 'smoke47' }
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
      o.ver = (typeof DATA !== 'undefined' && DATA.FX47_VERSION) || '';
      o.fx47 = typeof FX47 !== 'undefined';
      o.ui47 = typeof UI47 !== 'undefined';
      /* 新层的三条规则包装 + 两条界面包装 */
      o.wraps = {
        race: FX46.raceCard._fx47Wrapped === true,
        obs: FX45.obsPay._fx47Wrapped === true,
        booth: FX46.boothRedeem._fx47Wrapped === true,
        why: UI46.whyLine._fx47Wrapped === true,
        boothHTML: UI46.boothHTML._fx47Wrapped === true
      };
      /* 历史标记：包完新层后一个都不能掉 */
      o.sceneMarks = Object.keys(UI.renderScene).filter(k => k.indexOf('_fx') === 0).sort();
      o.barMarks = Object.keys(UI.renderSceneBar).filter(k => k.indexOf('_fx') === 0).sort();
      o.raceMarks = Object.keys(FX46.raceCard).filter(k => k.indexOf('_fx') === 0).sort();
      o.obsMarks = Object.keys(FX45.obsPay).filter(k => k.indexOf('_fx') === 0).sort();
      o.hotUntouched = !FX29.rollDay._fx47Wrapped && !UI.renderWorld._fx47Wrapped;
      /* 闲话：三句都提人，且没有一句单独点冠军 */
      const names = DATA.FX46_RUNNERS.map(r => r.name);
      const card = FX46.raceCard(7, 0);
      o.gossip = card.gossip.slice();
      o.gossipAllNamed = card.gossip.every(g => names.some(n => g.indexOf(n) >= 0));
      o.gossipWinnerRows = card.gossip.filter(g => g.indexOf(card.winnerName) >= 0).length;
      /* 观星赔率封顶，商路成长仍在 */
      o.obsPay = FX45.obsPay();
      /* 兑换：原型链 kind 拒绝，已换过不扣印花 */
      state.day = 5200; FX46.tickDay();
      const f = FX46.ensure(); f.stamps = 40; f.theme = false; f.journal = [];
      o.protoRejected = FX46.boothRedeem('__proto__').ok === false;
      const a = FX46.boothRedeem('note');
      const s = f.stamps;
      const b = FX46.boothRedeem('note');
      o.noteOnce = a.ok === true && b.ok === false && b.why === 'done' && f.stamps === s;
      o.receipt = UI46.whyLine(b);
      /* 三摊照旧跑得通 */
      state.day = 5201; FX46.tickDay(); state.coins = 20000;
      o.claw = FX46.clawPlay(0).ok;
      o.race = FX46.raceBet(100, 'r1').ok;
      o.toss = FX46.tossBet(90, ['c5']).ok;
      o.coinsInt = Number.isInteger(state.coins);
      o.stateOk = !!(state && state.world && state.world.fx46);
      /* 夜市场景与兑换页渲染。主题已换过时，按钮应变成一行说明。
         注意 boothDone 按天判定，这里要显式置一个「已换过」的状态。 */
      World.w().scene = 'festival';
      FX46.ensure().theme = true;
      UI.renderWorld(true);
      o.rendered = (document.getElementById('sceneBody')||{}).innerHTML.indexOf('fx46-fest') >= 0;
      UI46._tab = 'booth';
      const bh = UI46.boothHTML();
      o.boothDoneShown = bh.indexOf('fx47-done') >= 0;
      o.boothThemeBtn = bh.indexOf('data-id="f:theme"') >= 0;
      o.chips = document.querySelectorAll('.fx46-chip-festival').length;
      o.inRow = !!document.querySelector('.fx17-bar-row .fx46-chip-festival');
      o.installAgain = FX47.install() === 0;
    } catch(e){ o.threw = String(e && e.stack || e).slice(0, 500); }
    return o;
  })()`, true);

  console.log('SMOKE47 ' + JSON.stringify(out));
  console.log('CONSOLE_ERRORS ' + JSON.stringify(errs));
  await win.destroy();
  app.exit(0);
});
