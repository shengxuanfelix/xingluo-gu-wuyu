/* =========================================================
   world25.js —— FX2.7 规则层 FX29
   纯规则，无 DOM。负责：
   · 股票行情（随机游走 + 均值回归 + 小镇发展基本面 + 气氛偏置）
   · 金币买卖、持仓、成交单
   · 久留美的台词调度
   · 小地图搜索、背包速卖
   · 三项老问题的规则侧包装：鱼塘投鱼、赌场金币、NPC 查表
   幂等包装：所有 _fx29Wrapped 标记保证重复加载不套娃
   ========================================================= */
'use strict';

const FX29 = {
  D(){ return (typeof DATA !== 'undefined' && DATA) ? DATA : null; },
  W(){ try { return (typeof World !== 'undefined' && World && World.w) ? World.w() : null; } catch(e){ return null; } },
  day(){
    try { return Math.max(1, Math.floor(Number((typeof state !== 'undefined' && state.day) || 1))); }
    catch(e){ return 1; }
  },
  num(v, d){ const n = Number(v); return isFinite(n) ? n : (d || 0); },

  /* ---------------- 存档 ---------------- */
  ensure(){
    const w = this.W(); if (!w) return null;
    if (!w.fx29 || typeof w.fx29 !== 'object' || Array.isArray(w.fx29)) w.fx29 = {};
    const f = w.fx29;
    if (!f.prices || typeof f.prices !== 'object' || Array.isArray(f.prices)) f.prices = {};
    if (!f.history || typeof f.history !== 'object' || Array.isArray(f.history)) f.history = {};
    if (!f.portfolio || typeof f.portfolio !== 'object' || Array.isArray(f.portfolio)) f.portfolio = {};
    if (!f.log || !Array.isArray(f.log)) f.log = [];
    if (!f.stats || typeof f.stats !== 'object' || Array.isArray(f.stats)) f.stats = {};
    if (!f.kurumi || typeof f.kurumi !== 'object' || Array.isArray(f.kurumi)) f.kurumi = {};
    if (typeof f.day !== 'number') f.day = 0;
    if (typeof f.tradedToday !== 'number') f.tradedToday = 0;
    if (typeof f.tradeDay !== 'number') f.tradeDay = 0;
    if (typeof f.dev !== 'number') f.dev = this.D().FX29_CFG.startIndex;
    if (typeof f.lastLine !== 'string') f.lastLine = '';
    if (typeof f.lastLineDay !== 'number') f.lastLineDay = 0;
    if (typeof f.seenFirst !== 'boolean') f.seenFirst = false;
    if (typeof f.firstBuy !== 'boolean') f.firstBuy = false;
    if (typeof f.firstSell !== 'boolean') f.firstSell = false;
    return f;
  },

  stocks(){ const D = this.D(); return (D && Array.isArray(D.FX29_STOCKS)) ? D.FX29_STOCKS : []; },
  stock(sym){ return this.stocks().find(s => s.sym === sym) || null; },
  cfg(k, d){ const c = this.D().FX29_CFG || {}; return c[k] === undefined ? d : c[k]; },

  /* ---------------- 确定性伪随机 ----------------
     同一天、同一支股票、同一个种子永远得到同一个数。
     这样刷新页面不会把行情刷变，也方便回归与曲线测试。 */
  hash(str){
    let h = 2166136261 >>> 0;
    const s = String(str);
    for (let i = 0; i < s.length; i++){
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619) >>> 0;
    }
    h ^= h >>> 16; h = Math.imul(h, 2246822507) >>> 0;
    h ^= h >>> 13; h = Math.imul(h, 3266489909) >>> 0;
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  },
  noise(key){ return this.hash(key) * 2 - 1; },  // [-1, 1)

  /* ---------------- 小镇发展指数 ----------------
     只读取既有存档字段，绝不写回；缺字段一律按 0 处理。
     结果落在 [0, devMax]，产业基本面据此浮动。 */
  devIndex(){
    const w = this.W(); if (!w) return this.cfg('startIndex', 20);
    let v = this.cfg('startIndex', 20);
    try { v += Math.min(30, this.num((typeof state !== 'undefined' ? state.level : 1), 1) * 1.6); } catch(e){}
    try { v += Math.min(14, Math.log10(Math.max(1, this.num(state.coins, 0))) * 3.2); } catch(e){}
    try { v += Math.min(10, Object.keys(w.homes || {}).length * 0.4); } catch(e){}
    try { v += Math.min(8, Object.keys(w.fish || {}).length * 0.35); } catch(e){}
    try {
      const sk = w.skills || {};
      v += Math.min(10, Object.keys(sk).reduce((s,k) => s + this.num(sk[k], 0), 0) * 0.12);
    } catch(e){}
    try { v += Math.min(8, (w.npc ? Object.keys(w.npc).length : 0) * 0.3); } catch(e){}
    try { v += Math.min(6, (w.pets ? Object.keys(w.pets).length : 0) * 0.8); } catch(e){}
    try { v += Math.min(6, this.num(w.ledger && Object.keys(w.ledger.days||{}).length, 0) * 0.16); } catch(e){}
    try { v += Math.min(5, this.day() * 0.08); } catch(e){}
    return Math.max(0, Math.min(this.cfg('devMax', 100), Math.round(v * 10) / 10));
  },

  /* 单支股票的产业景气：把真实存档折算成 -1..1 的偏置 */
  industry(sym){
    const w = this.W() || {};
    const lv = k => { try { return this.num((w.skills||{})[k], 0); } catch(e){ return 0; } };
    const n = k => { try { return Object.keys(w[k]||{}).length; } catch(e){ return 0; } };
    switch(sym){
      case 'AGRI':  return Math.min(1, (lv('farming') * 0.09) + this.num((w.stats||{}).harvest, 0) * 0.0012);
      case 'FISH':  return Math.min(1, n('fish') * 0.055 + this.num((w.stats||{}).fish, 0) * 0.0015 +
                        ((w.ponds||[]).filter(p => p && p.fish).length) * 0.12);
      case 'ORE':   return Math.min(1, lv('mining') * 0.1 + this.num((w.stats||{}).mine, 0) * 0.001);
      case 'STAGE': return Math.min(1, n('diva') * 0.09 + this.num((w.stats||{}).show, 0) * 0.004);
      case 'DINER': return Math.min(1, lv('cooking') * 0.08 + this.num((w.stats||{}).dine, 0) * 0.002);
      case 'DEEP': {
        let deep = 0, wins = 0;
        try { const a = (typeof FX14 !== 'undefined' && FX14.abyss) ? FX14.abyss() : null;
              if (a){ deep = this.num(a.deep, 0); } } catch(e){}
        try { const r = (typeof FX18 !== 'undefined' && FX18.run) ? FX18.run() : null;
              if (r) wins = this.num(r.wins, 0); } catch(e){}
        return Math.min(1, deep * 0.06 + wins * 0.05);
      }
      case 'HOME':  return Math.min(1, n('homes') * 0.045 + (w.home && this.num(w.home.lv,0) ? w.home.lv * 0.05 : 0));
      case 'PET':   return Math.min(1, n('pets') * 0.13 + lv('fishing') * 0.02);
      default:      return 0;
    }
  },

  /* 基本面价格：基准价 ×（1 + 发展指数 + 产业景气） */
  fundamental(st){
    const dev = this.devIndex();
    const ind = this.industry(st.sym);
    const drift = (dev - this.cfg('startIndex', 20)) / 100 * 0.75;
    return Math.max(this.cfg('minPrice', 1), st.base * (1 + drift + ind * 0.28));
  },

  /* ---------------- 每日行情 ----------------
     现价 = 昨收 + 动量 + 随机冲击 + 向基本面回归，再夹涨跌停。
     全部用确定性 hash，绝不用 Math.random（否则刷新就变价）。 */
  rollDay(){
    const f = this.ensure(); if (!f) return false;
    const d = this.day();
    if (f.day === d) return false;
    /* 一次最多补 30 天，避免离线很久时卡住 */
    const from = Math.max(0, f.day || d - 1);
    const steps = Math.min(30, Math.max(1, d - from));
    const bias = this.biasOf(d);
    for (let k = 0; k < steps; k++){
      const day = from + k + 1;
      this.stocks().forEach(st => {
        const prev = this.num(f.prices[st.sym], st.base);
        const fund = this.fundamental(st);
        const shock = this.noise(st.sym + ':d' + day) * st.vol;
        const momentum = this.noise(st.sym + ':m' + Math.floor(day / 3)) * st.vol * 0.34;
        const pull = (fund - prev) / Math.max(1, fund) * 0.16;
        const b = bias[st.sym] || 0;
        let pct = shock + momentum + pull + b;
        const lim = this.cfg('limitPct', 0.12);
        pct = Math.max(-lim, Math.min(lim, pct));
        let next = Math.round(prev * (1 + pct) * 100) / 100;
        next = Math.max(this.cfg('minPrice', 1), next);
        f.prices[st.sym] = next;
        const h = f.history[st.sym] || (f.history[st.sym] = []);
        h.push(next);
        if (h.length > this.cfg('historyDays', 14)) h.shift();
      });
      f.day = day;
    }
    f.dev = this.devIndex();
    if (f.tradeDay !== d){ f.tradeDay = d; f.tradedToday = 0; }
    return true;
  },

  biasOf(day){
    const out = {};
    const D = this.D();
    try {
      const wx = String((typeof state !== 'undefined' && state.weather) || '');
      const table = D.FX29_BIAS || {};
      const apply = o => Object.keys(o || {}).forEach(k => { out[k] = (out[k] || 0) + o[k]; });
      if (table[wx]) apply(table[wx]);
      if (D.festival && D.festival(day)) apply(table.festival);
    } catch(e){}
    return out;
  },

  price(sym){ const f = this.ensure(); if (!f) return 0;
    const st = this.stock(sym); if (!st) return 0;
    if (f.day !== this.day()) this.rollDay();
    return this.num(f.prices[sym], st.base);
  },
  allQuotes(){
    this.rollDay();
    const f = this.ensure();
    return this.stocks().map(st => {
      const h = f.history[st.sym] || [];
      const p = this.num(f.prices[st.sym], st.base);
      const prev = h.length > 1 ? h[h.length - 2] : st.base;
      return { sym:st.sym, name:st.name, em:st.em, desc:st.desc, note:st.note,
        price:p, prev:prev, pct: prev ? (p - prev) / prev : 0,
        history:h.slice(), fund:Math.round(this.fundamental(st) * 100) / 100 };
    });
  },
  mood(){
    const q = this.allQuotes();
    if (!q.length) return 'flat';
    const avg = q.reduce((s,x) => s + x.pct, 0) / q.length;
    if (avg > 0.006) return 'up';
    if (avg < -0.006) return 'down';
    return 'flat';
  },
  news(){
    const D = this.D(), mood = this.mood();
    const pool = (D.FX29_NEWS || []).find(x => x.t === mood);
    const arr = (pool && pool.s) || ['今天没什么消息。'];
    const i = Math.floor(this.hash('news:' + this.day() + ':' + mood) * arr.length);
    return arr[Math.min(arr.length - 1, i)];
  },

  /* ---------------- 交易 ---------------- */
  feeOf(amount){ return Math.max(1, Math.round(amount * this.cfg('fee', 0.005))); },
  shares(sym){ const f = this.ensure(); return f ? this.num((f.portfolio[sym]||{}).n, 0) : 0; },
  avg(sym){ const f = this.ensure(); return f ? this.num((f.portfolio[sym]||{}).avg, 0) : 0; },
  positions(){
    const f = this.ensure(); if (!f) return [];
    return Object.keys(f.portfolio).filter(sym => this.num(f.portfolio[sym].n,0) > 0).map(sym => {
      const p = this.price(sym), n = this.num(f.portfolio[sym].n,0), avg = this.num(f.portfolio[sym].avg,0);
      return { sym:sym, name:(this.stock(sym)||{}).name || sym, n:n, avg:avg, price:p,
        value:Math.round(p*n*100)/100, pnl:Math.round((p-avg)*n*100)/100 };
    });
  },
  holdingValue(){ return Math.round(this.positions().reduce((s,x) => s + x.value, 0) * 100) / 100; },
  pnl(){ return Math.round(this.positions().reduce((s,x) => s + x.pnl, 0) * 100) / 100; },

  buy(sym, n){
    const st = this.stock(sym); if (!st) return { ok:false, msg:'没有这支' };
    const f = this.ensure(); if (!f) return { ok:false, msg:'还没准备好' };
    n = Math.max(1, Math.min(this.cfg('maxShares', 9999), Math.floor(this.num(n, 1))));
    this.rollDay();
    if (f.tradeDay !== this.day()){ f.tradeDay = this.day(); f.tradedToday = 0; }
    if (f.tradedToday >= this.cfg('maxTradesPerDay', 30)) return { ok:false, msg:'今天单子太多了，明天再来' };
    const amount = Math.round(this.price(sym) * n * 100) / 100;
    const fee = this.feeOf(amount);
    const cost = amount + fee;
    if (this.num(state.coins, 0) < cost) return { ok:false, msg:'金币不够 · 需要 ' + Math.ceil(cost) + '🪙' };
    state.coins -= cost;
    const pos = f.portfolio[sym] || (f.portfolio[sym] = { n:0, avg:0 });
    const oldN = this.num(pos.n, 0), oldAvg = this.num(pos.avg, 0);
    pos.avg = oldN + n > 0 ? Math.round(((oldN * oldAvg) + amount) / (oldN + n) * 100) / 100 : this.price(sym);
    pos.n = oldN + n;
    f.tradedToday++;
    f.stats.buys = (f.stats.buys || 0) + 1;
    f.stats.volume = Math.round((f.stats.volume || 0) + amount);
    this.logPush({ t:'buy', sym:sym, n:n, price:this.price(sym), amount:amount, fee:fee });
    const first = !f.firstBuy; f.firstBuy = true;
    this.refreshQuiet();
    return { ok:true, n:n, cost:cost, first:first, text:'买入 ' + n + ' 股 · -' + Math.ceil(cost) + '🪙' };
  },

  sell(sym, n){
    const st = this.stock(sym); if (!st) return { ok:false, msg:'没有这支' };
    const f = this.ensure(); if (!f) return { ok:false, msg:'还没准备好' };
    const have = this.shares(sym);
    if (have <= 0) return { ok:false, msg:'手上没有这支' };
    n = Math.max(1, Math.min(have, Math.floor(this.num(n, have))));
    this.rollDay();
    if (f.tradeDay !== this.day()){ f.tradeDay = this.day(); f.tradedToday = 0; }
    if (f.tradedToday >= this.cfg('maxTradesPerDay', 30)) return { ok:false, msg:'今天单子太多了，明天再来' };
    const amount = Math.round(this.price(sym) * n * 100) / 100;
    const fee = this.feeOf(amount);
    const gain = Math.max(0, amount - fee);
    const pos = f.portfolio[sym];
    const before = this.num(pos.avg, 0);
    state.coins += gain;
    pos.n = have - n;
    if (pos.n <= 0){ pos.n = 0; pos.avg = 0; }
    f.tradedToday++;
    f.stats.sells = (f.stats.sells || 0) + 1;
    f.stats.volume = Math.round((f.stats.volume || 0) + amount);
    f.stats.realized = Math.round((f.stats.realized || 0) + (this.price(sym) - before) * n);
    this.logPush({ t:'sell', sym:sym, n:n, price:this.price(sym), amount:amount, fee:fee });
    const first = !f.firstSell; f.firstSell = true;
    this.refreshQuiet();
    return { ok:true, n:n, gain:gain, first:first,
      win:(this.price(sym) - before) >= 0, text:'卖出 ' + n + ' 股 · +' + Math.floor(gain) + '🪙' };
  },

  logPush(e){
    const f = this.ensure(); if (!f) return;
    f.log.unshift(Object.assign({ day:this.day(), at:Date.now() }, e));
    if (f.log.length > 40) f.log.length = 40;
  },
  log(){ const f = this.ensure(); return f ? f.log.slice() : []; },
  refreshQuiet(){
    try { if (typeof World !== 'undefined' && World.refresh) World.refresh(); } catch(e){}
    try { if (typeof Hooks !== 'undefined' && Hooks.fire) Hooks.fire('fx29Trade', {}); } catch(e){}
  },

  /* ---------------- 久留美台词 ---------------- */
  kurumi(){
    const D = this.D(); return D.FX29_KURUMI || {};
  },
  pickLine(pool, seed){
    const arr = Array.isArray(pool) ? pool : [];
    if (!arr.length) return '';
    const f = this.ensure();
    let i = Math.floor(this.hash(seed) * arr.length);
    i = Math.min(arr.length - 1, i);
    /* 同一天不连着重复同一句 */
    if (f && f.lastLine === arr[i] && arr.length > 1) i = (i + 1) % arr.length;
    if (f){ f.lastLine = arr[i]; f.lastLineDay = this.day(); }
    return arr[i];
  },
  kurumiLine(ctx){
    const K = this.kurumi(), f = this.ensure();
    ctx = String(ctx || 'idle');
    let pool = (K.lines || {})[ctx];
    if (!pool || !pool.length){
      if (ctx === 'idle') pool = (K.lines || {})[this.mood()] || [];
      if (!pool || !pool.length) pool = (K.lines || {}).flat || [];
    }
    return this.pickLine(pool, 'kurumi:' + ctx + ':' + this.day() + ':' + this.num((f||{}).stats && (f.stats.buys||0)+(f.stats.sells||0), 0));
  },
  kurumiTopic(id){
    const K = this.kurumi();
    const t = (K.topics || []).find(x => x.id === id);
    if (!t) return { ok:false, msg:'她没接这个话' };
    return { ok:true, label:t.label, line:this.pickLine(t.lines, 'topic:' + id + ':' + this.day()) };
  },
  hasSeen(){ const f = this.ensure(); return !!(f && f.seenFirst); },
  markSeen(){ const f = this.ensure(); if (f) f.seenFirst = true; },
  firstLines(){ const K = this.kurumi(); return (K.first || []).slice(); },

  /* ---------------- 小地图搜索 ---------------- */
  mapEntries(){
    const D = this.D(), out = [];
    const A = D.FX29_MAP_ALIASES || {};
    const scenes = (D.SCENES || []);
    scenes.forEach(s => {
      out.push({ scene:s.id, sub:'', label:s.name, em:s.emoji, desc:s.desc || '',
        keys:(A[s.id] || []).concat([s.name]) });
    });
    const st = D.FX29_SCENE || 'exchange';
    if (!out.find(x => x.scene === st)){
      out.push({ scene:st, sub:'', label:(D.FX29_TEXTS||{}).title || '证券交易所', em:'📈',
        desc:'久留美的柜台', keys:A[st] || ['股票','久留美'] });
    }
    (D.FX29_MAP_SUBS || []).forEach(x => {
      out.push({ scene:x.scene, sub:x.sub, label:x.label, em:'📍', desc:'', keys:x.keys || [x.label] });
    });
    /* 同一个「场景 + 子页」只留一条：别名表里的交易所行会与
       虚拟场景那张卡撞成两份，地图列表不该出现两个证券交易所 */
    const seen = {};
    return out.filter(x => {
      const k = x.scene + ':' + (x.sub || '');
      if (seen[k]) return false;
      seen[k] = 1;
      return true;
    });
  },
  search(q){
    const s = String(q == null ? '' : q).trim().toLowerCase();
    const all = this.mapEntries();
    if (!s) return all.filter(x => !x.sub);
    const hit = all.map(x => {
      let score = 0;
      const keys = (x.keys || []).concat([x.label, x.desc, x.scene]);
      keys.forEach(k => {
        const t = String(k || '').toLowerCase();
        if (!t) return;
        if (t === s) score = Math.max(score, 100);
        else if (t.indexOf(s) >= 0) score = Math.max(score, 60);
        else if (s.indexOf(t) >= 0 && t.length >= 2) score = Math.max(score, 30);
      });
      return { e:x, score:score };
    }).filter(o => o.score > 0).sort((a,b) => b.score - a.score || a.e.label.localeCompare(b.e.label));
    /* 同一场景 + 同一子页只留一条 */
    const seen = {}, out = [];
    hit.forEach(o => { const k = o.e.scene + ':' + o.e.sub; if (seen[k]) return; seen[k] = 1; out.push(o.e); });
    return out;
  },

  /* ---------------- 背包速卖 ---------------- */
  sellAllOf(id){
    const n = (typeof World !== 'undefined' && World.inv) ? World.inv(id) : 0;
    if (!n) return { ok:false, msg:'背包里没有这个了' };
    const g = (typeof World !== 'undefined' && World.sellItem) ? World.sellItem(id, n) : 0;
    return { ok:g > 0, n:n, gain:g, text:'卖掉 ' + n + ' 件 · +' + g + '🪙' };
  },
  sellEverything(){
    let total = 0, count = 0;
    try {
      (World.invList() || []).forEach(x => {
        if (x.item && this.num(x.item.sell, 0) > 0 && this.num(x.n, 0) > 0){
          total += World.sellItem(x.id, x.n); count += x.n;
        }
      });
    } catch(e){}
    return { ok:count > 0, count:count, gain:total, text:count ? ('卖掉 ' + count + ' 件 · +' + total + '🪙') : '背包里没有能卖的' };
  },

  /* =========================================================
     包装层：三项老问题 + 新 NPC 查表
     ========================================================= */
  patchPond(){
    if (typeof Pond === 'undefined' || !Pond || Pond.stock._fx29Wrapped) return false;
    const self = this;
    const orig = Pond.stock.bind(Pond);
    const wrapped = function(i, fishId){
      const D = (typeof DATA !== 'undefined') ? DATA : null;
      const p = this.list()[i];
      if (!p || !D) return orig(i, fishId);
      const known = D.fishById ? D.fishById(fishId) : null;
      const it = D.item ? D.item(fishId) : null;
      const have = (typeof World !== 'undefined' && World.inv) ? World.inv(fishId) : 0;
      if (have <= 0) return orig(i, fishId);
      if (p.fish){
        try { toast('这口塘里已经有鱼了'); } catch(e){}
        return;
      }
      /* 钓上来一条就投一条；鱼苗不在 DATA.FISH 里也照收。
         全程只写 ponds 状态，绝不 push 进 DATA.FISH（数量是老回归硬断言）。*/
      if (!known){
        if (it && it.kind === 'fish') return self.stockFake.call(this, i, fishId, it, Math.min(2, have));
        return orig(i, fishId);
      }
      if (have === 1) return self.stockFake.call(this, i, fishId, known, 1);
      return orig(i, fishId);
    };
    wrapped._fx29Wrapped = true;
    Pond.stock = wrapped;
    return true;
  },

  stockFake(i, fishId, meta, n){
    const p = this.list()[i]; if (!p) return;
    try {
      World.take(fishId, n);
      p.fish = fishId;
      p.n = n;
      const s0 = (meta && meta.size && Number(meta.size[0])) || 8;
      p.size = Math.round(s0 * 1.05);
      p.nextBreed = (typeof state !== 'undefined' ? state.day : 1) + (n >= 2 ? 3 : 4);
      p.feed = 0;
      if (typeof Sound !== 'undefined') Sound.play('water');
      toast('🐟 ' + (meta.name || '鱼') + ' 投塘了 · ' + (n >= 2 ? '等着看它们繁殖' : '一条也能起头，慢慢等'));
      if (typeof MapStats !== 'undefined' && MapStats.add) MapStats.add('valley','pond',1);
      World.refresh();
      if (typeof Achievements !== 'undefined') Achievements.check();
    } catch(e){}
  },

  patchNpcById(){
    if (typeof DATA === 'undefined' || !DATA.npcById || DATA.npcById._fx29Wrapped) return false;
    const K = (DATA.FX29_KURUMI || null);
    const orig = DATA.npcById;
    const wrapped = function(id){
      if (K && String(id) === K.id) return K;
      return orig(id);
    };
    wrapped._fx29Wrapped = true;
    DATA.npcById = wrapped;
    return true;
  },

  /* 赌场金币化：只改汇率，不动 Casino 的任何方法。
     老回归直接断言 buyChips/chips()/redeem 的筹码账本，包装它们会全线打歪。
     这里让 1 筹码 = 1 金币，再由 UI 层自动补币与全额取回，
     玩家从下注到结算全程只见金币。 */
  patchCasino(){
    const D = this.D();
    if (!D || !D.CASINO || this._casinoDone) return false;
    D.CASINO.chipPrice = 1;
    this._casinoDone = true;
    return true;
  },

  /* 下注前用金币自动补足，玩家不必先点「换筹码」 */
  autoFund(b){
    const w = this.W(); if (!w) return { ok:false, msg:'还没准备好' };
    const c = w.casino || (w.casino = {});
    const have = Math.max(0, Math.floor(this.num(c.chips, 0)));
    const need = Math.max(0, Math.floor(this.num(b, 0)) - have);
    if (!need) return { ok:true, added:0 };
    if (this.num((typeof state !== 'undefined' ? state.coins : 0), 0) < need)
      return { ok:false, msg:'💰 金币不够 · 需要 ' + need + '🪙' };
    try {
      state.coins -= need;
      c.chips = have + need;
      return { ok:true, added:need };
    } catch(e){ return { ok:false, msg:'这会儿换不成' }; }
  },

  /* 一键把台面上的钱全额取回金币，1:1、无折价、无每日限制 */
  cashAll(){
    const w = this.W(); if (!w || !w.casino) return { ok:false, msg:'台面上没有钱' };
    const n = Math.max(0, Math.floor(this.num(w.casino.chips, 0)));
    if (!n) return { ok:false, msg:'台面上没有钱' };
    try {
      w.casino.chips = 0;
      state.coins += n;
      try { toast('💰 取回 ' + n + ' 金币'); Sound.play('coin'); } catch(e){}
      World.refresh();
      return { ok:true, n:n };
    } catch(e){ return { ok:false, msg:'这会儿取不回' }; }
  },

  init(){
    const r = { ensure:false, pond:false, npc:false, casino:false };
    r.ensure = !!this.ensure();
    r.pond = this.patchPond();
    r.npc = this.patchNpcById();
    r.casino = this.patchCasino();
    return r;
  }
};

/* 模块内 const 不挂 window；只在明确需要被跨模块读取时暴露一个只读入口 */
if (typeof globalThis !== 'undefined') globalThis.FX29 = FX29;
