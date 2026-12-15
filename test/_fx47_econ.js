/* _fx47_econ.js —— FX4.7 经济/状态深度审计（纯 Node + vm，隔离假档，只读）
   用法：node test/_fx47_econ.js
   每个盘口遍历所有选项各押一次 -> 期望返还率应恰好 = payout(0.90)。
   不依赖随机采样，消除采样偏差。                                       */
'use strict';
const fs = require('fs');
const vm = require('vm');
const path = require('path');
const root = path.join(__dirname, '..');

function load(){
  const DATA = {};
  const state = { day:1, coins:1000000, world:{} };
  const Hooks = { on(){}, emit(){} };
  const World = { w(){ return state.world; }, has(){ return true; }, pay(){ return true; }, addExp(){}, maxHp(){ return 100; } };
  const sandbox = { DATA, state, World, Hooks, console, toast(){}, setHTML(){}, document:null,
                    Math, JSON, Number, String, Array, Object, isFinite, Date };
  sandbox.window = sandbox; sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  ['js/data45.js','js/world45.js','js/data46.js','js/world46.js'].forEach(f => {
    vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), sandbox, { filename:f });
  });
  try { sandbox.FX45.install(); } catch(e){}
  try { sandbox.FX46.install(); } catch(e){}
  return { F45:sandbox.FX45, F46:sandbox.FX46, DATA, state };
}

const out = {};

/* ---- 1 萝卜杯：每个盘口 4 位各押一次（完整遍历，无采样偏差） ---- */
(function(){
  const { F46, DATA, state } = load();
  const C = DATA.FX46_CFG, sv = { b:C.raceBetsPerDay, cap:C.dailyStakeCap };
  C.raceBetsPerDay = 1e6; C.dailyStakeCap = 1e9;
  let s = 0, b = 0, n = 0;
  for (let day = 500; day < 800; day++){
    for (let idx = 0; idx < 3; idx++){
      const card = F46.raceCard(day, idx);
      card.runners.forEach((r, i) => {
        const f = F46.ensure();
        state.day = day; state.coins = 1e7;
        f.race.bets = idx;                 // raceBet 内部用这个 seed
        const res = F46.raceBet(100, r.id);
        if (res.ok){ s += 100; b += res.back; n++; }
      });
    }
  }
  C.raceBetsPerDay = sv.b; C.dailyStakeCap = sv.cap;
  out.raceExhaustive = { rounds:n, stake:s, back:b, rate:+(b/s).toFixed(4) };
})();

/* ---- 2 滚球摊：每个盘口所有单格各押一次 ---- */
(function(){
  const { F46, DATA, state } = load();
  const C = DATA.FX46_CFG, sv = { b:C.tossBetsPerDay, cap:C.dailyStakeCap };
  C.tossBetsPerDay = 1e6; C.dailyStakeCap = 1e9;
  let s = 0, b = 0, n = 0;
  for (let day = 500; day < 650; day++){
    for (let idx = 0; idx < 2; idx++){
      const card = F46.tossCard(day, idx);
      card.cells.forEach(c => {
        const f = F46.ensure();
        state.day = day; state.coins = 1e7;
        f.toss.bets = idx;
        const res = F46.tossBet(90, [c.id]);
        if (res.ok){ s += 90; b += res.back; n++; }
      });
    }
  }
  C.tossBetsPerDay = sv.b; C.dailyStakeCap = sv.cap;
  out.tossExhaustive = { rounds:n, stake:s, back:b, rate:+(b/s).toFixed(4) };
})();

/* ---- 3 滚球摊分注：押 3 格 vs 单押 3 次，期望应一致 ---- */
(function(){
  const { F46, DATA, state } = load();
  const C = DATA.FX46_CFG, sv = { b:C.tossBetsPerDay, cap:C.dailyStakeCap };
  C.tossBetsPerDay = 1e6; C.dailyStakeCap = 1e9;
  let s = 0, b = 0, n = 0;
  const ids = DATA.FX46_CELLS.map(c => c.id);
  for (let day = 800; day < 950; day++){
    for (let idx = 0; idx < 2; idx++){
      // 滑窗取 3 格，避免只取固定一组
      for (let k = 0; k < ids.length; k++){
        const picks = [ids[k], ids[(k+1) % ids.length], ids[(k+2) % ids.length]];
        const f = F46.ensure();
        state.day = day; state.coins = 1e7;
        f.toss.bets = idx;
        const res = F46.tossBet(90, picks);
        if (res.ok){ s += 90; b += res.back; n++; }
      }
    }
  }
  C.tossBetsPerDay = sv.b; C.dailyStakeCap = sv.cap;
  out.tossSplit3 = { rounds:n, stake:s, back:b, rate:+(b/s).toFixed(4) };
})();

