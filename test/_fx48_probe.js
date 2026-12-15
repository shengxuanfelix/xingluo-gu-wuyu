/* =========================================================
   _fx48_probe.js —— FX4.8 经济 / 分布 / 脱敏最小复现
   纯 Node + vm，隔离假档，不占 Electron、不碰用户存档。
   日历在沙箱里按 data.js / data2.js 的定义等价复刻一份，
   「与真实 DATA.festival 对齐」由 Electron 回归 regression48 再验。
   用法：node test/_fx48_probe.js
   ========================================================= */
'use strict';
const fs = require('fs');
const vm = require('vm');
const path = require('path');
const root = path.join(__dirname, '..');

function load(){
  const DATA = {
    /* 与 js/data.js:258 + js/data2.js:46 的四十天节庆表等价 */
    FESTIVALS: {
      8:  { name:'花舞节',   emoji:'🌸', effect:'sale',     desc:'今天出售作物/佳酿，价格翻倍' },
      18: { name:'月光宴',   emoji:'🌕', effect:'stamina',  desc:'今天挖矿不消耗体力' },
      28: { name:'丰收祭',   emoji:'🎃', effect:'growth',   desc:'今天夜里所有作物额外长 1 天' },
      38: { name:'星夜节',   emoji:'✨', effect:'rare',     desc:'今天古物与宝石掉率翻倍' },
      4:  { name:'爪印日',   emoji:'🐾', effect:'pet',      desc:'今天宠物产出与爪印币翻倍' },
      33: { name:'垂钓大赛', emoji:'🎣', effect:'fish',     desc:'今天命中区更宽、稀有鱼更多' },
      13: { name:'花朝',     emoji:'🌷', effect:'love',     desc:'今天送礼与约会好感翻倍' }
    },
    festival: null
  };
  DATA.festival = day => DATA.FESTIVALS[((day - 1) % 40) + 1] || null;
  const state = { day:1, coins:100000, world:{} };
  const World = { w(){ return state.world; } };
  const Season = { festival(){ return Season._real || null; }, _real:null };
  const sandbox = {
    DATA, state, World, Season, console,
    toast(){}, Math, JSON, Number, String, Array, Object, isFinite, Date
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  ['js/data48.js', 'js/world48.js'].forEach(f => {
    vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), sandbox, { filename:f });
  });
  sandbox.FX48.install();
  return { F:sandbox.FX48, DATA, state, World, Season };
}

const out = {};

/* ---- 1. 节庆事件是否只在那七天出现，且字段对齐 ---- */
(function(){
  const { F, DATA } = load();
  const days = Object.keys(DATA.FESTIVALS).map(Number).sort((a, b) => a - b);
  const rows = days.map(d => {
    const ev = F.event(d), raw = DATA.festival(d);
    return { day:d, name:ev && ev.name, ok:!!ev && ev.name === raw.name &&
      ev.effect === raw.effect && !!ev.who && !!ev.say && !!ev.gift };
  });
  let falsePositive = 0;
  for (let d = 1; d <= 120; d++) if (days.indexOf(F.festivalIndex(d)) < 0 && F.event(d)) falsePositive++;
  out.events = { days:days, allOk:rows.every(r => r.ok), falsePositive:falsePositive, rows:rows };
})();

/* ---- 2. 水势三态是否均匀；连续天数有没有成片偏 ---- */
(function(){
  const { F } = load();
  const c = { high:0, mid:0, low:0 };
  let runs = 0, prev = '';
  for (let d = 1; d <= 6000; d++){
    const w = F.water(d);
    c[w]++;
    if (w === prev) runs++;
    prev = w;
  }
  out.water = { counts:c, rate:+(c.high / 6000).toFixed(4),
    sameAsPrevRate:+(runs / 6000).toFixed(4) };
})();

/* ---- 3. 藏物位置：按水势应当可读，但整体不能有系统性偏 ---- */
(function(){
  const { F } = load();
  const byWater = { high:[0,0,0,0,0,0], mid:[0,0,0,0,0,0], low:[0,0,0,0,0,0] };
  const n = { high:0, mid:0, low:0 };
  const coinByPos = [0,0,0,0,0,0];
  for (let d = 1; d <= 6000; d++){
    const w = F.water(d), b = F.stoneBoard(d);
    n[w]++;
    b.forEach((c, i) => { if (c.good) byWater[w][i]++; coinByPos[i] += c.coin; });
  }
  const rate = {};
  Object.keys(byWater).forEach(w => { rate[w] = byWater[w].map(x => +(x / n[w]).toFixed(4)); });
  const near = rate.high.slice(0,3).reduce((a,b)=>a+b,0)/3;
  const far  = rate.high.slice(3).reduce((a,b)=>a+b,0)/3;
  const lowNear = rate.low.slice(0,3).reduce((a,b)=>a+b,0)/3;
  const lowFar  = rate.low.slice(3).reduce((a,b)=>a+b,0)/3;
  const total = coinByPos.reduce((a,b)=>a+b,0);
  out.stones = { byWater:rate, highNear:+near.toFixed(4), highFar:+far.toFixed(4),
    lowNear:+lowNear.toFixed(4), lowFar:+lowFar.toFixed(4),
    coinShare:coinByPos.map(x => +(x/total).toFixed(4)) };
})();

