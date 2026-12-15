/* =========================================================
   world31.js —— FX3.3「连刮与持仓」规则层
   无 DOM。做四件事：
   1) 刮刮乐连刮（一次买几张、一起结算）
   2) 持仓汇总与按盈亏排序
   3) 空单一键平掉
   4) 记住上次挂单的股票 / 数量 / 价格
   ========================================================= */
'use strict';

const FX35 = {
  D(){ return (typeof DATA !== 'undefined' && DATA) ? DATA : null; },
  W(){ try { return (typeof World !== 'undefined' && World && World.w) ? World.w() : null; } catch(e){ return null; } },
  F(){ return (typeof FX29 !== 'undefined' && FX29) ? FX29 : null; },
  A(){ return (typeof FX33 !== 'undefined' && FX33) ? FX33 : null; },
  num(v, d){ const n = Number(v); return isFinite(n) ? n : (d === undefined ? 0 : n); },
  day(){
    try { return Math.max(1, Math.floor(Number((typeof state !== 'undefined' && state.day) || 1))); }
    catch(e){ return 1; }
  },
  cfg(k, d){ const c = (this.D() && this.D().FX35_CFG) || {}; return c[k] === undefined ? d : c[k]; },
  txt(k, d){ const t = (this.D() && this.D().FX35_TEXTS) || {}; return t[k] || d || ''; },
  fmt(key, vars, fallback){
    let s = this.txt(key, fallback || '');
    const o = vars || {};
    Object.keys(o).forEach(k => { s = s.split('{' + k + '}').join(String(o[k])); });
    return s;
  },
  _keep(dst, src){
    if (!src) return dst;
    ['_fx21Wrapped','_fx29Wrapped','_fx31Wrapped','_fx33','_fx34','_fx30Wrapped'].forEach(k => {
      try { if (src[k]) dst[k] = src[k]; } catch(e){}
    });
    return dst;
  },

  ensure(){
    const w = this.W(); if (!w) return null;
    if (!w.fx35 || typeof w.fx35 !== 'object' || Array.isArray(w.fx35)) w.fx35 = {};
    const f = w.fx35;
    if (f.lastOrder !== null && (typeof f.lastOrder !== 'object' || Array.isArray(f.lastOrder))) f.lastOrder = null;
    if (typeof f.bulkDone !== 'number') f.bulkDone = 0;
    if (!f.stats || typeof f.stats !== 'object' || Array.isArray(f.stats)) f.stats = {};
    ['bulkRuns','bulkTickets','bulkNet','covers'].forEach(k => {
      if (typeof f.stats[k] !== 'number') f.stats[k] = 0;
    });
    return f;
  },

  /* ---------------- 连刮 ---------------- */
  bulkCount(){ return Math.max(1, Math.floor(this.num(this.cfg('bulkCount', 5), 5))); },
  scratchBulk(id, count){
    const A = this.A(); if (!A || typeof A.scratchBuy !== 'function') return { ok:false };
    const def = A.scratchDef(id);
    if (!def) return { ok:false, msg:'没有这种票' };
    const want = Math.max(1, Math.min(
      Math.max(1, this.num(this.cfg('bulkMax', 20), 20)),
      Math.floor(this.num(count, this.bulkCount()))
    ));
    const f = this.ensure();
    let done = 0, spent = 0, gained = 0;
    /* 连刮期间先别每次都重绘整个场景，结束统一刷一次 */
    A._quiet = true;
    try {
      for (let i = 0; i < want; i++){
        const before = this.num(state.coins, 0);
        const r = A.scratchBuy(id);
        if (!r || !r.ok) break;
        spent += Math.max(0, before - this.num(state.coins, 0));
        const sf = A.ensure();
        const t = sf && sf.scratch ? sf.scratch.open : null;
        if (!t) break;
        const last = A._scratchSettle(t);
        gained += Math.max(0, this.num(last && last.payout, 0));
        done++;
      }
    } finally {
      A._quiet = false;
    }
    if (done > 0){
      if (f){
        f.stats.bulkRuns = this.num(f.stats.bulkRuns, 0) + 1;
        f.stats.bulkTickets = this.num(f.stats.bulkTickets, 0) + done;
        f.stats.bulkNet = Math.round((this.num(f.stats.bulkNet, 0) + (gained - spent)) * 100) / 100;
        f.bulkDone = this.num(f.bulkDone, 0) + done;
      }
      try { if (typeof World !== 'undefined' && World.refresh) World.refresh(); } catch(e){}
    }
    return {
      ok: done > 0, n:done, spent:Math.round(spent), gained:Math.round(gained),
      net:Math.round(gained - spent), msg: done ? '' : this.txt('bulk_none', '')
    };
  },

  /* ---------------- 持仓 ---------------- */
  positionsSummary(){
    const F = this.F(); if (!F || typeof F.positions !== 'function') return { pnl:0, value:0, n:0 };
    const ps = F.positions();
    let pnl = 0, value = 0;
    ps.forEach(x => { pnl += this.num(x.pnl, 0); value += this.num(x.value, 0); });
    return { pnl:Math.round(pnl * 100) / 100, value:Math.round(value * 100) / 100, n:ps.length };
  },
  sortedPositions(){
    const F = this.F(); if (!F || typeof F.positions !== 'function') return [];
    /* 亏得最多的排前面，方便先看该不该止损 */
    return F.positions().slice().sort((a, b) => this.num(a.pnl, 0) - this.num(b.pnl, 0));
  },
  coverAll(){
    const A = this.A(); if (!A || typeof A.cover !== 'function') return { ok:false };
    const sh = A.shorts();
    if (!sh.length) return { ok:false, msg:this.txt('cover_none', '') };
    let n = 0, pnl = 0;
    sh.forEach(x => {
      let r = null;
      try { r = A.cover(x.sym, x.n); } catch(e){ r = null; }
      if (r && r.ok){ n++; pnl += this.num(r.pnl, 0); }
    });
    if (n > 0){
      const f = this.ensure();
      if (f) f.stats.covers = this.num(f.stats.covers, 0) + n;
      try { if (typeof World !== 'undefined' && World.refresh) World.refresh(); } catch(e){}
    }
    return { ok:n > 0, n:n, pnl:Math.round(pnl), msg: n ? '' : this.txt('cover_none', '') };
  },

  /* ---------------- 挂单表单记忆 ---------------- */
  lastOrder(){
    const f = this.ensure(); if (!f) return null;
    const o = f.lastOrder;
    if (!o || typeof o !== 'object') return null;
    return { sym:String(o.sym || ''), side:(o.side === 'sell' ? 'sell' : 'buy'), n:this.num(o.n, 10), price:this.num(o.price, 0) };
  },
  saveLastOrder(o){
    const f = this.ensure(); if (!f || !o) return null;
    f.lastOrder = {
      sym:String(o.sym || '').slice(0, 12),
      side:(o.side === 'sell' ? 'sell' : 'buy'),
      n:Math.max(1, Math.min(9999, Math.floor(this.num(o.n, 10)))),
      price:Math.max(0, Math.round(this.num(o.price, 0) * 100) / 100)
    };
    return f.lastOrder;
  },

  /* ---------------- 包装 ---------------- */
  patchOrder(){
    const A = this.A(); if (!A) return false;
    const self = this;
    if (typeof A.order === 'function' && !A.order._fx35){
      const prev = A.order;
      const orig = prev.bind(A);
      const wrapped = function(sym, side, n, price){
        const r = orig(sym, side, n, price);
        if (r && r.ok){
          try { self.saveLastOrder({ sym:sym, side:side, n:n, price:price }); } catch(e){}
          try { A.missionTick('order', 1); } catch(e){}
        }
        return r;
      };
      self._keep(wrapped, prev);
      wrapped._fx35 = true;
      A.order = wrapped;
    }
    if (typeof A.short === 'function' && !A.short._fx35){
      const prev = A.short;
      const orig = prev.bind(A);
      const wrapped = function(sym, n){
        const r = orig(sym, n);
        if (r && r.ok){ try { A.missionTick('short', 1); } catch(e){} }
        return r;
      };
      self._keep(wrapped, prev);
      wrapped._fx35 = true;
      A.short = wrapped;
    }
    return true;
  },

  diagnostics(){
    const f = this.ensure();
    return {
      version:(this.D() && this.D().FX35_VERSION) || '',
      hasSave:!!f,
      lastOrder:this.lastOrder(),
      bulk:{ runs:f ? this.num(f.stats.bulkRuns, 0) : 0,
             tickets:f ? this.num(f.stats.bulkTickets, 0) : 0,
             net:f ? this.num(f.stats.bulkNet, 0) : 0 },
      positions:this.positionsSummary(),
      shortCount:(this.A() && this.A().shorts) ? this.A().shorts().length : 0
    };
  },

  init(){
    const r = { order:this.patchOrder() };
    try { this.ensure(); } catch(e){}
    return r;
  }
};

if (typeof globalThis !== 'undefined') globalThis.FX35 = FX35;

try { FX35.init(); } catch(e){ try { console.error('[fx35 init]', e); } catch(e2){} }
