/* _fx47_booth.js —— 印花兑换/幂等/提示完整性的精确复现（纯 Node + vm，只读）
   用法：node test/_fx47_booth.js                                        */
'use strict';
const fs = require('fs'), vm = require('vm'), path = require('path');
const root = path.join(__dirname, '..');
function load(){
  const DATA = {}, state = { day:1, coins:1e6, world:{} };
  const Hooks = { on(){}, emit(){} };
  const World = { w(){ return state.world; }, has(){ return true; }, pay(){ return true; }, addExp(){}, maxHp(){ return 100; } };
  const s = { DATA, state, World, Hooks, console, toast(){}, setHTML(){}, document:null,
              Math, JSON, Number, String, Array, Object, isFinite, Date };
  s.window = s; s.globalThis = s; vm.createContext(s);
  ['js/data45.js','js/world45.js','js/data46.js','js/world46.js'].forEach(f =>
    vm.runInContext(fs.readFileSync(path.join(root, f),'utf8'), s, { filename:f }));
  try { s.FX45.install(); } catch(e){}
  try { s.FX46.install(); } catch(e){}
  return { F:s.FX46, DATA, state };
}
const out = {};

/* 1 note 兑换：同一天第二次兑，journalPush 去重返回 false，但印花已扣 */
(function(){
  const { F, state } = load();
  state.day = 10; F.tickDay();
  const f = F.ensure(); f.stamps = 100; f.journal = [];
  const a = F.boothRedeem('note');
  const s1 = f.stamps, j1 = f.journal.length;
  const b = F.boothRedeem('note');
  const s2 = f.stamps, j2 = f.journal.length;
  out.noteTwice = { first:a.ok, second:b.ok, stamps:[100, s1, s2],
                    journal:[0, j1, j2], chargedButNoContent:b.ok && (s1 - s2) > 0 && j2 === j1 };
})();

/* 2 theme 兑换：已解锁后仍可重复购买 */
(function(){
  const { F, state } = load();
  state.day = 11; F.tickDay();
  const f = F.ensure(); f.stamps = 100; f.theme = false;
  const a = F.boothRedeem('theme'), s1 = f.stamps;
  const b = F.boothRedeem('theme'), s2 = f.stamps;
  out.themeTwice = { first:a.ok, second:b.ok, themeAfter:f.theme,
                     stamps:[100, s1, s2], chargedButNoEffect:b.ok && (s1 - s2) > 0 };
})();

/* 3 replay 兑换：次数为 0 / 已达上限时扣印花但无效果 */
(function(){
  const { F, DATA, state } = load();
  state.day = 12; F.tickDay();
  const f = F.ensure(); f.stamps = 100; f.claw.plays = 0;
  const a = F.boothRedeem('replay'), s1 = f.stamps, p1 = f.claw.plays;
  const b = F.boothRedeem('replay'), s2 = f.stamps, p2 = f.claw.plays;
  out.replayAtZero = { first:a.ok, second:b.ok, plays:[0, p1, p2],
                       stamps:[100, s1, s2], chargedButNoEffect:a.ok && p1 === 0 };
  // 已达当日上限时兑换，是否可以突破上限继续玩
  const max = DATA.FX46_CFG.clawPlaysPerDay;
  f.stamps = 1000; f.claw.plays = max;
  const c = F.boothRedeem('replay');
  out.replayAtMax = { max, ok:c.ok, playsAfter:f.claw.plays,
                      canExceed: f.claw.plays < max };
})();

/* 4 兑换负数/超大/非法 kind */
(function(){
  const { F, state } = load();
  state.day = 13; F.tickDay();
  const f = F.ensure(); f.stamps = 100;
  const bad = ['', 'NOTE', 'stamps', '__proto__', 'constructor', 'toString', 0, null, undefined, NaN];
  const accepted = [];
  bad.forEach(k => { try { const r = F.boothRedeem(k); if (r.ok) accepted.push(String(k)); } catch(e){ accepted.push(String(k)+':THROW'); } });
  out.badKinds = { accepted, stampsAfter:f.stamps };
})();

/* 5 f.stamps 为脏值时兑换是否产生 NaN / 负印花 */
(function(){
  const { F, state } = load();
  state.day = 14; F.tickDay();
  const f = F.ensure();
  const cases = [];
  [NaN, 'abc', -5, 1e18, Infinity, null].forEach(v => {
    f.stamps = v;
    let r, after;
    try { r = F.boothRedeem('note'); after = f.stamps; } catch(e){ r = { err:String(e) }; after = f.stamps; }
    cases.push({ input:String(v), ok:!!(r && r.ok), after:String(after) });
  });
  out.dirtyStamps = cases;
})();

/* 6 赛前八卦：修复前基准（供回归断言对比） */
(function(){
  const { F, DATA } = load();
  const names = DATA.FX46_RUNNERS.map(r => r.name);
  let leak = 0, total = 0;
  for (let d = 1; d <= 120; d++) for (let i = 0; i < 3; i++){
    const c = F.raceCard(d, i); total++;
    const named = c.gossip.filter(g => names.some(n => g.indexOf(n) >= 0));
    if (named.length === 1 && named[0].indexOf(c.winnerName) >= 0) leak++;
  }
  out.gossipLeakBaseline = { total, leak, rate:+(leak/total).toFixed(4) };
})();

console.log(JSON.stringify(out, null, 2));
