/* =========================================================
   world46.js —— FX4.6「谷口夜市」规则层（无 DOM）
   三个摊位，一条赔率通式：odds = payout / p，p = w / Σw。
   押一位、押九格里的任意三格，期望都是 payout（0.90）。
   玩家挑的是风险偏好，不是找漏洞。
   布偶机只出不进：夹到的东西进柜子，不能卖，不能换钱。
   「今晚热闹」是定数，只多给印花和一句话，不动赔率。
   不包装任何既有函数 —— 热路径一律不碰。
   加载顺序：world45.js 之后、boot.js 之前。
   ========================================================= */
'use strict';

const FX46 = {
  SCENE:'festival',
  D(){ return (typeof DATA !== 'undefined' && DATA) ? DATA : null; },
  W(){ try { return (typeof World !== 'undefined' && World && World.w) ? World.w() : null; } catch(e){ return null; } },
  num(v, d){ const n = Number(v); return isFinite(n) ? n : (d === undefined ? 0 : d); },
  cfg(){ const D = this.D(); return (D && D.FX46_CFG) || {}; },
  txt(k, d){ const D = this.D(), t = (D && D.FX46_TEXTS) || {}; return t[k] === undefined ? (d || '') : t[k]; },
  fmt(key, vars, fallback){
    let s = this.txt(key, fallback || '');
    const o = vars || {};
    Object.keys(o).forEach(k => { s = s.split('{' + k + '}').join(String(o[k])); });
    return s;
  },
  day(){ try { return Math.max(1, Math.floor(this.num((typeof state !== 'undefined' && state) ? state.day : 1, 1))); } catch(e){ return 1; } },
  coins(){ try { return Math.max(0, this.num(state.coins, 0)); } catch(e){ return 0; } },
  addCoins(n){
    n = Math.round(this.num(n, 0)); if (!n) return 0;
    try { state.coins = this.coins() + n; } catch(e){ return 0; }
    return n;
  },
  takeCoins(n){
    n = Math.round(this.num(n, 0)); if (n <= 0) return false;
    if (this.coins() < n) return false;
    try { state.coins = this.coins() - n; } catch(e){ return false; }
    return true;
  },
  hash(s){
    let h = 2166136261;
    s = String(s);
    for (let i = 0; i < s.length; i++){
      h ^= s.charCodeAt(i);
      h = (h + (h << 1) + (h << 4) + (h << 7) + (h << 8) + (h << 24)) >>> 0;
    }
    return h >>> 0;
  },
  rnd(salt){
    let h = this.hash(String(this.cfg().salt || 'fx46fair') + ':' + salt);
    /* 连续局号只差末位数字时，FNV-1a 的高位几乎不动，
       同一天连开几场会总落在同一档（赢格偏向当中那格，能稳定套利）。
       取数之前补一层雪崩，把相邻 seed 彻底打散。 */
    h ^= h >>> 16; h = Math.imul(h, 2246822507) >>> 0;
    h ^= h >>> 13; h = Math.imul(h, 3266489909) >>> 0;
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  },
  note(msg){ try { if (typeof toast === 'function' && msg) toast(msg); } catch(e){} },
  lines(kind){ const D = this.D(), l = (D && D.FX46_LINES) || {}; return Array.isArray(l[kind]) ? l[kind] : []; },
  line(kind, seed){
    const a = this.lines(kind);
    return a.length ? String(a[this.hash('fx46line:' + kind + ':' + seed) % a.length] || '') : '';
  },

  /* ---------------- 存档 ---------------- */
  ensure(){
    const w = this.W(); if (!w) return null;
    if (!w.fx46 || typeof w.fx46 !== 'object' || Array.isArray(w.fx46)) w.fx46 = {};
    const f = w.fx46;
    if (typeof f.day !== 'number') f.day = 0;
    if (typeof f.stamps !== 'number') f.stamps = 0;
    if (typeof f.stampsTotal !== 'number') f.stampsTotal = 0;
    if (typeof f.stampsToday !== 'number') f.stampsToday = 0;
    if (typeof f.theme !== 'boolean') f.theme = false;
    if (!f.collection || typeof f.collection !== 'object' || Array.isArray(f.collection)) f.collection = {};
    if (!Array.isArray(f.journal)) f.journal = [];
    if (!f.daily || typeof f.daily !== 'object') f.daily = {};
    if (typeof f.daily.day !== 'number') f.daily.day = 0;
    if (typeof f.daily.stake !== 'number') f.daily.stake = 0;
    if (typeof f.daily.win !== 'number') f.daily.win = 0;
    if (!f.claw || typeof f.claw !== 'object') f.claw = {};
    if (typeof f.claw.day !== 'number') f.claw.day = 0;
    if (typeof f.claw.plays !== 'number') f.claw.plays = 0;
    if (typeof f.claw.miss !== 'number') f.claw.miss = 0;
    if (typeof f.claw.machine !== 'number') f.claw.machine = 0;
    if (!f.race || typeof f.race !== 'object') f.race = {};
    if (typeof f.race.day !== 'number') f.race.day = 0;
    if (typeof f.race.bets !== 'number') f.race.bets = 0;
    if (!f.race.last) f.race.last = null;
    if (!Array.isArray(f.race.history)) f.race.history = [];
    if (!f.toss || typeof f.toss !== 'object') f.toss = {};
    if (typeof f.toss.day !== 'number') f.toss.day = 0;
    if (typeof f.toss.bets !== 'number') f.toss.bets = 0;
    if (!Array.isArray(f.toss.picks)) f.toss.picks = [];
    if (!f.toss.last) f.toss.last = null;
    if (!Array.isArray(f.toss.history)) f.toss.history = [];
    if (!f.buzz || typeof f.buzz !== 'object') f.buzz = {};
    if (typeof f.buzz.day !== 'number') f.buzz.day = 0;
    if (!f.buzz.hot) f.buzz.hot = 'claw';
    return f;
  },
  tickDay(){
    const f = this.ensure(); if (!f) return false;
    const d = this.day();
    if (f.day === d) return false;
    f.day = d;
    f.stampsToday = 0;
    f.daily.day = d; f.daily.stake = 0; f.daily.win = 0;
    f.claw.day = d; f.claw.plays = 0; f.claw.miss = 0;
    f.race.day = d; f.race.bets = 0;
    f.toss.day = d; f.toss.bets = 0; f.toss.picks = [];
    this.buzz(d, f);
    return true;
  },

  /* ---------------- 今晚哪摊热闹 ---------------- */
  buzz(day, f){
    f = f || this.ensure(); if (!f) return { hot:'claw', levels:{}, line:'' };
    day = this.num(day, this.day());
    const stalls = ['claw','race','toss'];
    const hot = stalls[this.hash('fx46hot:' + day) % stalls.length];
    const levels = {};
    stalls.forEach(s => { levels[s] = (s === hot ? 2 : (this.hash('fx46lvl:' + day + ':' + s) % 2)); });
    const line = this.line('buzz' + hot.charAt(0).toUpperCase() + hot.slice(1), day);
    if (f.buzz.day !== day){ f.buzz.day = day; f.buzz.hot = hot; f.buzz.levels = levels; }
    return { hot:hot, levels:levels, line:line };
  },

  /* ---------------- 一条通式 ---------------- */
  payout(){ return Math.min(1, Math.max(0, this.num(this.cfg().payout, 0.90))); },
  oddsOf(weights){
    const ws = (weights || []).map(x => Math.max(0.001, this.num(x, 1)));
    const S = ws.reduce((a, b) => a + b, 0);
    if (!S) return ws.map(() => 1);
    return ws.map(w => this.payout() * S / w);
  },
  winnerOf(weights, seed){
    const ws = (weights || []).map(x => Math.max(0.001, this.num(x, 1)));
    const S = ws.reduce((a, b) => a + b, 0);
    if (!S) return 0;
    const r = this.rnd('win:' + seed);
    let acc = 0;
    for (let i = 0; i < ws.length; i++){
      acc += ws[i] / S;
      if (r < acc) return i;
    }
    return ws.length - 1;
  },
  dailyCap(){ return Math.max(0, this.num(this.cfg().dailyStakeCap, 1200)); },
  canStake(n){
    const f = this.ensure(); if (!f) return false;
    this.tickDay();
    return (this.num(f.daily.stake, 0) + Math.max(0, this.num(n, 0))) <= this.dailyCap();
  },
  bookStake(n, back){
    const f = this.ensure(); if (!f) return;
    f.daily.stake = this.num(f.daily.stake, 0) + Math.max(0, this.num(n, 0));
    f.daily.win = this.num(f.daily.win, 0) + Math.max(0, this.num(back, 0));
  },
  econState(){
    const f = this.ensure(); if (!f) return { stake:0, win:0, net:0, cap:this.dailyCap() };
    this.tickDay();
    return { stake:this.num(f.daily.stake, 0), win:this.num(f.daily.win, 0),
             net:this.num(f.daily.win, 0) - this.num(f.daily.stake, 0), cap:this.dailyCap() };
  },

  /* ---------------- 印花与手札 ---------------- */
  addStamps(n){
    const f = this.ensure(); if (!f) return 0;
    this.tickDay();
    const max = Math.max(0, this.num(this.cfg().stampDailyMax, 12));
    const got = Math.max(0, Math.min(Math.floor(this.num(n, 0)), Math.max(0, max - this.num(f.stampsToday, 0))));
    if (!got) return 0;
    f.stamps = this.num(f.stamps, 0) + got;
    f.stampsTotal = this.num(f.stampsTotal, 0) + got;
    f.stampsToday = this.num(f.stampsToday, 0) + got;
    return got;
  },
  journalPush(kind, text){
    const f = this.ensure(); if (!f || !text) return false;
    if (f.journal.some(j => j && j.kind === kind && j.day === this.day())) return false;
    f.journal.unshift({ day:this.day(), kind:String(kind), text:String(text) });
    const keep = Math.max(1, this.num(this.cfg().journalKeep, 24));
    if (f.journal.length > keep) f.journal.length = keep;
    return true;
  },
  journal(){ const f = this.ensure(); return f ? f.journal.slice() : []; },

  /* ---------------- 布偶机 ---------------- */
  plushes(){ const D = this.D(); return Array.isArray(D && D.FX46_PLUSH) ? D.FX46_PLUSH : []; },
  series(){ const D = this.D(); return Array.isArray(D && D.FX46_SERIES) ? D.FX46_SERIES : []; },
  plush(id){ return this.plushes().find(p => p && p.id === String(id)) || null; },
  machines(day){
    day = this.num(day, this.day());
    const D = this.D(), names = (D && D.FX46_MACHINE_NAMES) || [];
    const ser = this.series();
    const count = Math.max(1, this.num(this.cfg().clawMachines, 3));
    const loose = this.hash('fx46loose:' + day) % count;
    const out = [];
    for (let i = 0; i < count; i++){
      const s = ser.length ? ser[(this.hash('fx46ser:' + day + ':' + i) + i) % ser.length] : null;
      let hint = this.txt('clawHintPlain', '');
      let delta = 0;
      if (i === loose){ hint = this.txt('clawHintLoose', ''); delta = this.num(this.cfg().clawHintStep, 0.07); }
      else if (i === (loose + 1) % count){ hint = this.txt('clawHintTight', ''); delta = -this.num(this.cfg().clawHintStep, 0.07); }
      out.push({ i:i, id:'m' + i, name:names[i] || ('第 ' + (i + 1) + ' 台'),
                 series:s ? s.id : '', seriesName:s ? s.name : '', hint:hint, delta:delta });
    }
    return out;
  },
  clawRate(m, f){
    const b = this.buzz(this.day(), f);
    let r = this.num(this.cfg().clawBase, 0.34) + this.num(m && m.delta, 0);
    if (b.hot === 'claw') r += 0.05;
    return Math.max(0.05, Math.min(0.85, r));
  },
  collection(){ const f = this.ensure(); return f ? f.collection : {}; },
  owned(id){ const c = this.collection(); return Math.max(0, Math.floor(this.num(c[String(id)], 0))); },
  seriesDone(sid){
    const list = this.plushes().filter(p => p.series === String(sid));
    return list.length > 0 && list.every(p => this.owned(p.id) > 0);
  },
  clawPickPlush(sid, seed){
    const f = this.ensure(); if (!f) return null;
    let pool = this.plushes().filter(p => p.series === String(sid));
    if (!pool.length) pool = this.plushes();
    if (!pool.length) return null;
    const fresh = pool.filter(p => this.owned(p.id) === 0);
    const use = fresh.length ? fresh : pool;
    return use[this.hash('fx46plush:' + seed) % use.length];
  },
  clawPlay(machineIdx){
    const f = this.ensure(); if (!f) return { ok:false };
    this.tickDay();
    const cost = Math.max(1, Math.round(this.num(this.cfg().clawCost, 30)));
    const maxPlays = Math.max(1, this.num(this.cfg().clawPlaysPerDay, 12));
    if (f.claw.plays >= maxPlays) return { ok:false, why:'day' };
    if (!this.canStake(cost)) return { ok:false, why:'cap' };
    if (!this.takeCoins(cost)) return { ok:false, why:'coins' };
    const ms = this.machines(this.day());
    const i = Math.floor(this.num(machineIdx, 0));
    const m = ms[i] || ms[0];
    f.claw.machine = m ? m.i : 0;
    f.claw.plays += 1;
    this.bookStake(cost, 0);
    const pity = Math.max(2, Math.floor(this.num(this.cfg().clawPity, 9)));
    const forced = (f.claw.miss + 1) >= pity;
    const r = this.rnd('claw:' + this.day() + ':' + f.claw.plays + ':' + (m ? m.i : 0));
    const hit = forced || r < this.clawRate(m, f);
    let plush = null, line = '', setDone = '', stamps = 0;
    if (hit){
      plush = this.clawPickPlush(m ? m.series : '', this.day() + ':' + f.claw.plays);
      if (plush) f.collection[plush.id] = this.owned(plush.id) + 1;
      f.claw.miss = 0;
      stamps = this.addStamps(this.num(this.cfg().stampOnHit, 2));
      line = forced ? this.line('clawPity', this.day() + ':' + f.claw.plays) : this.line('clawHit', this.day() + ':' + f.claw.plays);
      this.journalPush('first', this.txt('journalFirst', ''));
      if (forced) this.journalPush('pity', this.txt('journalPity', ''));
      if (plush && this.seriesDone(plush.series)){
        const s = this.series().find(x => x.id === plush.series);
        setDone = s ? s.done : '';
        this.journalPush('set:' + plush.series, setDone || this.txt('journalSet', ''));
      }
    } else {
      f.claw.miss += 1;
      stamps = this.addStamps(this.num(this.cfg().stampOnMiss, 1));
      line = this.line('clawMiss', this.day() + ':' + f.claw.plays);
    }
    return { ok:true, hit:hit, forced:forced, plush:plush ? {
               id:plush.id, name:plush.name, emoji:plush.emoji, line:plush.line, series:plush.series } : null,
             stamps:stamps, line:line, setDone:setDone, miss:f.claw.miss, cost:cost };
  },
  clawState(){
    const f = this.ensure(); if (!f) return { plays:0, miss:0, machine:0, cost:0, max:0 };
    this.tickDay();
    return { plays:f.claw.plays, miss:f.claw.miss, machine:f.claw.machine,
             cost:Math.max(1, this.num(this.cfg().clawCost, 30)),
             max:Math.max(1, this.num(this.cfg().clawPlaysPerDay, 12)),
             pity:Math.max(2, this.num(this.cfg().clawPity, 9)) };
  },

  /* ---------------- 萝卜杯 ---------------- */
  runners(){ const D = this.D(); return Array.isArray(D && D.FX46_RUNNERS) ? D.FX46_RUNNERS : []; },
  raceCard(day, idx){
    day = this.num(day, this.day()); idx = Math.max(0, Math.floor(this.num(idx, 0)));
    const rs = this.runners();
    if (!rs.length) return { runners:[], odds:[], winner:'', winnerIdx:-1, gossip:[], beats:[] };
    const seed = day + ':' + idx;
    const ws = rs.map((r, i) => Math.max(4, this.num(r.weight, 20) + (this.hash('fx46rw:' + seed + ':' + i) % 9) - 4));
    const odds = this.oddsOf(ws);
    const wi = this.winnerOf(ws, 'race:' + seed);
    const winner = rs[wi];
    const G = (this.D() && this.D().FX46_GOSSIP) || {};
    const pick = (arr, salt) => (Array.isArray(arr) && arr.length) ? String(arr[this.hash('fx46g:' + salt + ':' + seed) % arr.length]) : '';
    const tip = pick(G.tip, 'tip').split('{n}').join(winner ? winner.name : '');
    const raw = [
      { k:'tip',   t:tip },
      { k:'vague', t:pick(G.vague, 'vague') },
      { k:'noise', t:pick(G.noise, 'noise') }
    ];
    const gossip = raw.map((x, i) => ({ x:x, k:this.hash('fx46gorder:' + seed + ':' + i) }))
      .sort((a, b) => a.k - b.k).map(o => o.x.t).filter(Boolean);
    const BN = rs.map(r => r.name);
    const templates = (this.D() && Array.isArray(this.D().FX46_RACE_BEATS)) ? this.D().FX46_RACE_BEATS : [];
    const beats = templates.map(t => String(t)
      .split('{a}').join(winner ? winner.name : '')
      .split('{b}').join(BN[(wi + 1) % BN.length] || '')
      .split('{c}').join(BN[(wi + 2) % BN.length] || '')
      .split('{w}').join(winner ? winner.name : ''));
    return { runners:rs.map((r, i) => Object.assign({}, r, { odds:odds[i], p:ws[i] })),
             odds:odds, winner:winner ? winner.id : '', winnerIdx:wi,
             winnerName:winner ? winner.name : '', gossip:gossip, beats:beats, seed:seed };
  },
  raceState(){
    const f = this.ensure(); if (!f) return { bets:0, max:0, last:null, history:[], card:null };
    this.tickDay();
    return { bets:f.race.bets, max:Math.max(1, this.num(this.cfg().raceBetsPerDay, 3)),
             min:this.num(this.cfg().raceMin, 50), maxBet:this.num(this.cfg().raceMax, 400),
             last:f.race.last, history:f.race.history.slice(), card:this.raceCard(this.day(), f.race.bets) };
  },
  raceBet(stake, runnerId){
    const f = this.ensure(); if (!f) return { ok:false };
    this.tickDay();
    const c = this.cfg();
    const min = this.num(c.raceMin, 50), max = this.num(c.raceMax, 400);
    if (f.race.bets >= this.num(c.raceBetsPerDay, 3)) return { ok:false, why:'day' };
    stake = Math.round(this.num(stake, 0));
    if (stake < min) return { ok:false, why:'min', min:min };
    if (stake > max) return { ok:false, why:'max', max:max };
    if (!this.canStake(stake)) return { ok:false, why:'cap' };
    const card = this.raceCard(this.day(), f.race.bets);
    const i = card.runners.findIndex(r => r.id === String(runnerId));
    if (i < 0) return { ok:false, why:'bad' };
    if (!this.takeCoins(stake)) return { ok:false, why:'coins' };
    const hit = i === card.winnerIdx;
    const back = hit ? Math.round(stake * card.odds[i]) : 0;
    if (back > 0) this.addCoins(back);
    this.bookStake(stake, back);
    f.race.bets += 1;
    const longshot = hit && card.odds[i] >= 3;
    if (longshot) this.journalPush('long', this.txt('journalLong', ''));
    const rec = { day:this.day(), idx:f.race.bets, stake:stake, pick:String(runnerId),
                  winner:card.winner, winnerName:card.winnerName, hit:hit, back:back,
                  odds:card.odds[i], beats:card.beats, longshot:longshot,
                  line:this.line(hit ? 'raceWin' : 'raceLose', this.day() + ':' + f.race.bets) };
    f.race.last = rec;
    f.race.history.unshift(rec);
    const keep = Math.max(1, this.num(c.historyKeep, 12));
    if (f.race.history.length > keep) f.race.history.length = keep;
    return { ok:true, hit:hit, back:back, winner:card.winner, winnerName:card.winnerName,
             odds:card.odds[i], beats:card.beats, longshot:longshot, line:rec.line, line2:'' };
  },

  /* ---------------- 滚球摊 ---------------- */
  cells(){ const D = this.D(); return Array.isArray(D && D.FX46_CELLS) ? D.FX46_CELLS : []; },
  tossCard(day, idx){
    day = this.num(day, this.day()); idx = Math.max(0, Math.floor(this.num(idx, 0)));
    const cs = this.cells();
    if (!cs.length) return { cells:[], odds:[], winner:'', winnerIdx:-1 };
    const seed = day + ':' + idx;
    const ws = cs.map((c, i) => Math.max(2, this.num(c.weight, 10) + (this.hash('fx46cw:' + seed + ':' + i) % 5) - 2));
    const odds = this.oddsOf(ws);
    const wi = this.winnerOf(ws, 'toss:' + seed);
    return { cells:cs.map((c, i) => Object.assign({}, c, { odds:odds[i], p:ws[i] })),
             odds:odds, winner:cs[wi].id, winnerIdx:wi, winnerName:cs[wi].name, seed:seed };
  },
  tossState(){
    const f = this.ensure(); if (!f) return { bets:0, max:0, picks:[], last:null, card:null };
    this.tickDay();
    return { bets:f.toss.bets, max:Math.max(1, this.num(this.cfg().tossBetsPerDay, 4)),
             min:this.num(this.cfg().tossMin, 30), maxBet:this.num(this.cfg().tossMax, 300),
             pickMax:Math.max(1, this.num(this.cfg().tossPickMax, 3)),
             picks:f.toss.picks.slice(), last:f.toss.last, card:this.tossCard(this.day(), f.toss.bets) };
  },
  tossToggle(id){
    const f = this.ensure(); if (!f) return [];
    this.tickDay();
    const key = String(id);
    if (!this.cells().some(c => c.id === key)) return f.toss.picks.slice();
    const max = Math.max(1, this.num(this.cfg().tossPickMax, 3));
    const at = f.toss.picks.indexOf(key);
    if (at >= 0) f.toss.picks.splice(at, 1);
    else if (f.toss.picks.length < max) f.toss.picks.push(key);
    return f.toss.picks.slice();
  },
  tossClear(){ const f = this.ensure(); if (f) f.toss.picks = []; return []; },
  tossBet(stake, picks){
    const f = this.ensure(); if (!f) return { ok:false };
    this.tickDay();
    const c = this.cfg();
    const min = this.num(c.tossMin, 30), max = this.num(c.tossMax, 300);
    if (f.toss.bets >= this.num(c.tossBetsPerDay, 4)) return { ok:false, why:'day' };
    stake = Math.round(this.num(stake, 0));
    if (stake < min) return { ok:false, why:'min', min:min };
    if (stake > max) return { ok:false, why:'max', max:max };
    const want = Array.isArray(picks) && picks.length ? picks : f.toss.picks;
    const uniq = [];
    (want || []).forEach(x => { const k = String(x); if (uniq.indexOf(k) < 0) uniq.push(k); });
    const maxPick = Math.max(1, this.num(c.tossPickMax, 3));
    if (!uniq.length) return { ok:false, why:'need' };
    if (uniq.length > maxPick) return { ok:false, why:'pickMax', max:maxPick };
    const card = this.tossCard(this.day(), f.toss.bets);
    if (uniq.some(k => !card.cells.some(x => x.id === k))) return { ok:false, why:'bad' };
    if (!this.canStake(stake)) return { ok:false, why:'cap' };
    /* 总注额拆到各格，余数给第一格，保证分毫不差 */
    const k = uniq.length, unit = Math.floor(stake / k), rest = stake - unit * k;
    const units = uniq.map((id, j) => ({ id:id, n:unit + (j === 0 ? rest : 0) }));
    if (!this.takeCoins(stake)) return { ok:false, why:'coins' };
    let back = 0, hitUnit = 0;
    units.forEach(u => {
      const i = card.cells.findIndex(x => x.id === u.id);
      if (i === card.winnerIdx){ hitUnit = u.n; back = Math.round(u.n * card.odds[i]); }
    });
    if (back > 0) this.addCoins(back);
    this.bookStake(stake, back);
    f.toss.bets += 1;
    f.toss.picks = [];
    if (k >= 2) this.journalPush('split', this.txt('journalSplit', ''));
    const rec = { day:this.day(), idx:f.toss.bets, stake:stake, picks:uniq.slice(), k:k,
                  unit:unit, winner:card.winner, winnerName:card.winnerName,
                  hit:back > 0, back:back, hitUnit:hitUnit,
                  line:this.line(back > 0 ? 'tossWin' : 'tossLose', this.day() + ':' + f.toss.bets) };
    f.toss.last = rec;
    f.toss.history.unshift(rec);
    const keep = Math.max(1, this.num(c.historyKeep, 12));
    if (f.toss.history.length > keep) f.toss.history.length = keep;
    return { ok:true, hit:rec.hit, back:back, winner:card.winner, winnerName:card.winnerName,
             unit:unit, k:k, line:rec.line };
  },

  /* ---------------- 印花兑换：只换内容 ---------------- */
  boothCosts(){
    const c = this.cfg();
    return { note:Math.max(1, this.num(c.boothNote, 8)),
             theme:Math.max(1, this.num(c.boothTheme, 20)),
             replay:Math.max(1, this.num(c.boothReplay, 4)) };
  },
  boothRedeem(kind){
    const f = this.ensure(); if (!f) return { ok:false };
    this.tickDay();
    const costs = this.boothCosts(), k = String(kind);
    if (!(k in costs)) return { ok:false, why:'bad' };
    const cost = costs[k];
    if (this.num(f.stamps, 0) < cost) return { ok:false, why:'stamps', need:cost };
    f.stamps = this.num(f.stamps, 0) - cost;
    let line = '';
    if (k === 'note'){
      const b = this.buzz(this.day(), f);
      const key = 'buzz' + b.hot.charAt(0).toUpperCase() + b.hot.slice(1);
      line = this.line(key, 'booth:' + this.day() + ':' + f.stamps) || this.txt('boothGot', '');
      this.journalPush('booth', line);
    } else if (k === 'theme'){
      f.theme = true;
      line = this.txt('boothThemeOn', '');
    } else if (k === 'replay'){
      f.claw.plays = Math.max(0, this.num(f.claw.plays, 0) - 1);
      line = this.txt('boothGot', '');
    }
    return { ok:true, kind:k, cost:cost, line:line };
  },
  boothState(){
    const f = this.ensure(); if (!f) return { stamps:0, theme:false, costs:this.boothCosts() };
    this.tickDay();
    return { stamps:this.num(f.stamps, 0), theme:!!f.theme, costs:this.boothCosts(),
             today:this.num(f.stampsToday, 0), max:this.num(this.cfg().stampDailyMax, 12) };
  },

  /* ---------------- 装配：只挂 Hooks，不碰任何既有函数 ---------------- */
  install(){
    try { this.ensure(); this.tickDay(); } catch(e){ console.warn('[fx46 ensure]', e); }
    try {
      if (typeof Hooks !== 'undefined' && Hooks && typeof Hooks.on === 'function'){
        Hooks.on('loaded', () => { try { this.ensure(); this.tickDay(); } catch(e){} });
        Hooks.on('newDay', () => { try { this.ensure(); this.tickDay(); } catch(e){} });
        Hooks.on('stateReset', () => { try { this.ensure(); this.tickDay(); } catch(e){} });
      }
    } catch(e){ console.warn('[fx46 hooks]', e); }
    return true;
  }
};

if (typeof window !== 'undefined') window.FX46 = FX46;
