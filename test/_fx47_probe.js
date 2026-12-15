/* _fx47_probe.js —— FX4.7 深度排查最小复现（纯 Node + vm，不占 Electron）
   只读加载真实 data45/46 + world45/46，隔离假档，不改用户存档。
   用法：node test/_fx47_probe.js
   输出：每个疑点的真实数值证据，PASS/FAIL 由调用方判定。      */
'use strict';
const fs = require('fs');
const vm = require('vm');
const path = require('path');
const root = path.join(__dirname, '..');

function load(){
  const DATA = {};
  const state = { day:1, coins:1000000, world:{} };
  const Hooks = { on(){}, emit(){} };
  const World = {
    w(){ return state.world; },
    has(){ return true; }, pay(){ return true; },
    addExp(){}, maxHp(){ return 100; }, afterFloorWin(){}, rollFoes(){}
  };
  const sandbox = {
    DATA, state, World, Hooks, console,
    toast(){}, setHTML(){}, document:null,
    Math, JSON, Number, String, Array, Object, isFinite, Date
  };
  sandbox.window = sandbox;   // 规则层末尾 window.FX45 = ... 需要真实对象
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  ['js/data45.js','js/world45.js','js/data46.js','js/world46.js'].forEach(f => {
    vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), sandbox, { filename:f });
  });
  // install 只挂 Hooks / 冷路径包装；DOM 相关异常被内部 try 吞掉
  try { sandbox.FX45.install(); } catch(e){}
  try { sandbox.FX46.install(); } catch(e){}
  return { F45:sandbox.FX45, F46:sandbox.FX46, DATA, state, World };
}

const out = {};

/* ============ 疑点 1：萝卜杯「赛前八卦」是否剧透冠军 ============ */
(function(){
  const { F46, DATA } = load();
  const names = DATA.FX46_RUNNERS.map(r => r.name);
  let total = 0, namedRows = 0, namedIsWinner = 0, uniqueNamed = 0, orderLeak = 0;
  for (let day = 1; day <= 300; day++){
    for (let idx = 0; idx < 3; idx++){
      const card = F46.raceCard(day, idx);
      const rows = card.gossip.map(g => names.filter(n => g.indexOf(n) >= 0));
      const withName = rows.filter(r => r.length > 0);
      total++;
      if (withName.length === 1) uniqueNamed++;
      withName.forEach(r => { namedRows++; if (r.indexOf(card.winnerName) >= 0) namedIsWinner++; });
      if (withName.length === 1 && withName[0].indexOf(card.winnerName) >= 0) orderLeak++;
    }
  }
  out.gossip = {
    cards:total,
    cardsWithExactlyOneNamedRow:uniqueNamed,
    namedRows:namedRows,
    namedRowsPointingToWinner:namedIsWinner,
    /* 玩家可读策略：找出唯一含人名的那句，押这个名字 */
    playerCanPickWinner:orderLeak,
    leakRate:+(orderLeak/total).toFixed(4)
  };
})();

/* ============ 疑点 1b：真实下注路径 —— 看八卦押注的返还率 ============ */
(function(){
  const { F46, DATA, state } = load();
  const names = DATA.FX46_RUNNERS.map(r => r.name);
  const byName = {}; DATA.FX46_RUNNERS.forEach(r => { byName[r.name] = r.id; });
  const CFG = DATA.FX46_CFG;
  const savedMax = CFG.raceBetsPerDay, savedCap = CFG.dailyStakeCap;
  CFG.raceBetsPerDay = 100000; CFG.dailyStakeCap = 100000000;
  let stakeSum = 0, backSum = 0, rounds = 0;
  for (let day = 1000; day < 1300; day++){
    state.day = day;
    for (let idx = 0; idx < 3; idx++){
      // 真实路径：玩家进萝卜杯页 -> raceState 给 card -> 读 gossip -> 点该 runner 下注
      // raceBet 内部用 raceCard(day, f.race.bets)，必须保持 bets 与读八卦时一致
      const f = F46.ensure();
      state.day = day; state.coins = 1000000;
      f.race.bets = idx;
      const card = F46.raceCard(day, idx);
      let pick = null;
      card.gossip.forEach(g => { names.forEach(n => { if (g.indexOf(n) >= 0) pick = byName[n]; }); });
      if (!pick) continue;
      const r = F46.raceBet(400, pick);
      if (r.ok){ stakeSum += 400; backSum += r.back; rounds++; }
    }
  }
  CFG.raceBetsPerDay = savedMax; CFG.dailyStakeCap = savedCap;
  out.gossipBet = { rounds, stakeSum, backSum,
                    returnRate:+(backSum/stakeSum).toFixed(4),
                    netPerDay:+(((backSum-stakeSum)/300)).toFixed(1) };
})();

