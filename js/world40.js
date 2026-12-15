/* =========================================================
   world40.js —— FX4.0「交割」规则层 FX40
   ---------------------------------------------------------
   纯规则，无 DOM。做四件事：
     1. 钱包：金币只收整数，脏值一律拒收，收支记流水
     2. 交割：当天买进的股份当天平掉只按买价退，堵住盯盘套利
     3. 风声：久留美每天一句有依据的闲话，信息能换成判断
     4. 手记：深渊与网吧的进度反馈，不剧透、不发数值奖励
   包装全部幂等并继承历史标记；不改任何既有数据表。
   加载顺序：world39.js 之后、boot.js 之前。
   ========================================================= */
'use strict';

const FX40 = {
  D(){ return (typeof DATA !== 'undefined' && DATA) ? DATA : null; },
  W(){ try { return (typeof World !== 'undefined' && World && World.w) ? World.w() : null; } catch(e){ return null; } },
  F(){ return (typeof FX29 !== 'undefined' && FX29) ? FX29 : null; },
  L(){ return (typeof FX31 !== 'undefined' && FX31) ? FX31 : null; },
  A(){ return (typeof FX18 !== 'undefined' && FX18) ? FX18 : null; },
  S(){ return (typeof FX39 !== 'undefined' && FX39) ? FX39 : null; },
  U(){ return (typeof UI !== 'undefined' && UI) ? UI : null; },
  num(v, d){ const n = Number(v); return isFinite(n) ? n : (d === undefined ? 0 : d); },
  day(){ try { return Math.max(1, Math.floor(this.num(state.day, 1))); } catch(e){ return 1; } },
  cfg(k, d){ const c = (this.D() && this.D().FX40_CFG) || {}; return c[k] === undefined ? d : c[k]; },
  txt(k, d){ const t = (this.D() && this.D().FX40_TEXTS) || {}; return t[k] || d || ''; },
  fmt(key, vars, fallback){
    let s = this.txt(key, '');
    if (!s) return fallback === undefined ? '' : fallback;
    Object.keys(vars || {}).forEach(k => { s = s.split('{' + k + '}').join(String(vars[k])); });
    return s;
  },
  hash(s){ const F = this.F(); return F ? F.hash(s) : 0.5; },

  /* ---------------- 存档 ---------------- */
  ensure(){
    const w = this.W(); if (!w) return null;
    if (!w.fx40 || typeof w.fx40 !== 'object' || Array.isArray(w.fx40)) w.fx40 = {};
    const f = w.fx40;
    if (!f.ledger || !Array.isArray(f.ledger)) f.ledger = [];
    if (!f.lot || typeof f.lot !== 'object' || Array.isArray(f.lot)) f.lot = {};
    if (typeof f.lot.day !== 'number') f.lot.day = 0;
    if (!f.lot.rows || typeof f.lot.rows !== 'object' || Array.isArray(f.lot.rows)) f.lot.rows = {};
    if (typeof f.tipDay !== 'number') f.tipDay = 0;
    if (typeof f.tipAsked !== 'boolean') f.tipAsked = false;
    if (typeof f.abyssRuns !== 'number') f.abyssRuns = 0;
    if (!f.lastRun || typeof f.lastRun !== 'object' || Array.isArray(f.lastRun)) f.lastRun = {};
    if (typeof f.settled !== 'number') f.settled = 0;
    return f;
  },

  /* =========================================================
     一、钱包
     把 state.coins 换成访问器：只读整数，只收有限数。
     老存档里的 NaN / Infinity / 字符串 / 负数，进门就归位。
     state 每次读档都会被重建，所以 renderWorld 前再确认一次。
     ========================================================= */
  clamp(n){
    const max = this.num(this.cfg('coinMax', 9999999), 9999999);
    return Math.max(0, Math.min(max, Math.round(this.num(n, 0))));
  },
  coins(){ try { return this.num(state.coins, 0); } catch(e){ return 0; } },
  installWallet(){
    if (typeof state === 'undefined' || !state || typeof state !== 'object') return false;
    if (state.__fx40Wallet === true) return false;
    const cur = Number(state.coins);
    const base = isFinite(cur) ? this.clamp(cur) : 150;
    const self = this;
    Object.defineProperty(state, '__fx40Wallet', { value:true, enumerable:false, configurable:true, writable:true });
    Object.defineProperty(state, '__fx40Coins',  { value:base, enumerable:false, configurable:true, writable:true });
    Object.defineProperty(state, 'coins', {
      enumerable:true, configurable:true,
      get(){ return this.__fx40Coins; },
      set(v){
        const n = Number(v);
        if (!isFinite(n)) return;                  // NaN / Infinity / 非数字字符串：拒收
        const next = self.clamp(n);
        const delta = next - this.__fx40Coins;
        this.__fx40Coins = next;
        if (delta) { try { self.ledgerPush(delta); } catch(e){} }
      }
    });
    return true;
  },
  ensureWallet(){
    try {
      if (typeof state !== 'undefined' && state && state.__fx40Wallet !== true) return this.installWallet();
    } catch(e){}
    return false;
  },
  ledgerPush(delta){
    const f = this.ensure(); if (!f) return null;
    const d = this.day();
    const row = { day:d, v:Math.round(delta), at:Date.now() };
    f.ledger.unshift(row);
    const keep = this.num(this.cfg('ledgerKeep', 60), 60);
    if (f.ledger.length > keep) f.ledger.length = keep;
    return row;
  },
  todayFlow(){
    const f = this.ensure(); if (!f) return { in:0, out:0, net:0, count:0 };
    const d = this.day();
    let inn = 0, out = 0, count = 0;
    (f.ledger || []).forEach(r => {
      if (!r || this.num(r.day, 0) !== d) return;
      const v = this.num(r.v, 0);
      if (v > 0) inn += v; else out -= v;
      count++;
    });
    return { in:inn, out:out, net:inn - out, count:count };
  },
  ledgerHTMLData(){
    const flow = this.todayFlow();
    return { flow:flow, coins:this.coins(), cap:this.num(this.cfg('coinMax', 9999999), 9999999) };
  },

  /* =========================================================
     二、交割
     分时价是确定性的，玩家能看着盘面等低点买、高点卖。
     同一天里这种买卖不承担任何隔夜风险，等于白拿钱。
     这里把「当天买进的份额」按买价退回，隔夜仓照旧按市价。
     不改 buy/sell 的返回值结构，也不往 F.log() 里塞新单子。
     ========================================================= */
  lot(){
    const f = this.ensure(); if (!f) return null;
    const d = this.day();
    if (f.lot.day !== d){ f.lot.day = d; f.lot.rows = {}; }
    return f.lot;
  },
  lotAdd(sym, n, price){
    const lot = this.lot(); if (!lot) return;
    const key = String(sym);
    const row = lot.rows[key] || (lot.rows[key] = { n:0, avg:0 });
    const add = Math.max(0, Math.floor(this.num(n, 0)));
    const p = Math.max(1, this.num(price, 1));
    const total = this.num(row.n, 0) + add;
    row.avg = total > 0 ? Math.round((this.num(row.n, 0) * this.num(row.avg, 0) + add * p) / total * 100) / 100 : p;
    row.n = total;
  },
  lotOf(sym){
    const lot = this.lot(); if (!lot) return { n:0, avg:0 };
    const r = lot.rows[String(sym)];
    return { n:Math.max(0, Math.floor(this.num(r && r.n, 0))), avg:this.num(r && r.avg, 0) };
  },
  lotTake(sym, n){
    const lot = this.lot(); if (!lot) return;
    const row = lot.rows[String(sym)]; if (!row) return;
    row.n = Math.max(0, this.num(row.n, 0) - Math.max(0, this.num(n, 0)));
    if (row.n <= 0){ row.n = 0; row.avg = 0; }
  },
  keep(dst, src){
    if (!src || !dst) return dst;
    ['_fx21Wrapped','_fx29Wrapped','_fx30Wrapped','_fx31Wrapped','_fx33','_fx34',
     '_fx35','_fx36Wrapped','_fx37','_fx38Wrapped','_fx39Wrapped','_fx40Wrapped']
      .forEach(k => { if (src[k] !== undefined) dst[k] = src[k]; });
    return dst;
  },
  patchSettlement(){
    const F = this.F();
    if (!F || typeof F.buy !== 'function' || typeof F.sell !== 'function' || F.buy._fx40Wrapped) return false;
    const self = this;
    const prevBuy = F.buy, prevSell = F.sell;
    const origBuy = prevBuy.bind(F), origSell = prevSell.bind(F);

    const wrappedBuy = function(sym, n){
      const r = origBuy(sym, n);
      if (r && r.ok){
        let px = 1;
        try { px = Math.max(1, self.num(F.price(sym), 1)); } catch(e){}
        /* 成交单里记的才是这笔真正扣钱的价格，实时层的价格锁会干扰外面的推算 */
        try {
          const lg = F.log ? F.log()[0] : null;
          if (lg && lg.t === 'buy' && String(lg.sym) === String(sym))
            px = Math.max(1, self.num(lg.price, px));
        } catch(e){}
        try { self.lotAdd(sym, self.num(r.n, 0), px); } catch(e){}
      }
      return r;
    };
    const wrappedSell = function(sym, n){
      const before = self.coins();
      const lot = self.lotOf(sym);
      const r = origSell(sym, n);
      if (!r || !r.ok) return r;
      let sellPx = 0;
      try {
        const lg = F.log ? F.log()[0] : null;
        if (lg && lg.t === 'sell' && String(lg.sym) === String(sym))
          sellPx = Math.max(1, self.num(lg.price, 0));
      } catch(e){}
      if (!sellPx){ try { sellPx = Math.max(1, self.num(F.price(sym), 0)); } catch(e){} }
      if (self.cfg('sameDaySettle', true) && lot.n > 0 && lot.avg > 0 && sellPx > 0){
        const covered = Math.min(lot.n, Math.max(0, Math.floor(self.num(r.n, 0))));
        /* 只收回价差，亏的那部分照亏，不补钱 */
        let penalty = Math.max(0, Math.round(covered * (sellPx - lot.avg)));
        penalty = Math.min(penalty, Math.max(0, self.coins() - before));
        if (penalty > 0){
          try { state.coins -= penalty; } catch(e){}
          const f = self.ensure(); if (f) f.settled = self.num(f.settled, 0) + penalty;
          r.sameDay = covered;
          r.settleBack = penalty;
        }
        try { self.lotTake(sym, covered); } catch(e){}
      }
      /* 卖出所得只扣交割退回，别把任务奖励之类的额外进账算进来 */
      if (r.sameDay && r.settleBack > 0)
        try { r.gain = Math.max(0, self.num(r.gain, 0) - self.num(r.settleBack, 0)); } catch(e){}
      if (r.sameDay){
        try { r.text = '卖出 ' + self.num(r.n, 0) + ' 股 · +' + Math.floor(self.num(r.gain, 0)) +
                       '🪙 · ' + self.txt('settleTag', '当日'); } catch(e){}
      }
      return r;
    };
    this.keep(wrappedBuy, prevBuy); this.keep(wrappedSell, prevSell);
    wrappedBuy._fx40Wrapped = true; wrappedSell._fx40Wrapped = true;
    F.buy = wrappedBuy; F.sell = wrappedSell;
    return true;
  },

  /* =========================================================
     三、风声
     次日盘面偏置最大的那个产业，久留美会提前漏半句。
     只说气氛，不说涨跌，也不保证什么。玩家愿意赌就赌。
     ========================================================= */
  tip(){
    const D = this.D(); if (!D) return null;
    const list = D.FX40_TIPS || [];
    if (!list.length) return null;
    let pool = list, sym = '';
    try {
      const L = this.L();
      const bias = L ? (L.eventBias(this.day() + 1) || {}) : {};
      const keys = Object.keys(bias);
      if (keys.length){
        sym = keys[0];
        keys.forEach(k => { if (Math.abs(this.num(bias[k], 0)) > Math.abs(this.num(bias[sym], 0))) sym = k; });
        const hit = list.filter(x => x.sym === sym);
        if (hit.length) pool = hit;
      }
    } catch(e){}
    const d = this.day();
    const i = Math.min(pool.length - 1, Math.floor(this.hash(this.cfg('tipSalt','fx40tip') + ':' + d) * pool.length));
    return Object.assign({}, pool[Math.max(0, i)], { sym:sym || pool[Math.max(0,i)].sym, day:d });
  },
  tipAsked(){
    const f = this.ensure();
    return !!(f && f.tipDay === this.day() && f.tipAsked);
  },
  askTip(){
    const f = this.ensure(); if (!f) return { ok:false };
    if (f.tipDay !== this.day()){ f.tipDay = this.day(); f.tipAsked = false; }
    if (f.tipAsked) return { ok:false, msg:this.txt('tipAsked', '') };
    f.tipAsked = true;
    const t = this.tip();
    return { ok:true, line:t ? t.line : this.txt('tipNone', ''), sym:t ? t.sym : '' };
  },

  /* =========================================================
     四、手记
     失败也留个记录，让玩家看见自己走到过哪儿。
     只写进度，不额外发结晶或金币，老账本不受影响。
     ========================================================= */
  patchFinishRun(){
    const A = this.A();
    if (!A || typeof A.finishRun !== 'function' || A.finishRun._fx40Wrapped) return false;
    const self = this, prev = A.finishRun, orig = prev.bind(A);
    const wrapped = function(reason){
      let floor = 1;
      try {
        const a = (typeof FX14 !== 'undefined' && FX14.abyss) ? FX14.abyss() : null;
        if (a) floor = Math.max(1, self.num(a.floor, 1));
      } catch(e){}
      const r = orig(reason);
      try {
        const f = self.ensure();
        const run = A.ensure ? A.ensure() : null;
        f.abyssRuns = self.num(f.abyssRuns, 0) + 1;
        f.lastRun = { day:self.day(), reason:String(reason || ''), floor:floor,
          best:Math.max(0, self.num(run && run.deep, 0)) };
      } catch(e){}
      return r;
    };
    this.keep(wrapped, prev);
    wrapped._fx40Wrapped = true;
    A.finishRun = wrapped;
    return true;
  },
  abyssRecap(){
    const D = this.D(), A = this.A();
    const f = this.ensure();
    const run = A && A.ensure ? A.ensure() : null;
    let best = Math.max(0, this.num(run && run.deep, 0), this.num(f && f.lastRun.best, 0));
    try {
      const a = (typeof FX14 !== 'undefined' && FX14.abyss) ? FX14.abyss() : null;
      if (a) best = Math.max(best, this.num(a.best, 0));
    } catch(e){}
    const lines = (D && D.FX40_ABYSS_LINES) || [];
    const i = lines.length ? Math.min(lines.length - 1,
      Math.floor(this.hash(this.cfg('hintSalt','fx40hint') + ':' + this.day() + ':' + best) * lines.length)) : 0;
    return { best:best, runs:Math.max(0, this.num(f && f.abyssRuns, 0)),
      last:f ? f.lastRun : {}, line:lines[i] || '' };
  },
  cafeWhisper(){
    const D = this.D(); if (!D) return '';
    const list = D.FX40_CAFE_LINES || [];
    if (!list.length) return '';
    const i = Math.min(list.length - 1,
      Math.floor(this.hash('fx40cafe:' + this.day()) * list.length));
    return list[Math.max(0, i)] || '';
  },
  cafeEvent(){
    const S = this.S(); if (!S) return null;
    try {
      const e = S.eventToday();
      if (!e) return null;
      const f = S.ensure();
      if (f && this.num(f.evPlayedDay, 0) === this.day()) return null;
      return e;
    } catch(e){ return null; }
  },

  /* =========================================================
     五、装配
     ========================================================= */
  patchRenderWorld(){
    const U = this.U();
    if (!U || typeof U.renderWorld !== 'function' || U.renderWorld._fx40Wrapped) return false;
    const self = this, prev = U.renderWorld, orig = prev.bind(U);
    const wrapped = function(){
      try { self.ensureWallet(); } catch(e){}
      return orig.apply(this, arguments);
    };
    this.keep(wrapped, prev);
    wrapped._fx40Wrapped = true;
    U.renderWorld = wrapped;
    return true;
  },
  init(){
    const r = { wallet:false, render:false, settle:false, finish:false, hook:false };
    try { r.wallet = this.ensureWallet(); } catch(e){ console.error('[fx40 wallet]', e); }
    try { r.render = this.patchRenderWorld(); } catch(e){ console.error('[fx40 render]', e); }
    try { r.settle = this.patchSettlement(); } catch(e){ console.error('[fx40 settle]', e); }
    try { r.finish = this.patchFinishRun(); } catch(e){ console.error('[fx40 finish]', e); }
    try {
      const self = this;
      if (typeof Hooks !== 'undefined' && Hooks && typeof Hooks.on === 'function'){
        Hooks.on('loaded', () => { try { self.installWallet(); } catch(e){} });
        Hooks.on('newDay', () => { try { self.ensureWallet(); } catch(e){} });
        /* 导入存档会整体替换 state，访问器会跟着丢；这里补一次重挂 */
        Hooks.on('stateReset', () => { try { self.installWallet(); } catch(e){} });
        r.hook = true;
      }
    } catch(e){ console.error('[fx40 hook]', e); }
    try { this.ensure(); } catch(e){}
    return r;
  }
};

if (typeof globalThis !== 'undefined') globalThis.FX40 = FX40;
try { FX40.init(); } catch(e){ console.error('[FX40 init]', e); }
