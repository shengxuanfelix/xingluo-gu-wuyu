/* =========================================================
   world33.js —— FX3.4「盘口之外」规则层（FX37）
   无 DOM。三件事：
   1) 日K：每支股票一条 OHLC 序列，缺的往前补，补的是确定性的
   2) 杠杆：保证金下单、维持保证金、强平（爆仓）
   3) 久留美放贷：额度 = 等级 × 信用，日息，逾期罚息

   纪律：不碰 FX33 的 shorts / frozen / stats，
   自己的账全部落在 w.fx37，老回归的账面一分不动。
   ========================================================= */
'use strict';

const FX37 = {
  _rolling: false,
  D(){ return (typeof DATA !== 'undefined' && DATA) ? DATA : null; },
  W(){ try { return (typeof World !== 'undefined' && World && World.w) ? World.w() : null; } catch(e){ return null; } },
  P(){
    if (typeof FX29 !== 'undefined' && FX29) return FX29;
    return (typeof globalThis !== 'undefined' && globalThis.FX29) ? globalThis.FX29 : null;
  },
  X(){
    if (typeof FX31 !== 'undefined' && FX31) return FX31;
    return (typeof globalThis !== 'undefined' && globalThis.FX31) ? globalThis.FX31 : null;
  },
  num(v, d){ const n = Number(v); return isFinite(n) ? n : (d === undefined ? 0 : d); },
  r2(v){ return Math.round(this.num(v, 0) * 100) / 100; },
  day(){
    try { return Math.max(1, Math.floor(Number((typeof state !== 'undefined' && state.day) || 1))); }
    catch(e){ return 1; }
  },
  lv(){
    try { return Math.max(1, Math.floor(Number((typeof state !== 'undefined' && state.level) || 1))); }
    catch(e){ return 1; }
  },
  cfg(k, d){ const c = (this.D() && this.D().FX37_CFG) || {}; return c[k] === undefined ? d : c[k]; },
  txt(k, d){ const t = (this.D() && this.D().FX37_TEXTS) || {}; return t[k] === undefined ? (d || '') : t[k]; },
  fmt(key, vars, fallback){
    let s = String(this.txt(key, fallback || ''));
    const o = vars || {};
    Object.keys(o).forEach(k => { s = s.split('{' + k + '}').join(String(o[k])); });
    return s;
  },
  unit(s){ const P = this.P(); return P ? P.hash(String(s)) : 0.5; },
  pick(list, key){
    const a = Array.isArray(list) ? list : [];
    if (!a.length) return '';
    const i = Math.floor(this.unit(key) * a.length) % a.length;
    return a[i];
  },
  /* 久留美说什么 */
  line(kind, seed){
    const D = this.D();
    const pool = (D && D.FX37_KURUMI) || {};
    return this.pick(pool[kind], String(kind) + ':' + this.day() + ':' + String(seed || ''));
  },

  /* ---------------- 存档 ---------------- */
  ensure(){
    const w = this.W(); if (!w) return null;
    if (!w.fx37 || typeof w.fx37 !== 'object' || Array.isArray(w.fx37)) w.fx37 = {};
    const f = w.fx37;
    if (!f.bars || typeof f.bars !== 'object' || Array.isArray(f.bars)) f.bars = {};
    if (!Array.isArray(f.pos)) f.pos = [];
    if (typeof f.seq !== 'number' || !isFinite(f.seq)) f.seq = 1;
    if (!f.loan || typeof f.loan !== 'object' || Array.isArray(f.loan))
      f.loan = { owed:0, principal:0, due:0, late:0, lateDay:0, taken:0, paid:0, since:0 };
    ['owed','principal','due','late','lateDay','taken','paid','since'].forEach(k => {
      if (typeof f.loan[k] !== 'number' || !isFinite(f.loan[k])) f.loan[k] = 0;
    });
    if (typeof f.credit !== 'number' || !isFinite(f.credit)) f.credit = this.cfg('creditStart', 60);
    if (typeof f.mode !== 'string' || !f.mode) f.mode = 'k';
    if (!f.stats || typeof f.stats !== 'object' || Array.isArray(f.stats)) f.stats = {};
    ['liq','liqLoss','trades','pnl','interest'].forEach(k => {
      if (typeof f.stats[k] !== 'number' || !isFinite(f.stats[k])) f.stats[k] = 0;
    });
    if (typeof f.lastDay !== 'number' || !isFinite(f.lastDay)) f.lastDay = 0;
    return f;
  },

  stocks(){ const P = this.P(); return P ? P.stocks() : []; },
  stock(sym){ const P = this.P(); return P ? P.stock(sym) : null; },
  minPrice(){ const P = this.P(); return P ? P.cfg('minPrice', 1) : 1; },
  lim(){ const P = this.P(); return P ? P.cfg('limitPct', 0.12) : 0.12; },
  volOf(st){ return Math.max(0.015, this.num(st && st.vol, 0.045)); },
  maxBars(){ return Math.max(20, Math.min(120, Math.floor(this.num(this.cfg('maxBars', 60), 60)))); },

  /* ---------------- 日K ---------------- */
  /* 一根蜡烛：实体来自给定开收，上下影线由确定性 hash 撑开，
     同一支股票同一天永远是同一根，刷新不变 */
  makeBar(sym, d, o, c, st){
    /* 天数可以是 0 或负数：存档第一天没有昨天，往前补出来的日子
       只能记成「史前」，只用来排序和取 hash，不参与任何结算 */
    const day = Math.floor(this.num(d, 1));
    let oo = Math.max(this.minPrice(), this.num(o, 0));
    let cc = Math.max(this.minPrice(), this.num(c, 0));
    if (!(oo > 0)) oo = cc;
    if (!(cc > 0)) cc = oo;
    const vol = this.volOf(st);
    const body = Math.abs(cc - oo);
    const pad = body * (0.25 + this.unit(sym + ':kb' + day) * 0.7) +
                oo * vol * (0.35 + this.unit(sym + ':kw' + day) * 0.9);
    const hi = Math.max(oo, cc) + pad * (0.45 + this.unit(sym + ':kh' + day) * 0.85);
    const lo = Math.max(this.minPrice(), Math.min(oo, cc) - pad * (0.45 + this.unit(sym + ':kl' + day) * 0.85));
    return { d:day, o:this.r2(oo), h:this.r2(hi), l:this.r2(lo), c:this.r2(cc) };
  },

  barsOf(sym){
    const f = this.ensure(); if (!f) return [];
    const a = f.bars[String(sym)];
    return Array.isArray(a) ? a : (f.bars[String(sym)] = []);
  },

  /* 老存档没有历史：从基准价正向走一段（带均值回归），再整体缩放，
     让最后一根收盘正好落在锚点上 —— 既不漂走，也接得上今天 */
  backfill(sym, want){
    const f = this.ensure(); if (!f) return [];
    const st = this.stock(sym); if (!st) return [];
    const arr = this.barsOf(sym);
    const N = Math.max(6, Math.min(this.maxBars(), Math.floor(this.num(want, 40))));
    if (arr.length >= N) return arr;
    const P = this.P();
    const sf = P ? P.ensure() : null;
    /* 锚点必须是「昨天收在哪儿」，不是今天的现价 ——
       不然今天这根的开盘价接不上昨天那根的收盘价，图上会缺口 */
    let anchor = arr.length ? this.num(arr[0].o, 0) : 0;
    if (!(anchor > 0)){
      const tb0 = this.todayBar(sym, 0);
      anchor = tb0 ? this.num(tb0.o, 0) : 0;
    }
    if (!(anchor > 0)) anchor = this.num(sf && sf.prices ? sf.prices[sym] : 0, 0);
    if (!(anchor > 0)) anchor = this.num(st.base, 100);
    const anchorDay = arr.length ? Math.floor(this.num(arr[0].d, this.day())) : this.day();
    const base = Math.max(this.minPrice(), this.num(st.base, 100));
    const lim = this.lim(), vol = this.volOf(st);
    const need = N - arr.length;
    const pre = [];
    let close = base;
    for (let k = 0; k < need; k++){
      const d = anchorDay - need + k;
      const pull = (base - close) / base * 0.16;
      let r = (this.unit(sym + ':kc' + d) * 2 - 1) * vol * 1.25 + pull;
      r = Math.max(-lim, Math.min(lim, r));
      const nc = Math.max(this.minPrice(), close * (1 + r));
      pre.push(this.makeBar(sym, d, close, nc, st));
      close = nc;
    }
    const lastC = pre.length ? this.num(pre[pre.length - 1].c, 0) : 0;
    let k2 = lastC > 0 ? anchor / lastC : 1;
    k2 = Math.max(0.05, Math.min(20, k2));
    if (Math.abs(k2 - 1) > 0.0005){
      pre.forEach(b => {
        b.o = this.r2(Math.max(this.minPrice(), b.o * k2));
        b.c = this.r2(Math.max(this.minPrice(), b.c * k2));
        b.h = this.r2(Math.max(b.o, b.c, b.h * k2));
        b.l = this.r2(Math.max(this.minPrice(), Math.min(b.o, b.c, b.l * k2)));
      });
    }
    f.bars[sym] = pre.concat(arr);
    const cap = this.maxBars();
    while (f.bars[sym].length > cap) f.bars[sym].shift();
    return f.bars[sym];
  },

  /* 收盘落一根：closedDay 的收盘价 = 滚动前的现价 */
  recordClose(closedDay, before){
    const f = this.ensure(); if (!f) return false;
    const d = Math.floor(this.num(closedDay, 0));
    if (!isFinite(d)) return false;
    const cap = this.maxBars();
    this.stocks().forEach(st => {
      const sym = st.sym;
      const c = this.num(before && before[sym], 0);
      if (!(c > 0)) return;
      const arr = this.barsOf(sym);
      const last = arr[arr.length - 1];
      if (last && this.num(last.d, 0) >= d) return;
      const o = last ? this.num(last.c, c) : this.r2(c);
      arr.push(this.makeBar(sym, d, o, c, st));
      while (arr.length > cap) arr.shift();
    });
    return true;
  },

  /* 今天这根用盘中真实开高低现 */
  todayBar(sym, prevC){
    const X = this.X(), P = this.P();
    let o = 0, h = 0, l = 0, c = 0;
    try {
      if (X && typeof X.allRows === 'function' && typeof X.curBucket === 'function'){
        const rows = X.allRows(X.curBucket()) || [];
        const q = rows.filter(x => x && x.sym === sym)[0];
        if (q){
          o = this.num(q.open, 0); h = this.num(q.high, 0);
          l = this.num(q.low, 0); c = this.num(q.price, 0);
        }
      }
    } catch(e){}
    if (!(c > 0) && P) c = this.num(P.price(sym), 0);
    if (!(c > 0)) return null;
    if (!(o > 0)) o = this.num(prevC, 0) || c;
    if (!(h > 0)) h = Math.max(o, c);
    if (!(l > 0)) l = Math.min(o, c);
    return { d:this.day(), o:this.r2(o),
      h:this.r2(Math.max(h, o, c)), l:this.r2(Math.min(l, o, c)), c:this.r2(c) };
  },

  series(sym, n){
    const days = Math.max(10, Math.min(this.maxBars(),
      Math.floor(this.num(n, this.cfg('chartDays', 40)))));
    this.backfill(sym, Math.max(10, days - 1));
    const f = this.ensure();
    if (!f) return { sym:sym, bars:[], hi:0, lo:0, chg:0, open:0, last:0, days:days };
    const arr = this.barsOf(sym).slice(-(days - 1));
    const prevC = arr.length ? this.num(arr[arr.length - 1].c, 0) : 0;
    const tb = this.todayBar(sym, prevC);
    const bars = arr.slice();
    if (tb){
      const tail = bars[bars.length - 1];
      if (!tail || this.num(tail.d, 0) < tb.d) bars.push(tb);
      else bars[bars.length - 1] = tb;
    }
    let hi = 0, lo = 0;
    bars.forEach(b => {
      hi = Math.max(hi, this.num(b.h, 0));
      lo = lo ? Math.min(lo, this.num(b.l, 0)) : this.num(b.l, 0);
    });
    const first = bars[0] || null, last = bars[bars.length - 1] || null;
    const chg = (first && last && this.num(first.o, 0) > 0)
      ? (this.num(last.c, 0) - this.num(first.o, 0)) / this.num(first.o, 0) : 0;
    return { sym:sym, bars:bars, hi:hi, lo:lo, chg:chg,
      open:first ? this.num(first.o, 0) : 0, last:last ? this.num(last.c, 0) : 0, days:days };
  },

  /* ---------------- 倍率 ---------------- */
  levTable(){ const D = this.D(); return (D && Array.isArray(D.FX37_LEV)) ? D.FX37_LEV : []; },
  levRow(x){
    const v = this.num(x, 1);
    return this.levTable().find(L => this.num(L && L.x, 0) === v) || null;
  },
  maxLev(){
    let m = 1;
    this.levTable().forEach(L => { m = Math.max(m, this.num(L && L.x, 1)); });
    return m;
  },
  levUnlocked(x){
    const L = this.levRow(x);
    if (!L) return false;
    return this.lv() >= Math.max(1, this.num(L.lv, 1));
  },
  bestLev(){
    let best = 1;
    this.levTable().forEach(L => { if (this.levUnlocked(L.x)) best = Math.max(best, this.num(L.x, 1)); });
    return best;
  },
  normLev(x){
    const v = Math.floor(this.num(x, 1));
    return Math.max(1, Math.min(this.maxLev(), isFinite(v) ? v : 1));
  },

  /* ---------------- 现价 ---------------- */
  markPrice(sym, live){
    if (live){
      try {
        const X = this.X();
        if (X && typeof X.allRows === 'function' && typeof X.curBucket === 'function'){
          const rows = X.allRows(X.curBucket()) || [];
          const q = rows.filter(x => x && x.sym === sym)[0];
          if (q && this.num(q.price, 0) > 0) return this.num(q.price, 0);
        }
      } catch(e){}
    }
    const P = this.P();
    return P ? this.num(P.price(sym), 0) : 0;
  },

  /* 强平价：权益跌到 维持保证金×仓位 的那一点
     多：open×(1+mmr) − 保证金/股
     空：open×(1−mmr) + 保证金/股 */
  liqPrice(p){
    const n = this.num(p && p.n, 0), open = this.num(p && p.open, 0), m = this.num(p && p.margin, 0);
    if (!(n > 0) || !(open > 0)) return 0;
    const mmr = Math.max(this.cfg('mmrFloor', 0.03), this.num(p && p.mmr, 0.08));
    const perShare = m / n;
    const raw = (p && p.side === 'short')
      ? open * (1 - mmr) + perShare
      : open * (1 + mmr) - perShare;
    return Math.max(this.minPrice(), this.r2(raw));
  },

  /* ---------------- 持仓 ---------------- */
  posList(){
    const f = this.ensure(); if (!f) return [];
    return f.pos.filter(p => p && this.num(p.n, 0) > 0).map(p => {
      const cur = this.markPrice(p.sym, false) || this.num(p.open, 0);
      const dir = (p.side === 'short') ? -1 : 1;
      const pnl = this.r2((cur - this.num(p.open, 0)) * this.num(p.n, 0) * dir);
      const st = this.stock(p.sym);
      const liq = this.liqPrice(p);
      const dist = (liq > 0 && cur > 0)
        ? (p.side === 'short' ? (liq - cur) / cur : (cur - liq) / cur) : 0;
      const margin = this.num(p.margin, 0);
      return {
        id:String(p.id), sym:String(p.sym), name:(st && st.name) || String(p.sym),
        side:(p.side === 'short' ? 'short' : 'long'), n:this.num(p.n, 0),
        open:this.num(p.open, 0), lev:this.num(p.lev, 1), margin:margin,
        notional:this.num(p.notional, 0), cur:this.r2(cur), pnl:pnl,
        pnlPct:margin > 0 ? pnl / margin : 0, liq:liq, dist:dist,
        rate:this.num(p.rate, 0), day:this.num(p.day, 0)
      };
    });
  },

  open(sym, side, n, lev){
    const f = this.ensure(), P = this.P();
    if (!f || !P) return { ok:false, msg:'盘面没开' };
    const st = this.stock(sym);
    if (!st) return { ok:false, msg:'没有这支' };
    if (f.pos.length >= Math.max(1, Math.floor(this.num(this.cfg('posMax', 8), 8))))
      return { ok:false, msg:this.txt('pos_full', '') };
    const x = this.normLev(lev);
    if (!this.levUnlocked(x)){
      const L = this.levRow(x) || {};
      return { ok:false, msg:this.fmt('lev_locked', { lv:this.num(L.lv, 1) }, '') };
    }
    const cur = this.r2(this.markPrice(sym, false));
    if (!(cur > 0)) return { ok:false, msg:'这支今天没价' };
    const cnt = Math.max(1, Math.min(999, Math.floor(this.num(n, 1))));
    const notional = this.r2(cur * cnt);
    const margin = Math.max(1, Math.round(notional / x));
    const coins = this.num(typeof state !== 'undefined' ? state.coins : 0, 0);
    if (coins < margin) return { ok:false, msg:this.fmt('no_money', { n:margin - Math.floor(coins) }, '') };
    state.coins = coins - margin;
    const L = this.levRow(x) || {};
    const pos = {
      id:'p' + (f.seq++), sym:String(sym), side:(side === 'short' ? 'short' : 'long'),
      n:cnt, open:cur, lev:x, notional:notional, margin:margin,
      mmr:this.num(L.mmr, 0.08), rate:this.num(L.rate, 0), day:this.day()
    };
    f.pos.push(pos);
    f.stats.trades += 1;
    /* 反向一开就站在强平线上（10 倍常见）—— 立刻判一次，别让它挂着装死 */
    this.checkLiq(false);
    try { if (typeof World !== 'undefined' && World.refresh) World.refresh(); } catch(e){}
    return { ok:true, pos:pos,
      msg:this.fmt('opened', { sym:st.name || sym,
        side:this.txt(pos.side === 'short' ? 'side_short' : 'side_long', ''),
        n:cnt, lev:x }, ''),
      talk:this.line('open', sym + ':' + (f.seq)) };
  },

  close(id){
    const f = this.ensure(); if (!f) return { ok:false, msg:this.txt('pos_none', '') };
    const key = String(id);
    const p = f.pos.filter(x => x && String(x.id) === key)[0];
    if (!p) return { ok:false, msg:this.txt('pos_none', '') };
    const cur = this.markPrice(p.sym, false) || this.num(p.open, 0);
    const dir = (p.side === 'short') ? -1 : 1;
    const pnl = this.r2((cur - this.num(p.open, 0)) * this.num(p.n, 0) * dir);
    const back = Math.max(0, Math.round(this.num(p.margin, 0) + pnl));
    state.coins = this.num(typeof state !== 'undefined' ? state.coins : 0, 0) + back;
    f.stats.pnl = this.r2(this.num(f.stats.pnl, 0) + pnl);
    f.stats.trades += 1;
    f.pos = f.pos.filter(x => x !== p);
    try { if (typeof World !== 'undefined' && World.refresh) World.refresh(); } catch(e){}
    return { ok:true, pnl:pnl, back:back,
      msg:this.fmt('closed', { pnl:(pnl >= 0 ? '+' : '') + pnl + ' 🪙' }, ''),
      talk:this.line('close', p.sym + ':' + p.id) };
  },

  closeAll(){
    const f = this.ensure(); if (!f) return { ok:false, n:0 };
    const ids = f.pos.filter(p => p && this.num(p.n, 0) > 0).map(p => p.id);
    let n = 0, pnl = 0;
    ids.forEach(id => {
      const r = this.close(id);
      if (r && r.ok){ n++; pnl += this.num(r.pnl, 0); }
    });
    return { ok:n > 0, n:n, pnl:this.r2(pnl) };
  },

  /* ---------------- 爆仓 ---------------- */
  kill(p){
    const f = this.ensure(); if (!f || !p) return false;
    const loss = Math.max(0, Math.round(this.num(p.margin, 0)));
    f.stats.liq += 1;
    f.stats.liqLoss = Math.round(this.num(f.stats.liqLoss, 0) + loss);
    f.stats.pnl = this.r2(this.num(f.stats.pnl, 0) - loss);
    f.credit = Math.max(this.cfg('creditMin', 20), this.num(f.credit, 60) - 5);
    f.pos = f.pos.filter(x => x !== p);
    const st = this.stock(p.sym);
    const side = this.txt(p.side === 'short' ? 'side_short' : 'side_long', '');
    try {
      if (typeof toast === 'function')
        toast('💥 ' + this.fmt('liq_text',
          { sym:(st && st.name) || p.sym, side:side, m:loss }, ''));
    } catch(e){}
    f.lastLiq = { sym:String(p.sym), side:String(p.side), m:loss, day:this.day(),
      talk:this.line('liq', p.sym + ':' + this.day()) };
    try { if (typeof World !== 'undefined' && World.refresh) World.refresh(); } catch(e){}
    return true;
  },

  checkLiq(live){
    const f = this.ensure(); if (!f) return { n:0 };
    let n = 0;
    f.pos.slice().forEach(p => {
      if (!p || this.num(p.n, 0) <= 0) return;
      const cur = this.markPrice(p.sym, live);
      if (!(cur > 0)) return;
      const liq = this.liqPrice(p);
      if (!(liq > 0)) return;
      const hit = (p.side === 'short') ? (cur >= liq) : (cur <= liq);
      if (!hit) return;
      if (this.kill(p)) n++;
    });
    return { n:n };
  },

  /* ---------------- 放贷 ---------------- */
  creditLimit(){
    const f = this.ensure(); if (!f) return 0;
    const base = this.num(this.cfg('loanBase', 500), 500) + this.lv() * this.num(this.cfg('loanPerLv', 150), 150);
    const cf = Math.max(0.2, Math.min(1.6, this.num(f.credit, 60) / 60));
    const cap = this.num(this.cfg('loanMax', 8000), 8000);
    return Math.min(cap, Math.max(100, Math.round(base * cf / 50) * 50));
  },
  loanInfo(){
    const f = this.ensure();
    const rate = this.num(this.cfg('loanRate', 0.012), 0.012);
    if (!f) return { owed:0, limit:0, left:0, due:0, late:0, credit:60, rate:rate, term:7, daysLeft:0 };
    const limit = this.creditLimit();
    const owed = Math.max(0, Math.round(this.num(f.loan.owed, 0)));
    const due = this.num(f.loan.due, 0);
    return { owed:owed, limit:limit, left:Math.max(0, limit - owed), due:due,
      late:Math.max(0, Math.floor(this.num(f.loan.late, 0))),
      credit:Math.max(0, Math.round(this.num(f.credit, 60))), rate:rate,
      term:Math.max(1, Math.floor(this.num(this.cfg('loanTerm', 7), 7))),
      daysLeft:due > 0 ? Math.max(0, due - this.day()) : 0 };
  },
  borrow(n){
    const f = this.ensure(); if (!f) return { ok:false, msg:'' };
    const info = this.loanInfo();
    let cnt = Math.floor(this.num(n, 0));
    if (cnt <= 0) return { ok:false, msg:'' };
    if (info.left <= 0) return { ok:false, msg:this.txt('loan_full', '') };
    cnt = Math.min(cnt, info.left);
    const L = f.loan;
    L.owed = Math.round(this.num(L.owed, 0) + cnt);
    L.principal = Math.round(this.num(L.principal, 0) + cnt);
    L.taken = Math.round(this.num(L.taken, 0) + cnt);
    L.since = this.day();
    L.due = this.day() + info.term;
    L.late = 0; L.lateDay = 0;
    state.coins = this.num(typeof state !== 'undefined' ? state.coins : 0, 0) + cnt;
    try { if (typeof World !== 'undefined' && World.refresh) World.refresh(); } catch(e){}
    return { ok:true, n:cnt, owed:L.owed,
      msg:this.fmt('loan_took', { n:cnt, d:info.term, t:L.owed }, ''),
      talk:this.line('loan', 'borrow:' + this.day()) };
  },
  repay(n){
    const f = this.ensure(); if (!f) return { ok:false, msg:'' };
    const L = f.loan;
    const owed = Math.max(0, Math.round(this.num(L.owed, 0)));
    if (owed <= 0) return { ok:false, msg:this.txt('loan_none', '') };
    let cnt = (n === 'all') ? owed : Math.floor(this.num(n, 0));
    cnt = Math.max(0, Math.min(owed, cnt));
    if (cnt <= 0) return { ok:false, msg:'' };
    const coins = this.num(typeof state !== 'undefined' ? state.coins : 0, 0);
    if (coins < cnt) return { ok:false, msg:this.fmt('no_money', { n:Math.ceil(cnt - coins) }, '') };
    state.coins = coins - cnt;
    L.owed = owed - cnt;
    L.paid = Math.round(this.num(L.paid, 0) + cnt);
    if (L.owed <= 0){
      L.owed = 0; L.principal = 0; L.due = 0; L.late = 0; L.lateDay = 0;
      f.credit = Math.min(100, Math.round(this.num(f.credit, 60) + 6));
    }
    try { if (typeof World !== 'undefined' && World.refresh) World.refresh(); } catch(e){}
    return { ok:true, n:cnt, owed:L.owed, msg:this.fmt('loan_paid', { n:cnt }, '') };
  },

  /* ---------------- 过夜 ---------------- */
  onNewDay(){
    const f = this.ensure(); if (!f) return { ok:false };
    const d = this.day();
    if (f.lastDay === d) return { ok:true, skipped:true };
    if (d < this.num(f.lastDay, 0)) return { ok:true, skipped:true };   /* 日子被往回拨，不结算 */
    f.lastDay = d;
    /* 融资利息：从保证金里扣，扣光了下一根就爆 */
    f.pos.forEach(p => {
      if (!p || this.num(p.n, 0) <= 0) return;
      const rate = this.num(p.rate, 0);
      if (rate <= 0) return;
      const borrowed = Math.max(0, this.num(p.notional, 0) - this.num(p.margin, 0));
      const fee = Math.round(borrowed * rate);
      if (fee > 0){
        p.margin = Math.max(0, this.num(p.margin, 0) - fee);
        f.stats.interest = Math.round(this.num(f.stats.interest, 0) + fee);
      }
    });
    /* 借条：每天计息，过期加罚 */
    const L = f.loan;
    if (this.num(L.owed, 0) > 0){
      const fee = Math.max(1, Math.round(this.num(L.owed, 0) * this.num(this.cfg('loanRate', 0.012), 0.012)));
      L.owed = Math.round(this.num(L.owed, 0) + fee);
      f.stats.interest = Math.round(this.num(f.stats.interest, 0) + fee);
      if (this.num(L.due, 0) > 0 && d > this.num(L.due, 0)){
        L.late = Math.round(this.num(L.late, 0) + 1);
        L.lateDay = d;
        L.owed = Math.round(this.num(L.owed, 0) * (1 + this.num(this.cfg('loanLate', 0.03), 0.03)));
        f.credit = Math.max(this.cfg('creditMin', 20), this.num(f.credit, 60) - 4);
        try {
          if (typeof toast === 'function')
            toast('🧾 ' + this.fmt('loan_late_text', { d:L.late }, ''));
        } catch(e){}
      }
    }
    const liq = this.checkLiq(false);
    return { ok:true, liq:liq };
  },

  /* ---------------- 包装 ---------------- */
  _keep(dst, src){
    if (!src) return dst;
    ['_fx21Wrapped','_fx29Wrapped','_fx30Wrapped','_fx31Wrapped','_fx33','_fx34','_fx35','_fx36Wrapped']
      .forEach(k => { if (src[k] !== undefined) dst[k] = src[k]; });
    return dst;
  },
  patchRoll(){
    const P = this.P();
    if (!P || typeof P.rollDay !== 'function' || P.rollDay._fx37) return false;
    const self = this, prev = P.rollDay, orig = prev.bind(P);
    const wrapped = function(){
      /* 重入闸：rollDay 里会顺带问到现价，现价又会回头问 rollDay。
         没有这道闸，只要 f.day 和 state.day 对不上就会自己咬自己。 */
      if (self._rolling) return orig();
      self._rolling = true;
      try {
        const sf = (typeof P.ensure === 'function') ? P.ensure() : null;
        const beforeDay = sf ? self.num(sf.day, 0) : 0;
        const before = {};
        if (sf && sf.prices){
          Object.keys(sf.prices).forEach(k => { before[k] = self.num(sf.prices[k], 0); });
        }
        const out = orig();
        const nd = sf ? self.num(sf.day, 0) : 0;
        if (nd > beforeDay){
          try { self.recordClose(nd - 1, before); } catch(e){}
          try { self.onNewDay(); } catch(e){}
        }
        return out;
      } finally { self._rolling = false; }
    };
    self._keep(wrapped, prev);
    wrapped._fx37 = true;
    P.rollDay = wrapped;
    return true;
  },

  init(){
    const r = { roll:false };
    try { r.roll = this.patchRoll(); } catch(e){ console.error('[fx37 roll]', e); }
    try { this.ensure(); } catch(e){}
    return r;
  }
};

if (typeof globalThis !== 'undefined') globalThis.FX37 = FX37;

try { FX37.init(); } catch(e){ try { console.error('[fx37 init]', e); } catch(e2){} }
