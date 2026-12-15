/* =========================================================
   regression46.js —— FX4.6「谷口夜市」
   被测：data46.js / world46.js(FX46) / ui46.js(UI46) / style46.css
   A 静态  B 挂载  C 经济  D 保底  E 确定性
   F 内容  G 可见性  H 兼容
   ---------------------------------------------------------
   验证契约（跑前写死，不事后追认）：
   pass        三摊返还率 ∈ [0.85,0.95]；夹机金币返还恒 0；
               九次内必中；同日同场重复结果不变；老基线不动；无 FAIL
   fail        任一返还率 ≥ 1.0 / 保底不触发 / 跨天账不清 /
               印花能换出金币 / 出现金币增发路径
   confounded  同一段里同时改了 payout 与 buzz → 该段结论作废
   stop        页面加载挂死或落盘异常 → 立即回滚包装
   held_constant  DATA.FX46_CFG.payout=0.90、buzz 只改非金币产出
   守卫证红：C 段先把 payout 临时拨到 1.20（远超阈值的坏样本），
             证明「返还率区间」这条守卫确实会红；再拨回 0.90 转绿。
   ---------------------------------------------------------
   _runall.sh 只认以 TOTAL= 开头的汇总行，别加套件名前缀。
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
    webPreferences: { contextIsolation: false, nodeIntegration: false, partition: 'reg46' }
  });
  win.webContents.on('console-message', (e, lvl, msg) => {
    const m = String(msg);
    if (lvl >= 2 && !/Security Warning|deprecated|Electron Security|Autofill|GPU state|ERR_FILE_NOT_FOUND|Failed to load resource|net::ERR|portraits\//i.test(m))
      errors.push(m.slice(0, 300));
  });
  try { await win.webContents.session.clearStorageData({ storages: ['localstorage'] }); } catch(e){}
  await win.loadFile(path.join(__dirname, '..', 'index.html'));
  await wait(2500);

  const pass = [], fail = [];
  const ok = (n, v, extra) => { if (v) pass.push(n); else fail.push(n + (extra !== undefined ? ' :: ' + JSON.stringify(extra) : '')); };
  const read = f => { try { return fs.readFileSync(path.join(__dirname, '..', f), 'utf8'); } catch(e){ return null; } };
  const strip = s => String(s || '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');

  /* ---------------- A 静态 ---------------- */
  const d = read('js/data46.js'), w = read('js/world46.js'), u = read('js/ui46.js'), c = read('style46.css');
  const ih = read('index.html'), pkg = JSON.parse(read('package.json') || '{}');
  ok('A.data46', !!d && d.length > 5000, d && d.length);
  ok('A.world46', !!w && w.length > 14000, w && w.length);
  ok('A.ui46', !!u && u.length > 14000, u && u.length);
  ok('A.style46', !!c && c.length > 2000, c && c.length);
  ok('A.dataNoDom', !/document\.|getElementById/.test(d || ''));
  ok('A.worldNoDom', !/document\.|getElementById/.test(w || ''));
  ok('A.dataNoPush', ['SCENES.push','NPCS.push','ITEMS.push','ABYSS_RELICS.push','MAPS.push']
    .every(k => (d || '').indexOf(k) < 0));
  ok('A.cssDiscipline', ['!important','@keyframes','animation:','transition:','opacity:','transform:','is-full']
    .every(k => (c || '').indexOf(k) < 0));
  ok('A.noMathRandom', (w || '').indexOf('Math.random') < 0);
  ok('A.dataBeforeCore', ih.lastIndexOf('js/data46.js') < ih.lastIndexOf('js/core.js') &&
    ih.lastIndexOf('js/data46.js') > ih.lastIndexOf('js/data45.js'));
  ok('A.scriptOrder', ih.lastIndexOf('js/world46.js') > ih.lastIndexOf('js/ui45.js') &&
    ih.lastIndexOf('js/ui46.js') > ih.lastIndexOf('js/world46.js') &&
    ih.lastIndexOf('js/ui46.js') < ih.lastIndexOf('js/boot.js'));
  ok('A.styleLast', ih.lastIndexOf('style46.css') > ih.lastIndexOf('style45.css'));
  ok('A.buildFiles', !!(pkg.build && Array.isArray(pkg.build.files) && pkg.build.files.indexOf('style46.css') >= 0));
  ok('A.version', pkg.version === require('../package.json').version, pkg.version);
  ok('A.versionChip', (ih || '').indexOf('FX8.0') >= 0);
  ok('A.cfgComplete', ['payout','dailyStakeCap','clawPity','clawBase','raceBetsPerDay',
    'tossPickMax','boothNote','stampDailyMax'].every(k => (d || '').indexOf(k) >= 0));
  ok('A.noSpoilerWords', ['触发条件','五十','九十五','仓鼠','乐天','枫树满格','数到']
    .every(k => strip(d).indexOf(k) < 0 && strip(u).indexOf(k) < 0));
  ok('A.actNamesLiteral', (u || '').indexOf('data-act="fx46Go') >= 0 &&
    (u || '').indexOf('+ \'Guild\'') < 0);

  /* ---------------- 页面内 B..H ---------------- */
  const R = await win.webContents.executeJavaScript(`(function(){
  const C = {}, D = {}, E = [];
  const a = (n, v, x) => { C[n] = !!v; if (x !== undefined) D[n] = x; };
  /* 安全闸：隔离假档，冻结自动写盘 */
  try { window.save = function(){}; window.saveSoon = function(){};
        if (typeof World !== 'undefined' && World) World.save = function(){}; } catch(e){}
  const R = (typeof FX46 !== 'undefined') ? FX46 : null;
  const U = (typeof UI46 !== 'undefined') ? UI46 : null;
  const stripId = s => String(s === undefined || s === null ? '' : s).replace(/^f:/, '');

  try {
    /* ---------------- B 挂载 ---------------- */
    a('B.fx46', !!R && typeof R.clawPlay === 'function' && typeof R.raceBet === 'function');
    a('B.ui46', !!U && typeof U.festivalHTML === 'function');
    a('B.version', typeof DATA !== 'undefined' && DATA.FX46_VERSION === '4.6.0');
    a('B.sceneWrapped', UI.renderScene._fx46Wrapped === true);
    a('B.sceneKeepsMarks', UI.renderScene._fx29Wrapped === true &&
      UI.renderScene._fx38Wrapped === true && UI.renderScene._fx41Wrapped === true &&
      UI.renderScene._fx45Wrapped === true);
    a('B.barWrapped', UI.renderSceneBar._fx46Wrapped === true);
    a('B.barKeepsMarks', UI.renderSceneBar._fx29Wrapped === true &&
      UI.renderSceneBar._fx41Wrapped === true && UI.renderSceneBar._fx45Wrapped === true);
    a('B.unlockWrapped', World.sceneUnlocked._fx46Wrapped === true);
    a('B.unlockKeeps', World.sceneUnlocked._fx29Wrapped === true &&
      World.sceneUnlocked._fx45Wrapped === true);
    a('B.townWrapped', UI.townHTML._fx46Wrapped === true && UI.townHTML._fx45Wrapped === true);
    a('B.mapWrapped', FX29.mapEntries._fx46Wrapped === true && FX29.mapEntries._fx45Wrapped === true);
    a('B.unlocked', World.sceneUnlocked('festival') === true);
    a('B.acts', ['fx46GoFest','fx46Tab','fx46Machine','fx46Claw','fx46RaceStake',
      'fx46RaceBet','fx46TossStake','fx46TossPick','fx46TossClear','fx46TossBet','fx46Redeem']
      .every(k => typeof UI.actions[k] === 'function'));
    a('B.actsMarked', UI.actions.fx46GoFest._fx46 === true && UI.actions.fx46Claw._fx46 === true);
    a('B.chip', document.querySelectorAll('.fx46-chip-festival').length === 1);
    a('B.chipInRow', !!document.querySelector('.fx17-bar-row .fx46-chip-festival'));
    a('B.compact', document.querySelectorAll('#sceneBar .scene-chip').length <= 10);
    a('B.town', UI.townHTML().indexOf('fx46-town') >= 0);
    a('B.map', (FX29.mapEntries() || []).some(x => x && x.scene === 'festival'));
    a('B.noHotPathWrap', !FX29.rollDay._fx46Wrapped &&
      typeof addExp === 'function' && !addExp._fx46Wrapped &&
      !FX18.afterFloorWin._fx46Wrapped);

    /* ---------------- C 经济（核心契约） ---------------- */
    const CFG = DATA.FX46_CFG;
    a('C.payout090', R.payout() === 0.9, R.payout());
    a('C.payoutLt1', R.payout() < 1);
    const o4 = R.oddsOf([34,27,22,17]);
    a('C.oddsPositive', o4.length === 4 && o4.every(x => isFinite(x) && x > 0), o4);
    const w4 = [34,27,22,17], S4 = 100;
    a('C.oddsFormula', o4.every((o, i) => Math.abs(o - 0.9 * S4 / w4[i]) < 0.000001), o4);
    a('C.sumPtimesOdds', Math.abs(w4.reduce((s, x, i) => s + (x / S4) * o4[i], 0) - 4 * 0.9) < 0.000001);
    const o9 = R.oddsOf([7,13,7,13,22,13,7,11,7]);
    a('C.odds9', o9.length === 9 && o9.every(x => isFinite(x) && x > 0));

    /* 大样本：全押一轮的返还率 = mean(odds[winner]) / n，理论恰为 payout */
    const sampleRace = function(N){
      let s = 0;
      for (let i = 0; i < N; i++){
        const card = R.raceCard(100 + Math.floor(i / 7), i % 7);
        s += card.odds[card.winnerIdx];
      }
      return s / (N * 4);
    };
    const sampleToss = function(N){
      let s = 0;
      for (let i = 0; i < N; i++){
        const card = R.tossCard(100 + Math.floor(i / 9), i % 9);
        s += card.odds[card.winnerIdx];
      }
      return s / (N * 9);
    };
    const inBand = r => r >= 0.85 && r <= 0.95;
    const rr = sampleRace(1400), tr = sampleToss(1400);
    D.raceRate = Math.round(rr * 10000) / 10000;
    D.tossRate = Math.round(tr * 10000) / 10000;
    a('C.raceRateBand', inBand(rr), rr);
    a('C.tossRateBand', inBand(tr), tr);
    a('C.bothBelowOne', rr < 1 && tr < 1);

    /* 守卫证红：把赔率源临时拨到 1.20（远超阈值的坏样本），
       证明「返还率区间」这条守卫确实会红；再恢复转绿。
       不改 CFG —— 生产侧有 payout<=1 的夹逼，那是另一条守卫，单测它。 */
    const origPayout = R.payout;
    R.payout = function(){ return 1.20; };
    const bad = sampleRace(600);
    D.badRate = Math.round(bad * 10000) / 10000;
    a('C.guardProvesRed', !inBand(bad) && bad > 1.0, bad);
    R.payout = origPayout;
    const good = sampleRace(600);
    a('C.guardTurnsGreen', inBand(good), good);
    a('C.payoutRestored', R.payout() === 0.9);
    const oldPay = CFG.payout;
    CFG.payout = 1.20;
    a('C.payoutClamped', R.payout() === 1, R.payout());
    CFG.payout = oldPay;
    a('C.payoutRestored2', R.payout() === 0.9);

    /* 真实下注路径：押 1 格与分 3 格，期望都应是 0.90（分散只降方差）。
       局号必须递增，否则每次都用同一张卡、同一个赢格 —— 那测不出来。 */
    const f = R.ensure();
    const oldBetsMax = CFG.tossBetsPerDay;
    CFG.tossBetsPerDay = 100000;
    const liveSample = function(picks, N){
      let stake = 0, back = 0, accepted = 0;
      f.toss.bets = 0;
      for (let i = 0; i < N; i++){
        f.daily.stake = 0; f.daily.win = 0;
        state.coins = 900000;
        const r = R.tossBet(90, picks);
        if (r.ok){ stake += 90; back += r.back; accepted++; }
      }
      return { rate: stake ? back / stake : -1, stake:stake, back:back, accepted:accepted };
    };
    const k1 = liveSample(['c5'], 700), k3 = liveSample(['c1','c5','c9'], 700);
    CFG.tossBetsPerDay = oldBetsMax;
    D.k1 = Math.round(k1.rate * 10000) / 10000;
    D.k3 = Math.round(k3.rate * 10000) / 10000;
    a('C.liveAccepted', k1.accepted === 700 && k3.accepted === 700, [k1.accepted, k3.accepted]);
    a('C.liveK1', k1.rate > 0.75 && k1.rate < 1.05, k1);
    a('C.liveK3', k3.rate > 0.75 && k3.rate < 1.05, k3);
    a('C.splitKeepsExpectation', Math.abs(k1.rate - k3.rate) < 0.16, [k1.rate, k3.rate]);

    /* 夹机金币返还恒 0：只出不进 */
    f.claw.plays = 0; f.claw.miss = 0; f.daily.stake = 0; f.daily.win = 0;
    state.coins = 900000;
    const beforeClaw = state.coins;
    let clawOk = 0;
    for (let i = 0; i < 10; i++){ const r = R.clawPlay(0); if (r.ok) clawOk++; }
    a('C.clawNoCoinsBack', state.coins === beforeClaw - clawOk * CFG.clawCost,
      [beforeClaw, state.coins, clawOk]);
    a('C.clawGaveSomething', R.journal().length > 0 || Object.keys(R.collection()).length > 0);

    /* 每日注额封顶 */
    f.daily.stake = R.dailyCap();
    const capRej = R.raceBet(100, 'r1');
    a('C.dailyCapRejects', capRej.ok === false && capRej.why === 'cap', capRej.why);

    /* 印花不能换出金币 */
    f.stamps = 100; f.daily.stake = 0; f.claw.plays = 2;
    const c0 = state.coins;
    const n1 = R.boothRedeem('note'), n2 = R.boothRedeem('theme'), n3 = R.boothRedeem('replay');
    a('C.boothNoCoinMint', state.coins === c0 && n1.ok && n2.ok && n3.ok, [c0, state.coins]);
    a('C.boothReplayNotCoin', f.claw.plays === 1, f.claw.plays);
    a('C.econNetNonPositive', R.econState().net <= 0);

    /* ---------------- D 保底 ---------------- */
    const oldBase = CFG.clawBase, oldStep = CFG.clawHintStep;
    CFG.clawBase = 0; CFG.clawHintStep = 0;
    f.claw.plays = 0; f.claw.miss = 0; f.daily.stake = 0; f.daily.win = 0;
    state.coins = 900000;
    let maxMiss = 0, hits = 0, forcedHits = 0;
    for (let i = 0; i < 12; i++){
      const r = R.clawPlay(0);
      if (r.ok){ if (r.hit){ hits++; if (r.forced) forcedHits++; } maxMiss = Math.max(maxMiss, r.miss); }
    }
    D.maxMiss = maxMiss; D.hits = hits; D.forcedHits = forcedHits;
    a('D.pityBound', maxMiss < CFG.clawPity, maxMiss);
    a('D.pityFires', hits > 0 && forcedHits > 0, [hits, forcedHits]);
    /* 直接把连败推到阈值前，下一把必中 */
    f.claw.miss = CFG.clawPity - 1; f.claw.plays = 0; f.daily.stake = 0;
    const p9 = R.clawPlay(0);
    a('D.pityExact', p9.ok === true && p9.hit === true && p9.forced === true, p9);
    a('D.pityResetsMiss', R.clawState().miss === 0);
    CFG.clawBase = oldBase; CFG.clawHintStep = oldStep;

    /* ---------------- E 确定性 ---------------- */
    const c1 = JSON.stringify(R.raceCard(7, 0)), c2 = JSON.stringify(R.raceCard(7, 0));
    a('E.raceSame', c1 === c2);
    const t1 = JSON.stringify(R.tossCard(7, 0)), t2 = JSON.stringify(R.tossCard(7, 0));
    a('E.tossSame', t1 === t2);
    a('E.raceVaries', JSON.stringify(R.raceCard(7, 0)) !== JSON.stringify(R.raceCard(7, 1)));
    a('E.buzzStable', JSON.stringify(R.buzz(7)) === JSON.stringify(R.buzz(7)));
    a('E.winnerInRange', (function(){ for (let i = 0; i < 60; i++){
      const c = R.raceCard(20 + i, i); if (c.winnerIdx < 0 || c.winnerIdx > 3) return false;
      const t = R.tossCard(20 + i, i); if (t.winnerIdx < 0 || t.winnerIdx > 8) return false;
    } return true; })());
    a('E.gossip3', R.raceCard(7, 0).gossip.length === 3);
    a('E.beats4', R.raceCard(7, 0).beats.length === 4);

    /* ---------------- F 内容 ---------------- */
    a('F.plush12', DATA.FX46_PLUSH.length === 12);
    a('F.series4', DATA.FX46_SERIES.length === 4);
    a('F.runners4', DATA.FX46_RUNNERS.length === 4);
    a('F.cells9', DATA.FX46_CELLS.length === 9);
    a('F.machines3', R.machines(7).length === 3);
    a('F.noDuplicateIds', (function(){ const ids = DATA.FX46_PLUSH.map(p => p.id)
      .concat(DATA.FX46_CELLS.map(x => x.id)).concat(DATA.FX46_RUNNERS.map(x => x.id));
      const m = {}; for (let i = 0; i < ids.length; i++){ if (m[ids[i]]) return false; m[ids[i]] = 1; }
      return true; })());
    a('F.textsNotEmpty', Object.keys(DATA.FX46_TEXTS).length >= 40);
    a('F.linesNotEmpty', Object.keys(DATA.FX46_LINES).every(k => DATA.FX46_LINES[k].length > 0));
    a('F.journalWorks', typeof R.journal() === 'object' && R.journal().length >= 0);
    a('F.cabinetCounts', Object.keys(R.collection()).length <= 12);

    /* ---------------- G 可见性 ---------------- */
    let host = document.getElementById('fx46probe');
    if (!host){ host = document.createElement('div'); host.id = 'fx46probe';
      host.style.cssText = 'position:absolute;left:0;top:0;width:456px;z-index:9999;';
      document.body.appendChild(host); }
    const rect = el => { try { const r = el.getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; }
      catch(e){ return [0,0,0,0]; } };
    const tabs = [
      { k:'claw',  sel:['.fx46-machines','.fx46-cabinet','.fx46-plush-grid'] },
      { k:'race',  sel:['.fx46-runners','.fx46-gossip','.fx46-stakes'] },
      { k:'toss',  sel:['.fx46-grid','.fx46-stakes'] },
      { k:'booth', sel:['.fx46-booth','.fx46-journal'] }
    ];
    tabs.forEach(t => {
      U._tab = t.k;
      const html = U.festivalHTML();
      a('G.html.' + t.k, html.indexOf('fx46-fest') >= 0);
      host.innerHTML = html;
      t.sel.forEach(s => a('G.node.' + t.k + s, !!host.querySelector(s)));
      const r = rect(host.querySelector('.fx46-fest'));
      a('G.size.' + t.k, r[2] > 100 && r[3] > 20, r);
    });
    U._tab = 'claw';
    host.innerHTML = U.festivalHTML();
    a('G.btnFullAct', (function(){ const bs = host.querySelectorAll('button[data-act]');
      for (let i = 0; i < bs.length; i++){ const v = bs[i].getAttribute('data-act');
        if (!v || v.indexOf('fx46') !== 0 || typeof UI.actions[v] !== 'function') return false; }
      return bs.length > 0; })(), host.querySelectorAll('button[data-act]').length);
    a('G.btnIdPrefixed', (function(){ const bs = host.querySelectorAll('button[data-id]');
      for (let i = 0; i < bs.length; i++){ if (bs[i].getAttribute('data-id').indexOf('f:') !== 0) return false; }
      return bs.length > 0; })());
    /* 顶栏入口：切到夜市后 active 要跟着变（FX4.1 踩过的坑） */
    try { World.w().scene = 'festival'; UI.renderSceneBar(); } catch(e){}
    const chip = document.querySelector('.fx46-chip-festival');
    a('G.chipActive', !!chip && chip.className.indexOf('active') >= 0, chip && chip.className);
    const row = document.querySelector('.fx17-bar-row');
    if (chip && row){ const rc = rect(chip), rb = rect(row);
      a('G.chipInRowRect', rc[0] >= rb[0] - 2 && rc[0] + rc[2] <= rb[0] + rb[2] + 2,
        [rc, rb]); }
    else a('G.chipInRowRect', false);
    try { World.w().scene = 'town'; UI.renderSceneBar(); } catch(e){}
    a('G.chipInactive', !!chip && chip.className.indexOf('active') < 0, chip && chip.className);
    /* 渲染整页夜市 */
    try { World.w().scene = 'festival'; UI.renderWorld(true); } catch(e){ E.push('render: ' + e); }
    a('G.fullRender', (document.getElementById('sceneBody') || {}).innerHTML.indexOf('fx46-fest') >= 0);
    a('G.tabs4', document.querySelectorAll('#sceneBody .fx46-tab').length === 4,
      document.querySelectorAll('#sceneBody .fx46-tab').length);
    try { World.w().scene = 'town'; } catch(e){}
    if (host && host.parentNode) host.parentNode.removeChild(host);

    /* ---------------- H 兼容 ---------------- */
    a('H.scenes25', typeof DATA !== 'undefined' && Array.isArray(DATA.SCENES) && DATA.SCENES.length === 25);
    a('H.npcs20', typeof DATA !== 'undefined' && Array.isArray(DATA.NPCS) && DATA.NPCS.length === 20);
    a('H.itemList383', typeof ITEM_LIST !== 'undefined' && Array.isArray(ITEM_LIST) && ITEM_LIST.length === 383);
    a('H.collect294', DATA.collectTotal === 294);
    a('H.fx45Intact', typeof FX45 !== 'undefined' && typeof UI45 !== 'undefined' &&
      UI.renderScene._fx45Wrapped === true && FX18.afterFloorWin._fx45Wrapped === true);
    a('H.fx40Wallet', state.__fx40Wallet === true);
    a('H.coinsInt', Number.isInteger(state.coins));
    a('H.rollDayIntact', !FX29.rollDay._fx46Wrapped && !!FX29.rollDay._fx37);
    a('H.stateOk', !!(state && state.world && state.world.fx46));
    a('H.noThrow', E.length === 0, E);
  } catch(e){ E.push(String(e && e.stack || e).slice(0, 500)); }
  return { C:C, D:D, E:E };
})()`, true);

  Object.keys(R.C).forEach(k => ok(k, R.C[k], R.D[k]));
  R.E.forEach(e => ok('THREW', false, e));

  console.log('TOTAL=' + (pass.length + fail.length) + ' PASS=' + pass.length +
    ' FAIL=' + fail.length + ' CONSOLE_ERRORS=' + errors.length);
  if (fail.length) fail.forEach(f => console.log('  - ' + f));
  if (errors.length) errors.slice(0, 5).forEach(e => console.log('  ! ' + e));
  await win.destroy();
  app.exit(fail.length ? 1 : 0);
});
