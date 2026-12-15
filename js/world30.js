/* =========================================================
   world30.js —— FX3.1「盘面账本」规则层
   无 DOM。做四件事：
   1) 今日涨跌榜 / 涨跌家数（昨收在行情滚动前抓）
   2) 一键清仓
   3) 盘面账本：今天证券 / 赌场 / 刮刮乐各赚亏多少
   4) 把 FX3.0 遗留的几处收口（和局退本、任务计数）
   ========================================================= */
'use strict';

const FX34 = {
  D(){ return (typeof DATA !== 'undefined' && DATA) ? DATA : null; },
  W(){ try { return (typeof World !== 'undefined' && World && World.w) ? World.w() : null; } catch(e){ return null; } },
  F(){ return (typeof FX29 !== 'undefined' && FX29) ? FX29 : null; },
  A(){ return (typeof FX33 !== 'undefined' && FX33) ? FX33 : null; },
  num(v, d){ const n = Number(v); return isFinite(n) ? n : (d === undefined ? 0 : d); },
  day(){
    try { return Math.max(1, Math.floor(Number((typeof state !== 'undefined' && state.day) || 1))); }
    catch(e){ return 1; }
  },
  cfg(k, d){ const c = (this.D() && this.D().FX34_CFG) || {}; return c[k] === undefined ? d : c[k]; },
  txt(k, d){ const t = (this.D() && this.D().FX34_TEXTS) || {}; return t[k] || d || ''; },
  fmt(key, vars, fallback){
    let s = this.txt(key, fallback || '');
    const o = vars || {};
    Object.keys(o).forEach(k => { s = s.split('{' + k + '}').join(String(o[k])); });
    return s;
  },
  _keep(dst, src){
    if (!src) return dst;
    ['_fx21Wrapped','_fx29Wrapped','_fx31Wrapped','_fx33','_fx30Wrapped'].forEach(k => {
      try { if (src[k]) dst[k] = src[k]; } catch(e){}
    });
    return dst;
  },

  ensure(){
    const w = this.W(); if (!w) return null;
    if (!w.fx34 || typeof w.fx34 !== 'object' || Array.isArray(w.fx34)) w.fx34 = {};
    const f = w.fx34;
    if (!f.prevClose || typeof f.prevClose !== 'object' || Array.isArray(f.prevClose)) f.prevClose = {};
    if (typeof f.day !== 'number') f.day = 0;
    if (!f.book || typeof f.book !== 'object' || Array.isArray(f.book)) f.book = {};
    const b = f.book;
    if (typeof b.day !== 'number') b.day = 0;
    ['stock','casino','scratch'].forEach(k => { if (typeof b[k] !== 'number') b[k] = 0; });
    if (!Array.isArray(f.history)) f.history = [];
    return f;
  },

  /* ---------------- 账本 ---------------- */
  book(){
    const f = this.ensure(); if (!f) return null;
    const td = this.day();
    if (f.book.day !== td){
      /* 换天前把昨天的账归档 */
      const old = f.book;
      const moved = this.num(old.stock, 0) + this.num(old.casino, 0) + this.num(old.scratch, 0);
      if (old.day > 0 && moved !== 0){
        f.history.unshift({ day:old.day, stock:this.num(old.stock, 0), casino:this.num(old.casino, 0), scratch:this.num(old.scratch, 0) });
        const keep = Math.max(1, this.num(this.cfg('bookKeepDays', 21), 21));
        if (f.history.length > keep) f.history.length = keep;
      }
      f.book = { day:td, stock:0, casino:0, scratch:0 };
    }
    return f.book;
  },
  bookAdd(kind, n){
    const b = this.book(); if (!b) return null;
    const key = (kind === 'stock' || kind === 'casino' || kind === 'scratch') ? kind : null;
    if (!key) return b;
    const v = this.num(n, 0);
    if (!v) return b;
    b[key] = Math.round((this.num(b[key], 0) + v) * 100) / 100;
    return b;
  },
  bookTotal(){
    const b = this.book(); if (!b) return 0;
    return Math.round((this.num(b.stock, 0) + this.num(b.casino, 0) + this.num(b.scratch, 0)) * 100) / 100;
  },
  bookHistory(){
    const f = this.ensure(); if (!f) return [];
    return Array.isArray(f.history) ? f.history.slice() : [];
  },

  /* ---------------- 涨跌 ---------------- */
  /* 在行情滚动「之前」抓一遍各股价格，它们就是今天的昨收。
     直接读存档里的 prices，不走 FX29.price()——那会顺带触发滚动。 */
  snapshotClose(){
    const f = this.ensure(); if (!f) return false;
    const F = this.F(); if (!F) return false;
    const sf = (typeof F.ensure === 'function') ? F.ensure() : null;
    if (!sf) return false;
    const out = {};
    (F.stocks() || []).forEach(s => {
      const raw = sf.prices ? sf.prices[s.sym] : undefined;
      out[s.sym] = this.num(raw, this.num(s.base, 100));
    });
    f.prevClose = out;
    return true;
  },
  changes(){
    const F = this.F(); const f = this.ensure();
    if (!F || !f) return [];
    return (F.stocks() || []).map(s => {
      const p = this.num(F.price(s.sym), 0);
      const prev = this.num((f.prevClose || {})[s.sym], 0);
      const base = prev > 0 ? prev : p;
      const chg = Math.round((p - base) * 100) / 100;
      const pct = base > 0 ? chg / base : 0;
      return {
        sym:s.sym, name:s.name, em:s.em,
        price:p, prev:base, chg:chg, pct:pct,
        has:prev > 0
      };
    });
  },
  breadth(){
    const list = this.changes().filter(x => x.has);
    const eps = this.num(this.cfg('minPctShow', 0.0005), 0.0005);
    let up = 0, down = 0, flat = 0;
    list.forEach(x => {
      if (x.pct > eps) up++;
      else if (x.pct < -eps) down++;
      else flat++;
    });
    return { up:up, down:down, flat:flat, total:list.length };
  },
  board(){
    const n = Math.max(1, Math.floor(this.num(this.cfg('boardTop', 3), 3)));
    const list = this.changes().filter(x => x.has).sort((a, b) => b.pct - a.pct);
    if (!list.length) return { up:[], down:[], has:false };
    return {
      up:list.slice(0, n),
      down:list.slice(-n).reverse(),
      has:true
    };
  },

  /* ---------------- 一键清仓 ---------------- */
  sellAll(){
    const F = this.F(); if (!F || typeof F.positions !== 'function'){
      return { ok:false, msg:this.txt('sell_all_none', '') };
    }
    const ps = F.positions().filter(x => this.num(x.n, 0) > 0);
    if (!ps.length) return { ok:false, msg:this.txt('sell_all_none', '') };
    let done = 0, gain = 0, left = 0;
    ps.forEach(x => {
      let r = null;
      try { r = F.sell(x.sym, x.n); } catch(e){ r = null; }
      if (r && r.ok){ done++; gain += this.num(r.gain, 0); }
      else left++;
    });
    if (!done) return { ok:false, msg:this.txt('sell_all_none', '') };
    return { ok:true, n:done, gain:Math.round(gain), left:left };
  },

  /* ---------------- 包装 ---------------- */
  patchMarket(){
    const F = this.F();
    if (!F || typeof F.rollDay !== 'function' || F.rollDay._fx34) return false;
    const self = this;
    const prev = F.rollDay;
    const orig = prev.bind(F);
    const wrapped = function(){
      try { self.snapshotClose(); } catch(e){}
      const out = orig();
      try { self.book(); } catch(e){}
      return out;
    };
    self._keep(wrapped, prev);
    wrapped._fx34 = true;
    F.rollDay = wrapped;
    return true;
  },

  patchSettle(){
    if (typeof Casino === 'undefined' || !Casino || typeof Casino.settle !== 'function') return false;
    if (Casino.settle._fx34) return false;
    const self = this;
    const prev = Casino.settle;
    const orig = prev.bind(Casino);
    const wrapped = function(win, stake, mult, extra){
      const out = orig(win, stake, mult, extra);
      try { if (out && typeof out.delta === 'number') self.bookAdd('casino', out.delta); } catch(e){}
      return out;
    };
    self._keep(wrapped, prev);
    wrapped._fx34 = true;
    Casino.settle = wrapped;
    return true;
  },

  patchScratch(){
    const A = this.A();
    if (!A || typeof A._scratchSettle !== 'function' || A._scratchSettle._fx34) return false;
    const self = this;
    const prev = A._scratchSettle.bind(A);
    const wrapped = function(t){
      const r = prev(t);
      try { if (r && typeof r.net === 'number') self.bookAdd('scratch', r.net); } catch(e){}
      return r;
    };
    wrapped._fx34 = true;
    A._scratchSettle = wrapped;
    return true;
  },

  patchTrade(){
    const F = this.F(); if (!F) return false;
    const self = this;
    if (typeof F.sell === 'function' && !F.sell._fx34){
      const prev = F.sell;
      const os = prev.bind(F);
      const ws = function(sym, n){
        const sf = (typeof F.ensure === 'function') ? F.ensure() : null;
        const before = sf ? self.num(sf.stats && sf.stats.realized, 0) : 0;
        const r = os(sym, n);
        if (r && r.ok){
          const after = sf ? self.num(sf.stats && sf.stats.realized, 0) : 0;
          try { self.bookAdd('stock', after - before); } catch(e){}
          try {
            const A = self.A();
            if (r.win && A && typeof A.missionTick === 'function') A.missionTick('profit', 1);
          } catch(e){}
        }
        return r;
      };
      self._keep(ws, prev);
      ws._fx34 = true;
      F.sell = ws;
    }
    if (typeof F.buy === 'function' && !F.buy._fx34){
      const prev = F.buy;
      const ob = prev.bind(F);
      const wb = function(sym, n){ return ob(sym, n); };
      self._keep(wb, prev);
      wb._fx34 = true;
      F.buy = wb;
    }
    return true;
  },

  diagnostics(){
    const f = this.ensure();
    const out = {
      version:(this.D() && this.D().FX34_VERSION) || '',
      hasSave:!!f,
      book:this.book(),
      bookTotal:this.bookTotal(),
      breadth:this.breadth(),
      board:this.board(),
      prevCloseCount:f ? Object.keys(f.prevClose || {}).length : 0,
      history:f ? (f.history || []).length : 0
    };
    return out;
  },

  init(){
    const r = {
      market:this.patchMarket(),
      settle:this.patchSettle(),
      scratch:this.patchScratch(),
      trade:this.patchTrade()
    };
    try { this.book(); } catch(e){}
    return r;
  }
};

if (typeof globalThis !== 'undefined') globalThis.FX34 = FX34;

try { FX34.init(); } catch(e){ try { console.error('[fx34 init]', e); } catch(e2){} }
