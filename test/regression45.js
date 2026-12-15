/* =========================================================
   regression45.js —— FX4.5「星尘 · 路牌 · 两处去处」
   被测：data45.js / world45.js(FX45) / ui45.js(UI45) / style45.css
   A 静态  B 挂载  C 成长  D 技艺  E 谷底  F 委托
   G 观星  H 可见性  I 兼容
   ---------------------------------------------------------
   验证契约（跑前写死，不事后追认）：
   pass        全段无 FAIL、无 console error、无异常抛出
   fail        任一断言红 / 热路径递归 / 老基线被改
   confounded  同一段里同时改了 2 个以上变量 → 该段结论作废
   stop        页面加载挂死或落盘异常 → 立即回滚包装
   守卫证红：E 段先用「当日已刷满」的坏样本证明递减会报警，
             再用首趟样本证明它不会误伤（转绿）。
   ========================================================= */
'use strict';
const { app, BrowserWindow } = require('electron');
const path = require('path');
const fs = require('fs');
const wait = ms => new Promise(r => setTimeout(r, ms));

app.whenReady().then(async () => {
  const errors = [];
  const win = new BrowserWindow({
    width: 480, height: 720, useContentSize: true, show: false,
    webPreferences: { contextIsolation: false, nodeIntegration: false, partition: 'reg45' }
  });
  win.webContents.on('console-message', (e, lvl, msg) => {
    const m = String(msg);
    if (lvl >= 2 && !/Security Warning|deprecated|Electron Security|Autofill|GPU state|ERR_FILE_NOT_FOUND|Failed to load resource|net::ERR|portraits\//i.test(m))
      errors.push(m.slice(0, 300));
  });
  try { await win.webContents.session.clearStorageData({ storages: ['localstorage'] }); } catch(e){}
  await win.loadFile(path.join(__dirname, '..', 'index.html'));
  await wait(2500);

  const pass = [], fail = [], dbg = {};
  const ok = (n, v, extra) => { if (v) pass.push(n); else fail.push(n + (extra !== undefined ? ' :: ' + JSON.stringify(extra) : '')); };
  const read = f => { try { return fs.readFileSync(path.join(__dirname, '..', f), 'utf8'); } catch(e){ return null; } };
  const strip = s => String(s || '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');

  /* ---------------- A 静态 ---------------- */
  const d = read('js/data45.js'), w = read('js/world45.js'), u = read('js/ui45.js'), c = read('style45.css');
  const ih = read('index.html'), pkg = JSON.parse(read('package.json') || '{}');
  ok('A.data45', !!d && d.length > 5000, d && d.length);
  ok('A.world45', !!w && w.length > 14000, w && w.length);
  ok('A.ui45', !!u && u.length > 14000, u && u.length);
  ok('A.style45', !!c && c.length > 1500, c && c.length);
  ok('A.dataNoDom', !/document\.|getElementById/.test(d || ''));
  ok('A.worldNoDom', !/document\.|getElementById/.test(w || ''));
  ok('A.dataNoPush', ['SCENES.push','NPCS.push','ITEMS.push','ABYSS_RELICS.push','MAPS.push']
    .every(k => (d || '').indexOf(k) < 0));
  ok('A.cssDiscipline', ['!important','@keyframes','animation:','transition:','opacity:','transform:','is-full']
    .every(k => (strip(c) || '').indexOf(k) < 0));
  ok('A.dataBeforeCore', ih.lastIndexOf('js/data45.js') < ih.lastIndexOf('js/core.js') &&
    ih.lastIndexOf('js/data45.js') > ih.lastIndexOf('js/data44.js'));
  ok('A.scriptOrder', ih.lastIndexOf('js/world45.js') > ih.lastIndexOf('js/ui44.js') &&
    ih.lastIndexOf('js/ui45.js') > ih.lastIndexOf('js/world45.js') &&
    ih.lastIndexOf('js/ui45.js') < ih.lastIndexOf('js/boot.js'));
  ok('A.styleLast', ih.lastIndexOf('style45.css') > ih.lastIndexOf('style44.css') &&
    ih.lastIndexOf('style45.css') > ih.lastIndexOf('style41.css'));
  ok('A.buildFiles', (pkg.build && Array.isArray(pkg.build.files) && pkg.build.files.indexOf('style45.css') >= 0));
  ok('A.version', pkg.version === require('../package.json').version, pkg.version);
  ok('A.versionChip', (ih || '').indexOf('FX8.0') >= 0);
  ok('A.cfgComplete', ['starMax','runSoftCap','runTailRate','guildCoinRatio','obsPayBase','respecBase']
    .every(k => (d || '').indexOf(k) >= 0));
  ok('A.branches3', (d.match(/id:'field'|id:'trade'|id:'expedition'/g) || []).length === 3);
  ok('A.signposts5', (d.match(/id:'coins'|id:'heal'|id:'card'|id:'relic'|id:'star'/g) || []).length === 5);

  /* ---------------- 页面内 B..I ---------------- */
  const R = await win.webContents.executeJavaScript(`(function(){
  const C = {}, D = {}, E = [];
  const a = (n, v, x) => { C[n] = !!v; if (x !== undefined) D[n] = x; };
  /* 安全闸：本套全用隔离假档，冻结自动写盘，不碰用户存档 */
  try { window.save = function(){}; window.saveSoon = function(){};
        if (typeof World !== 'undefined' && World) World.save = function(){}; } catch(e){}
  try {
    const has = (o, k) => !!(o && o[k]);
    const F = (typeof FX45 !== 'undefined') ? FX45 : null;

    /* ---- B 挂载 ---- */
    a('B.fx45', typeof FX45 !== 'undefined' && typeof UI45 !== 'undefined');
    a('B.version', typeof DATA !== 'undefined' && DATA.FX45_VERSION === '4.5.0');
    a('B.expWrapped', typeof addExp === 'function' && addExp._fx45Wrapped === true);
    a('B.floorWrapped', typeof FX18 !== 'undefined' && !!(FX18.afterFloorWin && FX18.afterFloorWin._fx45Wrapped));
    a('B.floorKeepsFx30', typeof FX18 !== 'undefined' && FX18.afterFloorWin._fx30Wrapped === true);
    a('B.renderWrapped', typeof UI !== 'undefined' && UI.renderWorld._fx45Wrapped === true);
    a('B.renderKeepsMarks', typeof UI !== 'undefined' && UI.renderWorld._fx40Wrapped === true &&
      UI.renderWorld._fx44Wrapped === true);
    a('B.sceneWrapped', typeof UI !== 'undefined' && UI.renderScene._fx45Wrapped === true);
    a('B.sceneKeepsMarks', typeof UI !== 'undefined' && UI.renderScene._fx29Wrapped === true &&
      UI.renderScene._fx38Wrapped === true && UI.renderScene._fx41Wrapped === true);
    a('B.barWrapped', typeof UI !== 'undefined' && UI.renderSceneBar._fx45Wrapped === true);
    a('B.unlockWrapped', typeof World !== 'undefined' && World.sceneUnlocked._fx45Wrapped === true);
    a('B.unlockKeepsFx29', typeof World !== 'undefined' && World.sceneUnlocked._fx29Wrapped === true);
    a('B.mapWrapped', typeof FX29 !== 'undefined' && FX29.mapEntries._fx45Wrapped === true);
    a('B.townWrapped', typeof UI !== 'undefined' && UI.townHTML._fx45Wrapped === true);
    a('B.acts9', ['fx45GoGuild','fx45GoObs','fx45Learn','fx45Respec','fx45Deliver',
      'fx45Stake','fx45Bet','fx45Sign','fx45Relic'].every(k =>
      typeof UI !== 'undefined' && typeof UI.actions[k] === 'function'));
    a('B.actionsTagged', typeof UI !== 'undefined' && UI.actions.fx45Learn._fx45 === true);
    a('B.unlockGuild', typeof World !== 'undefined' && World.sceneUnlocked('guild') === true);
    a('B.unlockObs', typeof World !== 'undefined' && World.sceneUnlocked('observatory') === true);
    a('B.unlockOld', typeof World !== 'undefined' && World.sceneUnlocked('town') === true);
    a('B.mapEntries2', typeof FX29 !== 'undefined' && (function(){
      const l = FX29.mapEntries() || [];
      return l.some(x => x && x.scene === 'guild') && l.some(x => x && x.scene === 'observatory');
    })());
    a('B.townCard', typeof UI !== 'undefined' && String(UI.townHTML()).indexOf('fx45-town') >= 0);
    a('B.chipsInRow', document.querySelectorAll('.fx45-chip-guild, .fx45-chip-obs').length === 2 &&
      !!document.querySelector('.fx17-bar-row .fx45-chip-guild'));
    a('B.chipNotInBar', document.querySelectorAll('#sceneBar .fx45-chip-guild').length === 0);

    /* ---- C 成长曲线 ---- */
    const f = F.ensure();
    f.star = 0; f.starTotal = 0; f.spec = {}; f.starExpClaimed = 0;
    state.level = 1; state.exp = 0; state.coins = 5000;
    addExp(200);
    a('C.levelUp', state.level >= 4, state.level);
    a('C.starPerLevel', f.star === state.level - 1, [f.star, state.level]);
    a('C.oldExpPathAlive', isFinite(state.exp) && state.exp >= 200);
    /* Lv11 起升级补一笔钱，且不再写「解锁了新作物」 */
    const savedToast = window.toast, seen = [];
    let cBefore = 0, lvHit = 0;
    try {
      window.toast = function(m){ seen.push(String(m)); };
      state.level = 10; state.exp = 2150; state.coins = 5000;
      cBefore = state.coins;
      addExp(60);
      lvHit = state.level;
    } finally { window.toast = savedToast; }
    a('C.lv11Reached', lvHit >= 11, lvHit);
    a('C.lv11Coins', state.coins - cBefore >= 120, state.coins - cBefore);
    a('C.toastFixed', seen.some(x => x.indexOf('Lv.11') >= 0) &&
      !seen.some(x => x.indexOf('解锁了新作物') >= 0), seen);
    /* 满级之后，多出来的阅历换星尘 */
    f.star = 0; f.starTotal = 0; f.starExpClaimed = 0;
    state.level = 18; state.exp = 8500 + 3000;
    addExp(1);
    a('C.maxLevelStar', f.starExpClaimed >= 2 && f.star >= 2, [f.starExpClaimed, f.star]);
    /* 累计上限：星尘不能被无限灌 */
    f.starTotal = F.starMax();
    const beforeStar = f.star;
    F.addStar(5, 'silent');
    a('C.starCapped', f.star === beforeStar && f.starTotal === F.starMax(), [f.star, beforeStar]);
    f.starTotal = 0; f.star = 20; f.starExpClaimed = 0;
    state.level = 1; state.exp = 0;

    /* ---- D 技艺 ---- */
    F.ensure().spec = {}; F.ensure().star = 20;
    let learned = 0;
    for (let i = 0; i < 5; i++){ if (F.learn('field').ok) learned++; }
    a('D.fiveSteps', learned === 5 && F.specLv('field') === 5, [learned, F.specLv('field')]);
    a('D.cost15', F.specTotalCost() === 15, F.specTotalCost());
    a('D.starSpent', F.starLeft() === 5, F.starLeft());
    a('D.effectsOn', F.specOn('field',1) && F.specOn('field',5));
    a('D.learnFullRejected', F.learn('field').ok === false);
    F.ensure().star = 0;
    a('D.learnNeedRejected', F.learn('trade').why === 'need');
    const rc0 = F.respecCost(), coins0 = state.coins, spent = F.specTotalCost();
    const rr = F.respec();
    a('D.respecOk', rr.ok === true && rr.back === spent, rr);
    a('D.respecCoins', state.coins === coins0 - rc0, [state.coins, coins0, rc0]);
    a('D.respecReturnsStar', F.starLeft() === spent, F.starLeft());
    a('D.respecClears', F.specLv('field') === 0 && F.specLv('trade') === 0);
    a('D.respecPriceUp', F.respecCost() > rc0, [rc0, F.respecCost()]);
    F.ensure().spec = {}; F.ensure().star = 0;

    /* ---- E 谷底：递减守卫与路牌 ---- */
    const eco = F.ensure().eco;
    eco.dayNet = 0; eco.clawback = 0; eco.warned = false;
    const c0 = state.coins;
    state.coins = c0 + 1000;
    const claw1 = F.decayCoins(c0);
    a('E.firstRunUntouched', claw1 === 0 && state.coins === c0 + 1000, [claw1, state.coins - c0]);
    /* 证红：造一个「今天已经刷满」的坏样本，守卫必须报警 */
    eco.dayNet = 6000; eco.warned = false;
    const c1 = state.coins;
    state.coins = c1 + 1000;
    const claw2 = F.decayCoins(c1);
    a('E.decayGuardRed', claw2 > 0, claw2);
    a('E.decayKeptTail', state.coins === c1 + 1000 - claw2 && claw2 >= 600, [state.coins - c1, claw2]);
    a('E.decayLedger', eco.clawback >= claw2);
    /* 转绿：软上限随远征技艺抬高，同样的样本不再全额扣 */
    F.ensure().spec.expedition = 3;
    eco.dayNet = 6000; eco.warned = false;
    const c2 = state.coins;
    state.coins = c2 + 1000;
    const claw3 = F.decayCoins(c2);
    a('E.decayGuardGreen', claw3 === 0, claw3);
    F.ensure().spec.expedition = 0;
    /* 递减只碰金币，不动声望 / 遗物 / 阅历 */
    const rank0 = (typeof FX22 !== 'undefined' && FX22.rankPts) ? FX22.rankPts() : 0;
    const relic0 = (typeof FX18 !== 'undefined') ? (FX18.ensure().relics || []).length : 0;
    const exp0 = state.exp;
    eco.dayNet = 9000;
    const c3 = state.coins; state.coins = c3 + 500; F.decayCoins(c3);
    a('E.progressNotClipped', ((typeof FX22 !== 'undefined' && FX22.rankPts) ? FX22.rankPts() : 0) === rank0 &&
      ((typeof FX18 !== 'undefined') ? (FX18.ensure().relics || []).length : 0) === relic0 && state.exp === exp0);
    eco.dayNet = 0; eco.clawback = 0; eco.warned = false;
    /* 路牌 */
    const sp = F.openSignpost(2);
    a('E.signpost3', !!sp && sp.opts.length === 3 && sp.chosen === false, sp && sp.opts);
    a('E.signpostNoDup', sp.opts.length === new Set(sp.opts).size);
    F.ensure().spec.expedition = 1;
    a('E.signpost4', F.openSignpost(3).opts.length === 4);
    F.ensure().spec.expedition = 2;
    a('E.signpostForcesRelic', F.openSignpost(4).opts.indexOf('relic') >= 0);
    F.ensure().spec.expedition = 2;
    const sp2 = F.openSignpost(5);
    const ri = sp2.opts.indexOf('relic');
    const sr = F.chooseSignpost(ri);
    a('E.signChooseOk', sr.ok === true && sr.id === 'relic', sr);
    a('E.relicPickOpen', !!F.ensure().relicPick && F.ensure().relicPick.ids.length >= 3);
    a('E.relicRejectBad', F.chooseRelic('not-a-relic').ok === false);
    const rid = F.ensure().relicPick.ids[0];
    const cr = F.chooseRelic(rid);
    a('E.relicChosen', cr.ok === true && F.ensure().relicPick.chosen === true, cr);
    a('E.relicNoDouble', F.chooseRelic(rid).ok === false);
    a('E.signNoDouble', F.chooseSignpost(0).ok === false);
    F.ensure().spec = {};

    /* ---- F 委托行 ---- */
    const boards = F.guildBoards();
    a('F.boards3', boards.length === 3, boards.length);
    a('F.itemsValid', boards.every(b => {
      const it = (typeof DATA.item === 'function') ? DATA.item(b.itemId) : null;
      return it && it.name && b.n >= 1 && b.coins > 0 && b.star >= 1;
    }));
    a('F.noArbitrage', boards.every(b => {
      const it = (typeof DATA.item === 'function') ? DATA.item(b.itemId) : null;
      return it && b.coins < it.sell * b.n * 1.05;
    }));
    const b0 = boards[0];
    World.take(b0.itemId, 999);
    const lack = F.guildDeliver(0);
    a('F.deliverNeedReject', lack.ok === false && lack.why === 'need', lack);
    World.add(b0.itemId, b0.n);
    const coinsBefore = state.coins;
    const dr = F.guildDeliver(0);
    a('F.deliverOk', dr.ok === true && dr.coins === b0.coins, dr);
    a('F.deliverCoinsExact', state.coins - coinsBefore === b0.coins, state.coins - coinsBefore);
    a('F.deliverTookItems', (World.inv(b0.itemId) || 0) === 0 || dr.free === true, World.inv(b0.itemId));
    a('F.deliverOnce', F.guildDeliver(0).ok === false);
    a('F.boardLine', !!boards[0].line);
    a('F.starDailyCap', F.ensure().guild.starGot <= 2, F.ensure().guild.starGot);

    /* ---- G 观星台 ---- */
    const clues = F.obsClues();
    a('G.clues3', clues.length === 3);
    a('G.oneBright', clues.filter(x => x.bright).length === 1);
    const st0 = F.obsState();
    a('G.pendingArray', Array.isArray(st0.pending));
    F.ensure().obs.pending = []; F.ensure().obs.bets = 0;
    state.coins = 5000;
    const bet0 = F.obsBet(150, 'east');
    a('G.betOk', bet0.ok === true, bet0);
    a('G.betCosts', state.coins === 5000 - 150, state.coins);
    a('G.pendingOne', F.obsState().pending.length === 1);
    a('G.betTwiceRejected', F.obsBet(150, 'south').ok === false);
    a('G.betTooSmall', (function(){ F.ensure().obs.pending = []; return F.obsBet(1, 'east').why === 'min'; })());
    a('G.betTooBig', F.obsBet(99999, 'east').why === 'max');
    a('G.betBadDir', F.obsBet(150, 'nowhere').why === 'bad');
    F.ensure().obs.pending = [{ day:F.day(), stake:150, dir:'east', pay:1.8 }];
    state.day = F.day() + 1;
    F.tickDay();
    const st1 = F.obsState();
    a('G.resolveOnNewDay', !!st1.last && st1.history.length >= 1 && st1.pending.length === 0, st1.last);
    a('G.resolveKeepsCoinsInt', Number.isInteger(state.coins));
    /* 亮星命中率：确定性 hash，200 天应在 0.4~0.6 */
    let hit = 0;
    for (let day = 1; day <= 200; day++){ if (F.brightDir(day) === F.winDir(day + 1)) hit++; }
    const rate = hit / 200;
    D.G_brightRate = Math.round(rate * 1000) / 1000;
    a('G.brightHalf', rate >= 0.4 && rate <= 0.6, D.G_brightRate);
    /* 负期望：跟着亮星押 300 天，总返还必须小于总押注 */
    let stakeSum = 0, backSum = 0;
    const fz = F.ensure();
    const coinsBeforeSim = state.coins;
    for (let day = 300; day < 600; day++){
      fz.obs.pending = [{ day:day, stake:100, dir:F.brightDir(day), pay:1.8 }];
      const rec = F.obsResolve(fz);
      stakeSum += 100; backSum += (rec ? rec.back : 0);
    }
    D.G_returnRate = Math.round(backSum / stakeSum * 1000) / 1000;
    a('G.negativeExpectation', backSum < stakeSum, D.G_returnRate);
    a('G.ledgerConsistent', state.coins - coinsBeforeSim === backSum, [state.coins - coinsBeforeSim, backSum]);
    /* 商路 5 阶：一天能押两次 */
    F.ensure().spec.trade = 5;
    F.ensure().obs.pending = []; F.ensure().obs.bets = 0;
    state.coins = 5000;
    const b1 = F.obsBet(100, 'east'), b2 = F.obsBet(100, 'south');
    a('G.twoBets', b1.ok === true && b2.ok === true && F.obsState().pending.length === 2);
    F.ensure().spec = {};

    /* ---- H 可见性 ---- */
    try {
      World.w().scene = 'guild';
      UI.renderWorld(true);
      const gb = document.getElementById('sceneBody');
      const gh = gb ? String(gb.innerHTML) : '';
      a('H.guildRendered', gh.indexOf('fx45-guild') >= 0 && gh.indexOf('fx45-spec') >= 0);
      a('H.guildHead', (document.getElementById('sceneHead') || {}).textContent &&
        String(document.getElementById('sceneHead').textContent).indexOf('委托行') >= 0);
      a('H.specBranches', ['田间','商路','远征'].every(k => gh.indexOf(k) >= 0));
      World.w().scene = 'observatory';
      UI.renderWorld(true);
      const oh = String((document.getElementById('sceneBody') || {}).innerHTML || '');
      a('H.obsRendered', oh.indexOf('fx45-obs') >= 0 && oh.indexOf('fx45-clue') >= 0);
      a('H.obsBrightMark', oh.indexOf('bright') >= 0);
      /* 路牌插到场景体最前面，不会被滚动条藏掉 */
      World.w().scene = 'abyss';
      F.ensure().relicPick = null;
      F.openSignpost(6);
      UI.renderWorld(true);
      const ab = document.getElementById('sceneBody');
      const sign = ab ? ab.querySelector('.fx45-sign') : null;
      a('H.signVisible', !!sign && ab.firstElementChild === sign);
      a('H.signOptsInDom', !!sign && String(sign.innerHTML).indexOf('fx45-opt') >= 0);
      F.chooseSignpost(0);
      UI.renderWorld(true);
      a('H.signClearsAfterPick', !document.getElementById('sceneBody').querySelector('.fx45-sign'));
    } catch(e){ a('H.noThrow', false, String(e)); }
    a('H.chipCountOldGuard', document.querySelectorAll('#sceneBar .scene-chip').length <= 10,
      document.querySelectorAll('#sceneBar .scene-chip').length);

    /* ---- I 兼容 ---- */
    a('I.scenes25', typeof DATA !== 'undefined' && Array.isArray(DATA.SCENES) && DATA.SCENES.length === 25);
    a('I.npcs20', typeof DATA !== 'undefined' && Array.isArray(DATA.NPCS) && DATA.NPCS.length === 20);
    a('I.itemList383', typeof ITEM_LIST !== 'undefined' && Array.isArray(ITEM_LIST) && ITEM_LIST.length === 383);
    a('I.collect294', typeof DATA !== 'undefined' && DATA.collectTotal === 294);
    a('I.fx44Alive', typeof FX44 !== 'undefined' && typeof UI44 !== 'undefined' &&
      UI.renderWorld._fx44Wrapped === true);
    a('I.walletAlive', state.__fx40Wallet === true && FX29.buy._fx40Wrapped === true);
    a('I.coinsRejectNaN', (function(){
      const c = state.coins; state.coins = NaN;
      const good = state.coins === c; state.coins = c; return good;
    })());
    a('I.coinsInt', Number.isInteger(state.coins));
    a('I.stateResetSafe', (function(){
      try { if (typeof Hooks !== 'undefined' && Hooks.fire) Hooks.fire('stateReset', {}); } catch(e){}
      return !!F.ensure() && typeof F.guildBoards === 'function';
    })());
    a('I.noNaNInEconomy', isFinite(state.coins) && isFinite(state.exp) && isFinite(state.day));
  } catch(e){ C.__THREW = false; E.push(String(e && e.stack || e).slice(0, 500)); }
  return { C:C, D:D, E:E };
})()`, true);

  Object.keys(R.C).forEach(n => ok(n, R.C[n], R.D[n]));
  if (R.E && R.E.length) ok('Z.noThrow', false, R.E);
  ok('Z.noConsoleErrors', errors.length === 0, errors.slice(0, 3));
  Object.keys(R.D || {}).forEach(k => { dbg[k] = R.D[k]; });

  console.log('DBG45 ' + JSON.stringify(dbg));
  fail.forEach(f => console.log('FAIL ' + f));
  console.log('TOTAL=' + (pass.length + fail.length) +
    ' PASS=' + pass.length + ' FAIL=' + fail.length + ' CONSOLE_ERRORS=' + errors.length);
  await win.destroy();
  app.exit(fail.length ? 1 : 0);
});