/* ============ 疑点 2：FX4.5 观星台 winDir 裸 FNV 无雪崩的分布偏差 ============ */
(function(){
  const { F45, DATA } = load();
  const dirs = DATA.FX45_OBS_DIRS.map(d => d.id);
  const cnt = {}; dirs.forEach(d => { cnt[d] = 0; });
  let N = 3000;
  for (let day = 1; day <= N; day++) cnt[F45.winDir(day)]++;
  const rates = {}; dirs.forEach(d => { rates[d] = +(cnt[d]/N).toFixed(4); });
  const vals = Object.keys(rates).map(k => rates[k]);
  out.winDir = { N, counts:cnt, rates,
                 maxDev:+Math.max(...vals.map(v => Math.abs(v - 1/dirs.length))).toFixed(4),
                 alwaysBetOneDirReturn:+(1.8*Math.max(...vals)).toFixed(4) };
  // brightDir 线索命中率（对照 regression45 的 200 天）
  let hit = 0;
  for (let day = 1; day <= 3000; day++){ if (F45.brightDir(day) === F45.winDir(day + 1)) hit++; }
  out.bright = { N:3000, hit, rate:+(hit/3000).toFixed(4),
                 followBrightReturn:+(1.8*hit/3000).toFixed(4) };
})();

/* ============ 疑点 3：夜市三摊真实返还率（对照，应接近 0.90） ============ */
(function(){
  const { F46, DATA, state } = load();
  const CFG = DATA.FX46_CFG;
  const sv = { r:CFG.raceBetsPerDay, t:CFG.tossBetsPerDay, c:CFG.dailyStakeCap };
  CFG.raceBetsPerDay = 100000; CFG.tossBetsPerDay = 100000; CFG.dailyStakeCap = 100000000;
  let s = 0, b = 0, n = 0;
  for (let day = 2000; day < 2300; day++){
    state.day = day; state.coins = 1000000;
    for (let i = 0; i < 4; i++){
      const f = F46.ensure(); f.race.bets = i;
      const card = F46.raceCard(day, i);
      const pick = card.runners[i % card.runners.length].id;
      f.race.bets = i;
      const r = F46.raceBet(200, pick);
      if (r.ok){ s += 200; b += r.back; n++; }
    }
  }
  CFG.raceBetsPerDay = sv.r; CFG.tossBetsPerDay = sv.t; CFG.dailyStakeCap = sv.c;
  out.raceRandom = { rounds:n, stakeSum:s, backSum:b, returnRate:+(b/s).toFixed(4) };
})();

/* ============ 疑点 4：边界与状态一致性 ============ */
(function(){
  const { F46, F45, DATA, state } = load();
  const r = {};
  // 4a 兑换 theme 重复购买：花两次印花？
  const f = F46.ensure();
  f.stamps = 100; f.stampsToday = 0; f.theme = false;
  const t1 = F46.boothRedeem('theme');
  const t2 = F46.boothRedeem('theme');
  r.themeTwice = { first:t1.ok, second:t2.ok, stampsAfter:f.stamps,
                   chargedTwice:t1.ok && t2.ok };
  // 4b replay 兑换能否把当日次数刷回（负向 / 无限）
  f.claw.plays = 0; f.stamps = 100;
  const rp = F46.boothRedeem('replay');
  r.replayAtZero = { ok:rp.ok, playsAfter:f.claw.plays, stampsAfter:f.stamps };
  // 4c 分注 stake 不能被 k 整除时是否守恒
  let leak = 0;
  for (let k = 1; k <= 3; k++){
    for (let stake = 30; stake <= 60; stake++){
      const unit = Math.floor(stake/k), rest = stake - unit*k;
      const units = []; for (let j = 0; j < k; j++) units.push(unit + (j === 0 ? rest : 0));
      if (units.reduce((a,b)=>a+b,0) !== stake) leak++;
    }
  }
  r.splitStakeLeak = leak;
  // 4d 脏档：pending 是对象而非数组时 ensure 是否修复
  const f45 = F45.ensure();
  f45.obs.pending = { day:1, stake:50, dir:'east', pay:1.8 };
  F45.ensure();
  r.pendingMigrated = Array.isArray(f45.obs.pending);
  // 4e NaN / 负数 / 超大输入
  state.coins = 1000;
  const bad = [];
  [NaN, Infinity, -100, 1e18, 'abc', null, undefined, 0.4].forEach(v => {
    try { const x = F46.raceBet(v, 'r1'); if (x.ok) bad.push(String(v)); } catch(e){ bad.push(String(v)+':THROW'); }
  });
  r.raceBetAcceptedBadInputs = bad;
  out.edges = r;
})();

console.log(JSON.stringify(out, null, 2));
