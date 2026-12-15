/* =========================================================
   regression47.js —— FX4.7「流程收口」
   被测：data47.js / world47.js(FX47) / ui47.js(UI47) / style47.css
   A 静态   B 挂载   C 赛前闲话   D 观星赔率   E 兑换白名单
   F 兑换幂等   G 手札文案   H 兼容与基线
   ---------------------------------------------------------
   验证契约（跑前写死，不事后追认）：
   pass   三句闲话都提人且无可辨识的真话；跟读闲话下注返还 < 1.0；
          观星各商路阶跟亮星押返还 < 1.0；原型链 kind 全拒；
          无效兑换不扣印花；五类手札能写入；旧包装链与硬断言基线不动
   fail   任一返还率 >= 1.0 / 出现 NaN 印花 / 无效兑换扣钱 /
          手札文案仍为空 / 历史包装标记丢失
   confounded  同一段里同时改 payout 与 gossip -> 该段结论作废
   stop   页面加载挂死或落盘异常 -> 立即回滚包装
   held_constant  DATA.FX46_CFG.payout=0.90、硬断言基线、FX4.5/4.6 包装链
   守卫证红：C 段临时把闲话换回「唯一一句提冠军」的坏样本，
             同一段 6000 场定数样本里，返还率与信息优势比都必须变红；
             换回修复版后两条一起转绿。短样本会误判，不用。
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
    webPreferences: { contextIsolation: false, nodeIntegration: false, partition: 'reg47' }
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
  const d = read('js/data47.js'), w = read('js/world47.js'), u = read('js/ui47.js'), c = read('style47.css');
  const ih = read('index.html'), pkg = JSON.parse(read('package.json') || '{}');
  ok('A.data47', !!d && d.length > 800, d && d.length);
  ok('A.world47', !!w && w.length > 4000, w && w.length);
  ok('A.ui47', !!u && u.length > 2000, u && u.length);
  ok('A.style47', !!c && c.length > 60, c && c.length);
  ok('A.dataNoDom', !/document\.|getElementById/.test(d || ''));
  ok('A.worldNoDom', !/document\.|getElementById/.test(w || ''));
  ok('A.dataNoPush', ['SCENES.push','NPCS.push','ITEMS.push','ABYSS_RELICS.push','MAPS.push']
    .every(k => (d || '').indexOf(k) < 0));
  ok('A.cssDiscipline', ['!important','@keyframes','animation:','transition:','opacity:','transform:','is-full']
    .every(k => (c || '').indexOf(k) < 0));
  ok('A.noMathRandom', (w || '').indexOf('Math.random') < 0);
  ok('A.noHotPathWrap', (w || '').indexOf('rollDay') < 0 && (w || '').indexOf('renderWorld') < 0);
  ok('A.dataBeforeCore', ih.lastIndexOf('js/data47.js') < ih.lastIndexOf('js/core.js') &&
    ih.lastIndexOf('js/data47.js') > ih.lastIndexOf('js/data46.js'));
  ok('A.scriptOrder', ih.lastIndexOf('js/world47.js') > ih.lastIndexOf('js/world46.js') &&
    ih.lastIndexOf('js/ui47.js') > ih.lastIndexOf('js/ui46.js') &&
    ih.lastIndexOf('js/ui47.js') < ih.lastIndexOf('js/boot.js'));
  ok('A.styleLast', ih.lastIndexOf('style47.css') > ih.lastIndexOf('style46.css'));
  ok('A.buildFiles', !!(pkg.build && Array.isArray(pkg.build.files) && pkg.build.files.indexOf('style47.css') >= 0));
  ok('A.version', pkg.version === require('../package.json').version, pkg.version);
  ok('A.versionChip', (ih || '').indexOf('FX8.0') >= 0);
  ok('A.fx47Version', (d || '').indexOf("DATA.FX47_VERSION = '4.7.0'") >= 0);
  ok('A.noSpoilerWords', ['触发条件','五十','九十五','仓鼠','乐天','枫树满格','数到']
    .every(k => strip(d).indexOf(k) < 0 && strip(u).indexOf(k) < 0));
  ok('A.textKeysByKey', ['journalFirst','journalPity','journalSet','journalLong','journalSplit',
    'boothDoneNote','boothDoneTheme','boothDoneReplay','boothBadKind']
    .every(k => (d || '').indexOf(k + ':') >= 0));
  ok('A.noSubstringRewrite', (d || '').indexOf('.replace(') < 0 && (d || '').indexOf('.split(') < 0);

  /* ---------------- 页面内 B..H ---------------- */
  const R = await win.webContents.executeJavaScript(`(function(){
  const C = {}, D = {}, E = [];
  const a = (n, v, x) => { C[n] = !!v; if (x !== undefined) D[n] = x; };
  /* 安全闸：隔离假档，冻结自动写盘 */
  try { window.save = function(){}; window.saveSoon = function(){};
        if (typeof World !== 'undefined' && World) World.save = function(){}; } catch(e){}
  try { story.done.ch0 = true; story.pending = null; hideSheets(); } catch(e){}

  try {
    const F = (typeof FX47 !== 'undefined') ? FX47 : null;
    const R46 = (typeof FX46 !== 'undefined') ? FX46 : null;
    const R45 = (typeof FX45 !== 'undefined') ? FX45 : null;
    const U = (typeof UI47 !== 'undefined') ? UI47 : null;

    /* ---------------- B 挂载 ---------------- */
    a('B.fx47', !!F && typeof F.gossipFor === 'function' && typeof F.boothDone === 'function');
    a('B.ui47', !!U && typeof U.patchBooth === 'function');
    a('B.version', typeof DATA !== 'undefined' && DATA.FX47_VERSION === '4.7.0');
    a('B.raceCardWrapped', !!R46 && R46.raceCard._fx47Wrapped === true);
    a('B.obsPayWrapped', !!R45 && R45.obsPay._fx47Wrapped === true);
    a('B.boothWrapped', !!R46 && R46.boothRedeem._fx47Wrapped === true);
    a('B.whyWrapped', typeof UI46 !== 'undefined' && UI46.whyLine._fx47Wrapped === true);
    a('B.boothHtmlWrapped', typeof UI46 !== 'undefined' && UI46.boothHTML._fx47Wrapped === true);
    a('B.installIdempotent', !!F && F.install() === 0);
    a('B.historyMarksKept', UI.renderScene._fx46Wrapped === true &&
      UI.renderScene._fx45Wrapped === true && UI.renderScene._fx41Wrapped === true &&
      UI.renderScene._fx38Wrapped === true && UI.renderScene._fx29Wrapped === true);
    a('B.barMarksKept', UI.renderSceneBar._fx46Wrapped === true &&
      UI.renderSceneBar._fx45Wrapped === true && UI.renderSceneBar._fx41Wrapped === true);
    a('B.noHotPathTouched', !FX29.rollDay._fx47Wrapped && !UI.renderWorld._fx47Wrapped);

    /* ---------------- C 赛前闲话（Bug1 P0） ---------------- */
    const names = DATA.FX46_RUNNERS.map(function(r){ return r.name; });
    const byName = {};
    DATA.FX46_RUNNERS.forEach(function(r){ byName[r.name] = r.id; });
    /* 玩家策略：闲话里第一句提到人名的，照着押。
       只看返还率会被短样本的胜负波动骗到（120 场能跑到 1.13），
       所以再算「信息优势比」= 实际命中数 / Σ p(所押选手)。
       没有内幕时≈1，完全剧透时≈选手数。 */
    var probeGossip = function(from, to){
      var stake = 0, back = 0, hits = 0, exp = 0, rounds = 0;
      for (var d = from; d < to; d++){
        state.day = d; state.coins = 1000000;
        var pf = R46.ensure(); pf.race.bets = 0;
        var pc = R46.raceCard(d, 0);
        var pn = null;
        for (var li = 0; li < pc.gossip.length && !pn; li++){
          for (var ni = 0; ni < names.length; ni++){
            if (pc.gossip[li].indexOf(names[ni]) >= 0){ pn = names[ni]; break; }
          }
        }
        if (!pn) continue;
        var pid = byName[pn], pidx = -1, sumP = 0;
        pc.runners.forEach(function(r, ri){ sumP += r.p; if (r.id === pid) pidx = ri; });
        var pr = R46.raceBet(100, pid);
        if (!pr.ok) continue;
        rounds++; stake += 100; back += pr.back;
        if (pr.hit) hits++;
        exp += (sumP > 0 && pidx >= 0) ? pc.runners[pidx].p / sumP : 0;
      }
      return { rounds:rounds, rate:back/stake, leak:hits/Math.max(0.0001, exp) };
    };
    let total = 0, allNamed = 0, uniqueNamedLeak = 0;
    const strat = { rounds:0, stake:0, back:0, hits:0, exp:0 };
    for (var day = 1; day <= 240; day++){
      for (var i = 0; i < 3; i++){
        state.day = day; state.coins = 1000000;
        var f = R46.ensure(); f.race.bets = i;
        var card = R46.raceCard(day, i);
        total++;
        var rows = card.gossip.map(function(g){
          return names.filter(function(n){ return g.indexOf(n) >= 0; });
        });
        if (rows.every(function(r){ return r.length > 0; })) allNamed++;
        var named = rows.filter(function(r){ return r.length > 0; });
        if (named.length === 1 && named[0].indexOf(card.winnerName) >= 0) uniqueNamedLeak++;
        /* 玩家策略：读第一句提到的名字照着押，走真实 raceBet */
        var pick = null;
        DATA.FX46_RUNNERS.forEach(function(r){
          if (rows[0] && rows[0].indexOf(r.name) >= 0) pick = r.id;
        });
        if (pick){
          var pidx = -1, sumP = 0;
          card.runners.forEach(function(r, ri){ sumP += r.p; if (r.id === pick) pidx = ri; });
          var br = R46.raceBet(100, pick);
          if (br.ok){ strat.rounds++; strat.stake += 100; strat.back += br.back;
            if (br.hit) strat.hits++;
            strat.exp += (sumP > 0 && pidx >= 0) ? card.runners[pidx].p / sumP : 0;
          }
        }
      }
    }
    D.C_rate = +(strat.back / strat.stake).toFixed(4);
    D.C_leak = +(strat.hits / Math.max(0.0001, strat.exp)).toFixed(4);
    a('C.gossipStill3', R46.raceCard(7, 0).gossip.length === 3);
    a('C.allThreeNamed', allNamed === total, [allNamed, total]);
    a('C.noUniqueNamedLeak', uniqueNamedLeak === 0, uniqueNamedLeak);
    a('C.noArbitrage', strat.back / strat.stake < 1.0, D.C_rate);
    a('C.notFreeMoney', strat.back / strat.stake > 0.70, D.C_rate);
    a('C.noInfoLeak', strat.hits / Math.max(0.0001, strat.exp) < 1.20, D.C_leak);
    /* 确定性：同日同场结果不变 */
    var c1 = JSON.stringify(R46.raceCard(31, 1).gossip);
    var c2 = JSON.stringify(R46.raceCard(31, 1).gossip);
    a('C.deterministic', c1 === c2);
    /* 守卫证红/转绿：同一段 6000 场定数样本，只换闲话生成器，
       payout、赔率通式、下注路径一律不动（避免混淆变量）。
       实测修复版 0.9047 / leak 0.9994，坏样本 3.6089 / leak 3.7453。 */
    var savedGossip = F.gossipFor, red = null;
    try {
      F.gossipFor = function(seed, card){
        return ['风往东吹。', '「我押' + (card.winnerName || '') + '，别问为什么。」', '摊主只顾着擦杯子。'];
      };
      red = probeGossip(400, 6400);
    } finally { F.gossipFor = savedGossip; }
    D.C_guardRed = { rate:+red.rate.toFixed(4), leak:+red.leak.toFixed(4), rounds:red.rounds };
    var green = probeGossip(400, 6400);
    D.C_guardGreen = { rate:+green.rate.toFixed(4), leak:+green.leak.toFixed(4), rounds:green.rounds };
    a('C.guardGoesRed', red.rate >= 2.0 && red.leak >= 2.0, D.C_guardRed);
    a('C.guardBackGreen', green.rate < 1.0 && green.leak < 1.15, D.C_guardGreen);

    /* ---------------- D 观星赔率（Bug2 P1） ---------------- */
    var obsRows = [];
    for (var lv = 0; lv <= 5; lv++){
      var of = R45.ensure(); of.spec = { trade:lv }; of.obs.pending = []; of.obs.history = [];
      var os = 0, ob = 0;
      for (var od = 1000; od < 2600; od++){
        state.day = od; state.coins = 1000000;
        var bet = R45.obsBet(100, R45.brightDir(od));
        if (!bet.ok){ of.obs.pending = []; of.obs.bets = 0; continue; }
        state.day = od + 1;
        var rec = R45.obsResolve(of);
        os += 100; ob += (rec ? rec.back : 0);
        of.obs.bets = 0;
      }
      obsRows.push({ lv:lv, rate:+(ob / os).toFixed(4) });
    }
    D.D_rates = obsRows;
    of.spec = {};
    a('D.obsPayCapped', R45.obsPay() <= 1.6 + 0.000001, R45.obsPay());
    a('D.noLevelProfitable', obsRows.every(function(r){ return r.rate < 1.0; }), obsRows);
    a('D.stillCostsMoney', obsRows.every(function(r){ return r.rate > 0.5; }), obsRows);
    /* 赔率封顶不能把商路技艺的成长一起削掉：
       下注上限、每日注数仍随技艺涨，只有 pay 被钉住。 */
    of.spec = { trade:5 };
    var growthHi = { maxBet:R45.obsMaxBet(), bets:R45.obsBetsPerDay(), pay:R45.obsPay() };
    of.spec = {};
    var growthLo = { maxBet:R45.obsMaxBet(), bets:R45.obsBetsPerDay(), pay:R45.obsPay() };
    D.D_growth = { lo:growthLo, hi:growthHi };
    a('D.growthElsewhere', growthHi.maxBet > growthLo.maxBet &&
      growthHi.bets > growthLo.bets && growthHi.pay <= 1.6 + 0.000001, D.D_growth);

    /* ---------------- E 兑换白名单（Bug3 P1） ---------------- */
    state.day = 3200; R46.tickDay();
    var ef = R46.ensure(); ef.stamps = 100; ef.theme = false; ef.journal = [];
    var badKinds = ['__proto__','constructor','toString','','NOTE',0,null,NaN,'hasOwnProperty','valueOf'];
    var accepted = [];
    badKinds.forEach(function(k){
      try { var r = R46.boothRedeem(k); if (r && r.ok) accepted.push(String(k)); }
      catch(e){ accepted.push(String(k) + ':THROW'); }
    });
    a('E.noPrototypeKeys', accepted.length === 0, accepted);
    a('E.stampsFinite', isFinite(ef.stamps) && !Number.isNaN(ef.stamps), ef.stamps);

    /* ---------------- F 兑换幂等（Bug4 P2） ---------------- */
    state.day = 3201; R46.tickDay();
    var ff = R46.ensure(); ff.stamps = 100; ff.theme = false; ff.journal = []; ff.claw.plays = 0;
    var n1 = R46.boothRedeem('note'), s1 = ff.stamps;
    var n2 = R46.boothRedeem('note');
    a('F.noteFirstOk', n1.ok === true, n1);
    a('F.noteSecondRejected', n2.ok === false && n2.why === 'done', n2);
    a('F.noteNoDoubleCharge', ff.stamps === s1, [s1, ff.stamps]);
    var t1 = R46.boothRedeem('theme'), s2 = ff.stamps;
    var t2 = R46.boothRedeem('theme');
    a('F.themeFirstOk', t1.ok === true, t1);
    a('F.themeSecondRejected', t2.ok === false && t2.why === 'done', t2);
    a('F.themeNoDoubleCharge', ff.stamps === s2, [s2, ff.stamps]);
    var rp0 = R46.boothRedeem('replay'), s3 = ff.stamps;
    a('F.replayAtZeroRejected', rp0.ok === false && rp0.why === 'done', rp0);
    a('F.replayNoCharge', ff.stamps === s3, [s3, ff.stamps]);
    ff.claw.plays = 2;
    var rp1 = R46.boothRedeem('replay');
    a('F.replayWorksWhenPlayed', rp1.ok === true && ff.claw.plays === 1, [rp1, ff.claw.plays]);
    /* 脏值规整：NaN / 超大数不能白换 */
    var dirty = [];
    [NaN, 'abc', -5, 1e18, Infinity].forEach(function(v, i){
      state.day = 3300 + i; R46.tickDay();
      var z = R46.ensure(); z.stamps = v; z.theme = false; z.journal = [];
      var rr;
      try { rr = R46.boothRedeem('theme'); } catch(e){ rr = { err:String(e) }; }
      dirty.push({ i:i, ok:!!(rr && rr.ok), after:String(z.stamps), finite:isFinite(z.stamps) });
    });
    a('F.dirtyAllFinite', dirty.every(function(x){ return x.finite; }), dirty);
    a('F.noFreeRedeemOnHuge', dirty[3].after.indexOf('1000000000000000000') < 0, dirty[3]);
    /* whyLine 有回执 */
    a('F.whyHasReceipt', typeof UI46.whyLine({ ok:false, why:'done', kind:'theme' }) === 'string' &&
      UI46.whyLine({ ok:false, why:'done', kind:'theme' }).length > 0);
    /* 非法 kind 的回执不能说成「印花不够」，两件事得各说各的 */
    var whyBad = UI46.whyLine({ ok:false, why:'bad' });
    var whyStamps = UI46.whyLine({ ok:false, why:'stamps', need:99 });
    a('F.whyBadKindDistinct', typeof whyBad === 'string' && whyBad.length > 0 &&
      whyBad !== whyStamps && whyBad.indexOf('印花不够') < 0, [whyBad, whyStamps]);
    /* 已换过在页面上显示为说明，而不是还能点的按钮 */
    try {
      World.w().scene = 'festival';
      UI46._tab = 'booth';
      var bh = UI46.boothHTML();
      a('F.boothShowsDone', bh.indexOf('fx47-done') >= 0);
    } catch(e){ a('F.boothShowsDone', false, String(e)); }

    /* ---------------- G 手札文案（Bug5 P2） ---------------- */
    var jkeys = ['journalFirst','journalPity','journalSet','journalLong','journalSplit'];
    jkeys.forEach(function(k){
      a('G.textKey.' + k, typeof DATA.FX46_TEXTS[k] === 'string' && DATA.FX46_TEXTS[k].length > 0,
        DATA.FX46_TEXTS[k]);
    });
    state.day = 3400; state.coins = 1000000; R46.tickDay();
    var gf = R46.ensure(); gf.journal = []; gf.collection = {};
    gf.claw.plays = 0; gf.claw.miss = 0; gf.daily.stake = 0;
    for (var gi = 0; gi < 20; gi++){ var cr = R46.clawPlay(0); if (cr && cr.hit) break; }
    a('G.firstJournalWritten', gf.journal.some(function(j){
      return j && j.kind === 'first' && typeof j.text === 'string' && j.text.length > 0;
    }), gf.journal.slice(0, 3));

    /* ---------------- H 兼容与基线 ---------------- */
    a('H.scenes25', DATA.SCENES.length === 25);
    a('H.npcs20', DATA.NPCS.length === 20);
    a('H.itemList383', ITEM_LIST.length === 383);
    a('H.collect294', DATA.collectTotal === 294);
    a('H.fx46Intact', !!R46 && typeof R46.clawPlay === 'function' &&
      UI.renderScene._fx46Wrapped === true);
    a('H.fx45Intact', !!R45 && UI.renderScene._fx45Wrapped === true &&
      FX18.afterFloorWin._fx45Wrapped === true);
    a('H.fx40Wallet', state.__fx40Wallet === true);
    a('H.coinsInt', Number.isInteger(state.coins));
    a('H.rollDayIntact', !FX29.rollDay._fx47Wrapped && !!FX29.rollDay._fx37);
    /* 三摊返还率仍是 0.90 通式，没有被修复层打歪 */
    var CFG = DATA.FX46_CFG, svR = CFG.raceBetsPerDay, svCap = CFG.dailyStakeCap;
    CFG.raceBetsPerDay = 1000000; CFG.dailyStakeCap = 1000000000;
    var hs = 0, hb = 0;
    for (var hd = 600; hd < 900; hd++){
      for (var hi = 0; hi < 3; hi++){
        var hc = R46.raceCard(hd, hi);
        hc.runners.forEach(function(r){
          var hf = R46.ensure(); state.day = hd; state.coins = 10000000; hf.race.bets = hi;
          var hx = R46.raceBet(100, r.id);
          if (hx.ok){ hs += 100; hb += hx.back; }
        });
      }
    }
    CFG.raceBetsPerDay = svR; CFG.dailyStakeCap = svCap;
    D.H_rate = +(hb / hs).toFixed(4);
    a('H.raceStill090', Math.abs(hb / hs - 0.9) < 0.02, D.H_rate);
    /* regression46 C 段契约：三种首次兑换不产金币 */
    state.day = 3500; R46.tickDay();
    var hf = R46.ensure(); hf.stamps = 100; hf.daily.stake = 0;
    hf.claw.plays = 2; hf.theme = false; hf.journal = [];
    var c0 = state.coins;
    var h1 = R46.boothRedeem('note'), h2 = R46.boothRedeem('theme'), h3 = R46.boothRedeem('replay');
    a('H.boothNoCoinMint', state.coins === c0 && h1.ok && h2.ok && h3.ok, [c0, state.coins, h1, h2, h3]);
    a('H.boothReplayNotCoin', hf.claw.plays === 1, hf.claw.plays);
    a('H.stateOk', !!(state && state.world && state.world.fx46));
    a('H.noThrow', E.length === 0, E);
  } catch(e){ E.push(String(e && e.stack || e).slice(0, 600)); }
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