/* ---- 4. 正确答案三个位置是否均匀（防内联泄漏） ---- */
(function(){
  const { F } = load();
  const pos = [0,0,0]; let optionsOk = 0, total = 0;
  for (let d = 1; d <= 6000; d++){
    const q = F.riddle(d);
    if (!q) continue;
    total++;
    pos[q.answer]++;
    if (q.options.length === 3 && q.options[q.answer] === q.who &&
        new Set(q.options).size === 3) optionsOk++;
  }
  out.riddle = { total:total, pos:pos, posRate:pos.map(x => +(x/total).toFixed(4)),
    optionsOk:optionsOk, allConsistent:optionsOk === total };
})();

/* ---- 5. 真实玩法路径：只出不进，日封顶，跨天重置 ---- */
(function(){
  const { F, state } = load();
  let capViolations = 0, maxGain = 0, totalGain = 0, spent = 0, days = 0;
  let flipOk = 0, answerOk = 0, listenOk = 0;
  for (let d = 1; d <= 2000; d++){
    state.day = d; F.tickDay();
    const before = state.coins;
    for (const i of [0,1,2]) { const r = F.flip(i); if (r.ok) flipOk++; spent += 0; }
    if (F.event(d)){
      const q = F.riddle(d);
      const r = F.answer(q ? q.answer : 0);
      if (r.ok) answerOk++;
    } else { if (F.listen().ok) listenOk++; }
    const gain = state.coins - before;
    if (gain > 60) capViolations++;
    if (gain > maxGain) maxGain = gain;
    totalGain += gain; days++;
  }
  out.econ = { days:days, totalGain:totalGain, maxGain:maxGain, capViolations:capViolations,
    spent:spent, flipOk:flipOk, answerOk:answerOk, listenOk:listenOk,
    avgPerDay:+(totalGain/days).toFixed(2), coinsInt:Number.isInteger(state.coins) };
})();

/* ---- 6. 单日强行高分（守卫证红：临时放大单次给钱与总封顶） ---- */
(function(){
  const { F, state, DATA } = load();
  DATA.FX48_CFG.findCoinMax = 9999;
  DATA.FX48_CFG.answerCoin = 9999;
  state.day = 8; F.tickDay();               /* 花舞节，确保广场有题可答 */
  const before = state.coins;
  for (const i of [0,1,2]) F.flip(i);
  const q = F.riddle(8); F.answer(q ? q.answer : 0);
  const gain = state.coins - before;
  const today = F.ensure().coinsToday;
  /* 证红：把封顶临时抬到极大，同一条路径必须明显超过 60 */
  const saved = DATA.FX48_CFG.dailyCoinCap;
  DATA.FX48_CFG.dailyCoinCap = 1000000000;
  state.day = 48; F.tickDay();             /* 48 与 8 同属四十天轮回的同一节庆 */
  const b2 = state.coins;
  for (const i of [0,1,2]) F.flip(i);
  const q2 = F.riddle(48); F.answer(q2 ? q2.answer : 0);
  const unclamped = state.coins - b2;
  DATA.FX48_CFG.dailyCoinCap = saved;
  out.capGuard = { gain:gain, cap:60, clamped:gain <= 60, today:today,
    unclamped:unclamped, guardGoesRed:unclamped > 60 };
})();

/* ---- 7. state() 脱敏 + 现实节日只读 ---- */
(function(){
  const { F, state, Season } = load();
  state.day = 8; F.tickDay();
  Season._real = { name:'元宵', emoji:'🏮', line:'葛掌柜煮了一大锅汤圆。' };
  const s = F.state();
  const raw = JSON.stringify(s);
  const q = F.riddle(8);
  out.desensitize = {
    riddleKeys:Object.keys(s.riddle || {}).sort(),
    hasAnswer:s.riddle && ('answer' in s.riddle),
    hasWho:s.riddle && ('who' in s.riddle),
    /* 答题前的快照里不能出现正确答案索引 */
    leaksAnswerIndex:raw.indexOf('"answer"') >= 0,
    realFest:s.real && s.real.name,
    realLine:s.real && s.real.line,
    eventName:s.event && s.event.name,
    seenTarget:s.seenTarget,
    correctName:q.who
  };
})();

/* ---- 8. 脏档与跨天 ---- */
(function(){
  const { F, state } = load();
  const f = F.ensure();
  f.day = NaN; f.coinsToday = 'oops'; f.flipped = 'bad'; f.results = [];
  f.river = null; f.square = { answers:Infinity }; f.journal = 'no'; f.seen = 7;
  let threw = '';
  try {
    state.day = 900; F.tickDay();
    const s = F.state();
    out.dirty = { ok:true, coinsToday:F.ensure().coinsToday,
      flippedIsArray:Array.isArray(F.ensure().flipped),
      journalIsArray:Array.isArray(F.ensure().journal),
      seen:typeof s.seen, coinsInt:Number.isInteger(state.coins) };
  } catch(e){ out.dirty = { ok:false, threw:String(e && e.stack || e).slice(0, 300) }; }
  if (threw) out.dirty.threw = threw;
})();

console.log(JSON.stringify(out, null, 2));
