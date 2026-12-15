/* =========================================================
   world50.js —— FX5.0 规则层
   只包装冷/中频路径，不碰 FX29.rollDay 重入链。
   修 8 条已复现 Bug + 便签/回响/按敌给晶三处新玩法。
   ========================================================= */
'use strict';

const FX50 = {
  D(){ return (typeof DATA !== 'undefined' && DATA) ? DATA : null; },
  W(){ try { return (typeof World !== 'undefined' && World && World.w) ? World.w() : null; } catch(e){ return null; } },
  num(v, d){ const n = Number(v); return isFinite(n) ? n : (d === undefined ? 0 : d); },
  day(){ try { return Math.max(1, Math.floor(this.num(state.day, 1))); } catch(e){ return 1; } },
  txt(k, d){ const t = (this.D() && this.D().FX50_TEXTS) || {}; return t[k] || d || ''; },
  cfg(k, d){ const c = (this.D() && this.D().FX50_CFG) || {}; return c[k] === undefined ? d : c[k]; },

  /* 确定性随机，禁 Math.random，雪崩与 FX29.hash 同款 */
  hash(s){
    let h = 2166136261 >>> 0;
    const str = String(s == null ? '' : s);
    for (let i = 0; i < str.length; i++){
      h ^= str.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0;
    }
    h ^= h >>> 16; h = Math.imul(h, 2246822507) >>> 0;
    h ^= h >>> 13; h = Math.imul(h, 3266489909) >>> 0;
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  },

  ensure(){
    const w = this.W(); if (!w) return null;
    let f = w.fx50;
    if (!f || typeof f !== 'object' || Array.isArray(f)){ f = {}; w.fx50 = f; }
    const obj = k => { if (!f[k] || typeof f[k] !== 'object' || Array.isArray(f[k])) f[k] = {}; return f[k]; };
    const note = obj('note'), echo = obj('echo'), tally = obj('tally'),
          run = obj('run'), hold = obj('hold'), kinds = obj('kinds');
    if (typeof note.day !== 'number') note.day = 0;
    if (typeof note.text !== 'string') note.text = '';
    if (typeof echo.day !== 'number') echo.day = 0;
    if (typeof echo.count !== 'number') echo.count = 0;
    if (typeof echo.clearedDay !== 'number') echo.clearedDay = 0;
    if (typeof echo.bestDeep !== 'number') echo.bestDeep = 0;
    if (typeof run.id !== 'number') run.id = 0;
    if (typeof run.settled !== 'boolean') run.settled = false;
    ['normal','elite','boss','other'].forEach(k => {
      if (typeof tally[k] !== 'number') tally[k] = 0;
      if (typeof kinds[k] !== 'number') kinds[k] = 0;
    });
    if (typeof f.crystalTotal !== 'number') f.crystalTotal = 0;
    if (!Array.isArray(f.notices)) f.notices = [];
    return f;
  },

  keep(dst, src){
    if (!dst || !src) return dst;
    try { Object.keys(src).forEach(k => { if (k.indexOf('_fx') === 0) dst[k] = src[k]; }); } catch(e){}
    return dst;
  },

  /* ---------------- 便签：只读真实 state，不产金币 ---------------- */
  holdDays(){
    const s = this.ensure(); if (!s) return 0;
    const d = this.day();
    if (s.hold.day === d) return Math.max(0, this.num(s.hold.max, 0));
    let max = 0;
    try {
      const F = (typeof FX29 !== 'undefined') ? FX29 : null;
      const sf = F && F.ensure ? F.ensure() : null;
      const pf = (sf && sf.portfolio) || {};
      const seen = {};
      Object.keys(pf).forEach(sym => {
        const n = this.num(pf[sym] && pf[sym].n, 0);
        if (n > 0){
          seen[sym] = 1;
          s.hold[sym] = this.num(s.hold[sym], 0) + 1;
          max = Math.max(max, s.hold[sym]);
        }
      });
      Object.keys(s.hold).forEach(k => {
        if (k === 'day' || k === 'max') return;
        if (!seen[k]) delete s.hold[k];
      });
    } catch(e){}
    s.hold.day = d; s.hold.max = max;
    return max;
  },

  deepNow(){
    try {
      const r = (typeof FX18 !== 'undefined' && FX18.run) ? FX18.run() : null;
      return Math.max(0, Math.floor(this.num(r && r.deep, 0)));
    } catch(e){ return 0; }
  },

  noteFor(day){
    const D = this.D(); if (!D) return '';
    const pool = D.FX50_NOTES || {};
    const cands = [];
    const push = k => { if (Array.isArray(pool[k])) pool[k].forEach(x => cands.push(String(x))); };
    let weather = '';
    try { weather = String(state.weather || ''); } catch(e){}
    if (weather === 'rain' || weather === 'storm'){ push('rain'); push('rain'); }
    else if (weather === 'snow'){ push('snow'); push('snow'); }
    else if (weather === 'sun' || weather === 'sunny' || weather === 'clear'){ push('sun'); push('sun'); }
    let fest = null;
    try { fest = (typeof D.festival === 'function') ? D.festival(day) : null; } catch(e){}
    if (fest && !cands.length) push('festival');
    const deep = this.deepNow();
    if (deep > 0) push('deep');
    const hold = this.holdDays();
    if (hold > 0) push('hold');
    if (!cands.length) push('quiet');
    const idx = Math.floor(this.hash(this.cfg('noteSalt','fx50note') + ':' + day) * cands.length) % cands.length;
    const raw = cands[Math.max(0, idx)] || '';
    return raw.split('{n}').join(String(deep > 0 ? deep : (hold > 0 ? hold : 1)));
  },

  noteText(){
    const s = this.ensure(); if (!s) return '';
    const d = this.day();
    if (s.note.day !== d || !s.note.text){
      s.note.day = d;
      s.note.text = this.noteFor(d);
    }
    return s.note.text;
  },

  /* ---------------- 回响与手札：只记不发钱 ---------------- */
  kindsSeen(){
    const s = this.ensure(); if (!s) return 0;
    return ['normal','elite','boss','other'].filter(k => this.num(s.kinds[k], 0) > 0).length;
  },

  recordEcho(win){
    const s = this.ensure(); if (!s) return false;
    const d = this.day();
    if (s.echo.day === d) return false;
    s.echo.day = d;
    s.echo.count = this.num(s.echo.count, 0) + 1;
    s.echo.bestDeep = Math.max(this.num(s.echo.bestDeep, 0), this.deepNow());
    if (win && !s.echo.clearedDay) s.echo.clearedDay = d;
    ['normal','elite','boss','other'].forEach(k => {
      const n = this.num(s.tally[k], 0);
      if (n > 0) s.kinds[k] = this.num(s.kinds[k], 0) + n;
    });
    return true;
  },

  awardCrystals(){
    const s = this.ensure(); if (!s) return 0;
    const D = this.D(), c = (D && D.FX33_CRYSTAL) || {};
    const t = s.tally || {};
    const gain = Math.max(0,
      this.num(t.normal, 0) * this.num(c.perFoe, 1) +
      this.num(t.elite, 0) * this.num(c.perElite, 3) +
      this.num(t.boss, 0) * this.num(c.perBoss, 6));
    if (gain <= 0) return 0;
    try {
      const C = (typeof FX33 !== 'undefined') ? FX33 : null;
      if (C && typeof C.crystalAdd === 'function') C.crystalAdd(gain);
    } catch(e){}
    s.crystalTotal = this.num(s.crystalTotal, 0) + gain;
    s.tally = { normal:0, elite:0, boss:0, other:0 };
    return gain;
  },

  notice(msg){ const s = this.ensure(); if (s && msg){ s.notices.push(String(msg)); if (s.notices.length > 8) s.notices.shift(); } },

  /* ---------------- B3 / B6 通关终态与脏档归一化 ---------------- */
  patchEndRun(){
    const A = (typeof FX14 !== 'undefined') ? FX14 : null;
    if (!A || typeof A.endRun !== 'function' || A.endRun._fx50Wrapped) return false;
    const self = this, prev = A.endRun;
    const wrapped = function(win){
      const a = (typeof A.abyss === 'function') ? A.abyss() : null;
      if (a){
        const top = 12;
        a.floor = Math.max(1, Math.min(top, Math.floor(self.num(a.floor, 1))));
        a.runs = Math.max(0, Math.floor(self.num(a.runs, 0)));
        a.best = Math.max(0, Math.floor(self.num(a.best, 0)));
        if (win === true && a.cleared && a.floor >= top){
          self.notice(self.txt('clearDone',''));
          return { win:true, floor:a.floor, cleared:true, already:true };
        }
      }
      return prev.call(this, win);
    };
    this.keep(wrapped, prev);
    wrapped._fx50Wrapped = true;
    A.endRun = wrapped;
    return true;
  },

  /* ---------------- B4 幂等键：一局只结算一次 ---------------- */
  patchBeginRun(){
    const A = (typeof FX18 !== 'undefined') ? FX18 : null;
    if (!A) return false;
    const self = this;
    let n = 0;
    ['beginRun','restartRun'].forEach(name => {
      if (typeof A[name] !== 'function' || A[name]._fx50Wrapped) return;
      const prev = A[name];
      const wrapped = function(){
        const r = prev.apply(this, arguments);
        try {
          const s = self.ensure();
          s.run.id = self.num(s.run.id, 0) + 1;
          s.run.settled = false;
          s.tally = { normal:0, elite:0, boss:0, other:0 };
        } catch(e){}
        return r;
      };
      self.keep(wrapped, prev);
      wrapped._fx50Wrapped = true;
      A[name] = wrapped; n++;
    });
    return n > 0;
  },

  patchFinishHook(){
    const A = (typeof FX22 !== 'undefined') ? FX22 : null;
    if (!A || typeof A.finishHook !== 'function' || A.finishHook._fx50Wrapped) return false;
    const self = this, prev = A.finishHook;
    const wrapped = function(win){
      const s = self.ensure();
      if (s && s.run.settled) return { skipped:true, win:!!win };
      if (s) s.run.settled = true;
      let out = null;
      try { out = prev.call(this, win); } catch(e){}
      try { self.awardCrystals(); } catch(e){}
      try { self.recordEcho(win === true); } catch(e){}
      return out;
    };
    this.keep(wrapped, prev);
    wrapped._fx50Wrapped = true;
    A.finishHook = wrapped;
    return true;
  },

  /* ---------------- 按敌给晶：真实击杀累计 ---------------- */
  patchNodeWins(){
    const A = (typeof FX18 !== 'undefined') ? FX18 : null;
    if (!A) return false;
    const self = this;
    let n = 0;
    if (typeof A.afterNodeWin === 'function' && !A.afterNodeWin._fx50Wrapped){
      const prev = A.afterNodeWin;
      const wrapped = function(){
        const r = prev.apply(this, arguments);
        try { const s = self.ensure(); s.tally.normal = self.num(s.tally.normal, 0) + 1; } catch(e){}
        return r;
      };
      self.keep(wrapped, prev); wrapped._fx50Wrapped = true;
      A.afterNodeWin = wrapped; n++;
    }
    if (typeof A.afterFloorWin === 'function' && !A.afterFloorWin._fx50Wrapped){
      const prev = A.afterFloorWin;
      const wrapped = function(kind){
        const r = prev.apply(this, arguments);
        try {
          const s = self.ensure();
          const k = (kind === 'elite') ? 'elite' : 'boss';
          s.tally[k] = self.num(s.tally[k], 0) + 1;
        } catch(e){}
        return r;
      };
      self.keep(wrapped, prev); wrapped._fx50Wrapped = true;
      A.afterFloorWin = wrapped; n++;
    }
    return n > 0;
  },

  /* ---------------- B7 深井联动：深度为 0 时零影响 ---------------- */
  patchIndustry(){
    const F = (typeof FX29 !== 'undefined') ? FX29 : null;
    if (!F || typeof F.industry !== 'function' || F.industry._fx50Wrapped) return false;
    const self = this, prev = F.industry;
    const wrapped = function(sym){
      const base = self.num(prev.call(this, sym), 0);
      if (String(sym) !== 'DEEP') return base;
      const deep = self.deepNow();
      if (deep <= 0) return base;
      return Math.max(-1, Math.min(1, base + deep * self.num(self.cfg('deepCoef',0.06), 0.06)));
    };
    this.keep(wrapped, prev);
    wrapped._fx50Wrapped = true;
    F.industry = wrapped;
    return true;
  },

  /* ---------------- B1 冻结股份守恒：挂单占住的股不能直卖 ---------------- */
  patchSell(){
    const F = (typeof FX29 !== 'undefined') ? FX29 : null;
    const C = (typeof FX33 !== 'undefined') ? FX33 : null;
    if (!F || typeof F.sell !== 'function' || F.sell._fx50Wrapped) return false;
    const self = this, prev = F.sell;
    const wrapped = function(sym, n){
      try {
        const cf = (C && C.ensure) ? C.ensure() : null;
        const frozen = Math.max(0, self.num((cf && cf.frozenShares || {})[String(sym)], 0));
        if (frozen > 0 && typeof F.shares === 'function'){
          const held = Math.max(0, self.num(F.shares(String(sym)), 0));
          const avail = Math.max(0, held - Math.min(frozen, held));
          const raw = self.num(n, 0);
          const want = (n === undefined || n === null || raw <= 0) ? held : Math.floor(raw);
          if (want > avail) return { ok:false, msg:self.txt('sellBlocked','') };
        }
      } catch(e){}
      return prev.call(this, sym, n);
    };
    this.keep(wrapped, prev);
    wrapped._fx50Wrapped = true;
    F.sell = wrapped;
    return true;
  },

  /* ---------------- B2 / B8 挂单补交割、计数按真实成交、纵深撤空单 ---------------- */
  patchSettle(){
    const C = (typeof FX33 !== 'undefined') ? FX33 : null;
    const F = (typeof FX29 !== 'undefined') ? FX29 : null;
    const T = (typeof FX40 !== 'undefined') ? FX40 : null;
    if (!C || typeof C.settleOrders !== 'function' || C.settleOrders._fx50Wrapped) return false;
    const self = this, prev = C.settleOrders;
    const wrapped = function(){
      const cf = (C.ensure) ? C.ensure() : null;
      const before = {}, px = {};
      let filledBefore = 0;
      try {
        filledBefore = self.num(cf && cf.stats && cf.stats.ordersFilled, 0);
        (cf && Array.isArray(cf.orders) ? cf.orders : []).forEach(o => {
          if (o.side !== 'buy' || typeof F.shares !== 'function') return;
          const s = String(o.sym);
          before[s] = self.num(F.shares(s), 0);
          px[s] = self.num(o.price, 0);
        });
        /* 持仓已不足的卖单先撤，释放冻结，别让它凭空入账 */
        if (cf && Array.isArray(cf.orders)){
          const keepOrders = [];
          cf.orders.forEach(o => {
            if (o.side !== 'sell' || typeof F.shares !== 'function'){ keepOrders.push(o); return; }
            const s = String(o.sym);
            const held = self.num(F.shares(s), 0);
            if (held >= self.num(o.n, 0)){ keepOrders.push(o); return; }
            cf.frozenShares[s] = Math.max(0, self.num((cf.frozenShares || {})[s], 0) - self.num(o.n, 0));
            self.notice(self.txt('orderNoStock',''));
          });
          cf.orders = keepOrders;
        }
      } catch(e){}
      const r = prev.call(this);
      try {
        if (T && typeof T.lotAdd === 'function' && typeof F.shares === 'function'){
          Object.keys(before).forEach(s => {
            const gained = self.num(F.shares(s), 0) - before[s];
            if (gained > 0) T.lotAdd(s, gained, Math.max(1, px[s]));
          });
        }
        if (cf && cf.stats) cf.stats.ordersFilled = filledBefore + self.num(r && r.filled, 0);
      } catch(e){}
      return r;
    };
    this.keep(wrapped, prev);
    wrapped._fx50Wrapped = true;
    C.settleOrders = wrapped;
    return true;
  },

  /* ---------------- B5 强平把押金退回，亏损只由价差体现 ---------------- */
  patchShortCall(){
    const C = (typeof FX33 !== 'undefined') ? FX33 : null;
    if (!C || typeof C.checkShortCall !== 'function' || C.checkShortCall._fx50Wrapped) return false;
    const self = this, prev = C.checkShortCall;
    const wrapped = function(){
      const cf = (C.ensure) ? C.ensure() : null;
      const margins = {};
      try {
        Object.keys((cf && cf.shorts) || {}).forEach(sym => {
          const slot = cf.shorts[sym];
          if (self.num(slot && slot.n, 0) > 0) margins[sym] = Math.max(0, self.num(slot.margin, 0));
        });
      } catch(e){}
      const r = prev.call(this);
      try {
        let back = 0;
        Object.keys(margins).forEach(sym => {
          const slot = (cf.shorts || {})[sym];
          if (slot && self.num(slot.n, 0) <= 0) back += margins[sym];
        });
        if (back > 0 && typeof state !== 'undefined'){
          state.coins = self.num(state.coins, 0) + back;
          self.notice(self.txt('shortBack',''));
        }
      } catch(e){}
      return r;
    };
    this.keep(wrapped, prev);
    wrapped._fx50Wrapped = true;
    C.checkShortCall = wrapped;
    return true;
  },

  init(){
    const r = {};
    ['patchEndRun','patchBeginRun','patchFinishHook','patchNodeWins','patchIndustry',
     'patchSell','patchSettle','patchShortCall'].forEach(k => {
      try { r[k] = !!this[k](); } catch(e){ r[k] = false; }
    });
    try { this.ensure(); } catch(e){}
    this._init = r;
    return r;
  }
};

if (typeof globalThis !== 'undefined') globalThis.FX50 = FX50;
try { FX50.init(); } catch(e){}