/* ---- 4 布偶机：金币只出不进，且 pity 保底生效 ---- */
(function(){
  const { F46, DATA, state } = load();
  const C = DATA.FX46_CFG, sv = { p:C.clawPlaysPerDay, cap:C.dailyStakeCap };
  C.clawPlaysPerDay = 1e6; C.dailyStakeCap = 1e9;
  state.day = 1; state.coins = 1e7;
  const f = F46.ensure();
  f.claw.plays = 0; f.claw.miss = 0;
  let paid = 0, hits = 0, maxMiss = 0, stamps = 0, plays = 400;
  for (let i = 0; i < plays; i++){
    const before = state.coins;
    const r = F46.clawPlay(i % 3);
    if (!r.ok) break;
    paid += before - state.coins;
    if (r.hit) { hits++; maxMiss = Math.max(maxMiss, 0); }
    else { f.claw.miss = Math.max(f.claw.miss, 0); maxMiss = Math.max(maxMiss, f.claw.miss); }
    stamps += r.stamps;
  }
  C.clawPlaysPerDay = sv.p; C.dailyStakeCap = sv.cap;
  out.claw = { plays, paid, hits, hitRate:+(hits/plays).toFixed(4),
               maxMissStreak:maxMiss, pity:C.clawPity,
               stampsTotal:stamps, coinsChange:1e7 - state.coins };
})();

/* ---- 5 印花：日上限与兑换守恒 ---- */
(function(){
  const { F46, DATA, state } = load();
  const f = F46.ensure();
  state.day = 42;
  F46.tickDay();
  f.stamps = 0; f.stampsToday = 0;
  let got = 0;
  for (let i = 0; i < 100; i++) got += F46.addStamps(5);
  out.stamps = { dayCap:DATA.FX46_CFG.stampDailyMax, gotInOneDay:got,
                 stamps:f.stamps, stampsToday:f.stampsToday };
})();

/* ---- 6 日注额封顶：跨摊共用、跨天重置 ---- */
(function(){
  const { F46, DATA, state } = load();
  const C = DATA.FX46_CFG, sv = { b:C.raceBetsPerDay, cap:C.dailyStakeCap };
  C.raceBetsPerDay = 1e6; C.dailyStakeCap = 1200;
  state.day = 77; state.coins = 1e7;
  const f = F46.ensure(); F46.tickDay();
  let ok = 0, rejected = 0;
  for (let i = 0; i < 20; i++){
    const r = F46.raceBet(400, DATA.FX46_RUNNERS[0].id);
    if (r.ok) ok++; else rejected++;
  }
  const day1 = F46.econState();
  state.day = 78;
  F46.tickDay();
  const r2 = F46.raceBet(400, DATA.FX46_RUNNERS[0].id);
  const day2 = F46.econState();
  C.raceBetsPerDay = sv.b; C.dailyStakeCap = sv.cap;
  out.dailyCap = { accepted:ok, rejected, day1Stake:day1.stake, cap:day1.cap,
                   day2FirstBetOk:r2.ok, day2StakeAfter:day2.stake };
})();

/* ---- 7 FX4.5 星尘：累计上限 & 洗点守恒 ---- */
(function(){
  const { F45, DATA, state } = load();
  const f = F45.ensure();
  f.star = 0; f.starTotal = 0; f.spec = {};
  let got = 0;
  for (let i = 0; i < 100; i++) got += F45.addStar(5, 'silent');
  const after = { star:f.star, total:f.starTotal, got, cap:DATA.FX45_CFG.starMax };
  // 洗点：花金币买回星尘，退回量 = 已学总花费
  f.spec = {}; f.respec = 0;
  const b = DATA.FX45_BRANCHES[0];
  let learned = 0;
  for (let i = 0; i < 5; i++){ const r = F45.learn(b.id); if (r.ok) learned++; }
  state.coins = 1e6;
  const before = state.coins, starBefore = f.star;
  const rp = F45.respec();
  out.star = { after, learned, respec:rp, coinsSpent:before - state.coins,
               starDelta:f.star - starBefore, totalAfter:f.starTotal };
})();

/* ---- 8 FX4.5 观星台：隔夜结算，重复结算不会二次返还 ---- */
(function(){
  const { F45, DATA, state } = load();
  const f = F45.ensure();
  state.day = 100; state.coins = 10000;
  F45.tickDay();
  f.obs.pending = []; f.obs.bets = 0;
  const bet = F45.obsBet(200, 'east');
  const before = state.coins;
  const r1 = F45.obsResolve(f);
  const after1 = state.coins;
  const r2 = F45.obsResolve(f);
  const after2 = state.coins;
  out.obs = { betOk:bet.ok, firstBack:r1 ? r1.back : null,
              coinsAfterFirst:after1 - before,
              secondResolve:r2, coinsAfterSecond:after2 - after1,
              pendingLen:f.obs.pending.length };
})();

/* ---- 9 脏档：类型错乱时 ensure 是否崩溃/污染 ---- */
(function(){
  const { F45, F46, DATA, state } = load();
  const w = state.world;
  const cases = [];
  const bad = [null, 42, 'x', [], { stamps:'abc' }, { race:null }, { obs:{ pending:{} } }];
  bad.forEach((v, i) => {
    w.fx46 = v; w.fx45 = (v && typeof v === 'object' && !Array.isArray(v)) ? v : undefined;
    let err = null;
    try { F46.ensure(); F46.tickDay(); F46.econState(); F45.ensure(); F45.tickDay(); }
    catch(e){ err = String(e && e.message || e); }
    cases.push({ i, err });
  });
  out.dirtySaves = cases;
})();

console.log(JSON.stringify(out, null, 2));
