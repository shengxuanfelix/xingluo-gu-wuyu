/* _fx47_range.js —— FX4.7 赛前闲话「无套利」样本区间诊断（纯 Node + vm）
   目的：定下回归断言的样本区间与阈值，避免 120 场窄样本把随机胜负
   误判成信息泄漏。输出各区间的返还率与「信息优势比」。
   用法：node test/_fx47_range.js
   ---------------------------------------------------------------
   信息优势比 leak = 实际命中数 / Σ p(押的那位)。
   策略若不含胜者信息，leak≈1；完全剧透时 leak≈选手数。 */
'use strict';
const fs = require('fs'), vm = require('vm'), path = require('path');
const root = path.join(__dirname, '..');

function load(){
  const DATA = {};
  const state = { day:1, coins:1000000, world:{} };
  const Hooks = { on(){}, emit(){} };
  const World = { w(){ return state.world; }, has(){ return true; }, pay(){ return true; },
    addExp(){}, maxHp(){ return 100; }, afterFloorWin(){}, rollFoes(){} };
  const sandbox = { DATA, state, World, Hooks, console, toast(){}, setHTML(){}, document:null,
    Math, JSON, Number, String, Array, Object, isFinite, Date };
  sandbox.window = sandbox; sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  ['js/data45.js','js/world45.js','js/data46.js','js/world46.js','js/data47.js','js/world47.js']
    .forEach(f => vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), sandbox, { filename:f }));
  try { sandbox.FX45.install(); } catch(e){}
  try { sandbox.FX46.install(); } catch(e){}
  try { sandbox.FX47.install(); } catch(e){ console.log('FX47 install threw', String(e)); }
  return { sandbox, F45:sandbox.FX45, F46:sandbox.FX46, F47:sandbox.FX47, DATA, state };
}

function run(F46, F47, DATA, state, from, to, bad){
  const names = DATA.FX46_RUNNERS.map(r => r.name);
  const byName = {}; DATA.FX46_RUNNERS.forEach(r => { byName[r.name] = r.id; });
  let saved = null;
  if (bad){
    saved = F47.gossipFor;
    F47.gossipFor = function(seed, card){
      return ['风往东吹。', '「我押' + (card.winnerName || '') + '，别问为什么。」', '摊主只顾着擦杯子。'];
    };
  }
  let stake = 0, back = 0, hits = 0, expHits = 0, rounds = 0;
  for (let day = from; day < to; day++){
    state.day = day; state.coins = 1000000;
    const f = F46.ensure(); f.race.bets = 0;
    const card = F46.raceCard(day, 0);
    let pickName = null;
    for (let i = 0; i < card.gossip.length && !pickName; i++){
      for (let j = 0; j < names.length; j++) if (card.gossip[i].indexOf(names[j]) >= 0){ pickName = names[j]; break; }
    }
    if (!pickName) continue;
    const id = byName[pickName];
    const pi = card.runners.findIndex(r => r.id === id);
    const sumP = card.runners.reduce((a, r) => a + r.p, 0);
    const r = F46.raceBet(100, id);
    if (!r.ok) continue;
    rounds++; stake += 100; back += r.back;
    if (r.hit) hits++;
    expHits += (sumP ? card.runners[pi].p / sumP : 0);
  }
  if (bad) F47.gossipFor = saved;
  return { from, to, rounds, rate:+(back / stake).toFixed(4), hits,
    expHits:+expHits.toFixed(2), leak:+(hits / Math.max(0.0001, expHits)).toFixed(4) };
}

const { F45, F46, F47, DATA, state } = load();
console.log('runners =', DATA.FX46_RUNNERS.length, '| FX47 loaded =', !!F47,
  '| wrapped =', F46.raceCard._fx47Wrapped === true, '| obsPay =', F45.obsPay());
const ranges = [[400,520],[400,1000],[400,2400],[400,4400],[400,6400],[1,300]];
const out = { good:[], bad:[] };
ranges.forEach(r => out.good.push(run(F46, F47, DATA, state, r[0], r[1], false)));
ranges.forEach(r => out.bad.push(run(F46, F47, DATA, state, r[0], r[1], true)));
console.log('GOOD', JSON.stringify(out.good));
console.log('BAD ', JSON.stringify(out.bad));
const of = F45.ensure();
const g = {};
[0,3,5].forEach(lv => { of.spec = { trade:lv }; g['lv'+lv] = { maxBet:F45.obsMaxBet(), bets:F45.obsBetsPerDay(), pay:F45.obsPay() }; });
of.spec = {};
console.log('OBS GROWTH', JSON.stringify(g));
