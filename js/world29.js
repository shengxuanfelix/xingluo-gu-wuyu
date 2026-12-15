/* =========================================================
   world29.js —— FX3.0「盘面与骰子」规则层
   无 DOM。只做三件事：
   1) 刮刮乐（返还率全部 < 1，见 scratchEV）
   2) 把赌场结算的赔率语义掰正，并修掉三处正期望玩法
   3) 证券加限价单 / 做空 / 指数 / 券商任务；深渊加结晶与图鉴
   所有包装带 _fx33 标记，可重复调用。
   ========================================================= */
'use strict';

const FX33 = {
  D(){ return (typeof DATA !== 'undefined' && DATA) ? DATA : null; },
  W(){ try { return (typeof World !== 'undefined' && World && World.w) ? World.w() : null; } catch(e){ return null; } },
  F(){ return (typeof FX29 !== 'undefined' && FX29) ? FX29 : null; },
  A(){ return (typeof FX30 !== 'undefined' && FX30) ? FX30 : null; },
  E(){ return (typeof FX18 !== 'undefined' && FX18) ? FX18 : null; },
  X(){ return (typeof FX22 !== 'undefined' && FX22) ? FX22 : null; },
  num(v, d){ const n = Number(v); return isFinite(n) ? n : (d === undefined ? 0 : d); },
  day(){
    try { return Math.max(1, Math.floor(Number((typeof state !== 'undefined' && state.day) || 1))); }
    catch(e){ return 1; }
  },
  cfg(k, d){ const c = (this.D() && this.D().FX33_CFG) || {}; return c[k] === undefined ? d : c[k]; },
  txt(k, d){ const t = (this.D() && this.D().FX33_TEXTS) || {}; return t[k] || d || ''; },
  fmt(key, vars, fallback){
    let s = this.txt(key, fallback || '');
    const o = vars || {};
    Object.keys(o).forEach(k => { s = s.split('{' + k + '}').join(String(o[k])); });
    return s;
  },

  /* =========================================================
     存档
     ========================================================= */
  ensure(){
    const w = this.W(); if (!w) return null;
    if (!w.fx33 || typeof w.fx33 !== 'object' || Array.isArray(w.fx33)) w.fx33 = {};
    const f = w.fx33;

    if (!f.scratch || typeof f.scratch !== 'object' || Array.isArray(f.scratch)) f.scratch = {};
    const s = f.scratch;
    if (!Array.isArray(s.history)) s.history = [];
    if (!s.stats || typeof s.stats !== 'object' || Array.isArray(s.stats)) s.stats = {};
    ['bought','won','spent','gained','best'].forEach(k => { if (typeof s.stats[k] !== 'number') s.stats[k] = 0; });
    if (typeof s.day !== 'number') s.day = 0;
    if (typeof s.boughtToday !== 'number') s.boughtToday = 0;
    if (s.open !== null && (typeof s.open !== 'object' || Array.isArray(s.open))) s.open = null;
    if (s.last !== null && (typeof s.last !== 'object' || Array.isArray(s.last))) s.last = null;

    if (!Array.isArray(f.orders)) f.orders = [];
    if (!f.shorts || typeof f.shorts !== 'object' || Array.isArray(f.shorts)) f.shorts = {};
    if (typeof f.frozen !== 'number') f.frozen = 0;
    if (!f.frozenShares || typeof f.frozenShares !== 'object' || Array.isArray(f.frozenShares)) f.frozenShares = {};
    if (f.mission !== null && (typeof f.mission !== 'object' || Array.isArray(f.mission))) f.mission = null;
    /* 昨日收盘的山谷指数：用来算今天的涨跌 */
    if (typeof f.idxPrev !== 'number') f.idxPrev = 0;

    if (typeof f.crystals !== 'number') f.crystals = 0;
    if (!f.bestiary || typeof f.bestiary !== 'object' || Array.isArray(f.bestiary)) f.bestiary = {};
    const b = f.bestiary;
    ['runs','clears','bestFloor','crystals'].forEach(k => { if (typeof b[k] !== 'number') b[k] = 0; });
    if (!Array.isArray(b.miles)) b.miles = [];
    if (b.last !== null && (typeof b.last !== 'object' || Array.isArray(b.last))) b.last = null;

    if (!f.stats || typeof f.stats !== 'object' || Array.isArray(f.stats)) f.stats = {};
    ['scratchBought','scratchPayout','ordersFilled','shortPnl','missionsDone'].forEach(k => {
      if (typeof f.stats[k] !== 'number') f.stats[k] = 0;
    });
    return f;
  },

  /* =========================================================
     一、刮刮乐
     ========================================================= */
  scratchDefs(){
    const D = this.D();
    return (D && Array.isArray(D.FX33_SCRATCH)) ? D.FX33_SCRATCH : [];
  },
  scratchDef(id){
    const key = String(id || '');
    return this.scratchDefs().find(d => String(d.id) === key) || null;
  },
  /* 精确返还率 = Σ(mult × w) / Σw。回归直接断言这里 < 1。 */
  scratchEV(def){
    if (!def || !Array.isArray(def.tiers)) return 0;
    let w = 0, ev = 0;
    def.tiers.forEach(t => {
      const tw = Math.max(0, this.num(t.w, 0));
      w += tw; ev += Math.max(0, this.num(t.mult, 0)) * tw;
    });
    return w > 0 ? ev / w : 0;
  },
  _rollTier(def){
    const ts = (def && Array.isArray(def.tiers)) ? def.tiers : [];
    let sum = 0;
    ts.forEach(t => { sum += Math.max(0, this.num(t.w, 0)); });
    if (!sum) return { mult:0, label:'', em:'' };
    let r = Math.random() * sum;
    for (let i = 0; i < ts.length; i++){
      r -= Math.max(0, this.num(ts[i].w, 0));
      if (r < 0) return ts[i];
    }
    return ts[ts.length - 1];
  },
  _syms(){
    const D = this.D();
    const s = (D && Array.isArray(D.FX33_SCRATCH_SYMS)) ? D.FX33_SCRATCH_SYMS : [];
    return s.length >= 3 ? s : ['⭐','🍒','🔔'];
  },
  _pickIdx(n, k){
    const pool = [];
    for (let i = 0; i < n; i++) pool.push(i);
    const out = [];
    for (let i = 0; i < k && pool.length; i++){
      const j = Math.floor(Math.random() * pool.length);
      out.push(pool.splice(j, 1)[0]);
    }
    return out;
  },
  _hasTriple(g){
    const c = {};
    for (let i = 0; i < g.length; i++){
      c[g[i]] = (c[g[i]] || 0) + 1;
      if (c[g[i]] >= 3) return true;
    }
    return false;
  },
  _makeGrid(def, tier){
    const syms = this._syms();
    const n = Math.max(6, Math.floor(this.num(def && def.grid, 9)));
    const g = new Array(n).fill(null);
    const mult = this.num(tier && tier.mult, 0);
    if (mult >= 1){
      const win = syms[Math.floor(Math.random() * syms.length)];
      this._pickIdx(n, 3).forEach(i => { g[i] = win; });
      for (let i = 0; i < n; i++){
        if (g[i]) continue;
        let s = win, guard = 0;
        while (s === win && guard++ < 40) s = syms[Math.floor(Math.random() * syms.length)];
        g[i] = s;
      }
      return g;
    }
    /* 空票：反复重摇，直到凑不出三个一样的 */
    for (let tries = 0; tries < 60; tries++){
      for (let i = 0; i < n; i++) g[i] = syms[Math.floor(Math.random() * syms.length)];
      if (!this._hasTriple(g)) return g.slice();
    }
    return syms.map((s, i) => s).concat(syms).slice(0, n);
  },

  scratchBuy(id){
    const f = this.ensure(); if (!f) return { ok:false, msg:this.txt('scratch_empty','') };
    const def = this.scratchDef(id);
    if (!def) return { ok:false, msg:'没有这种票' };
    const s = f.scratch;
    const td = this.day();
    if (s.day !== td){ s.day = td; s.boughtToday = 0; }
    if (s.open && !s.open.done) return { ok:false, msg:this.txt('scratch_open_left','') };
    if (this.num(s.boughtToday, 0) >= this.num(def.dailyLimit, 99)) return { ok:false, msg:this.txt('scratch_limit','') };
    const coins = this.num((typeof state !== 'undefined' ? state.coins : 0), 0);
    if (coins < def.price) return { ok:false, msg:this.txt('scratch_poor','') };
    state.coins = coins - def.price;
    s.boughtToday = this.num(s.boughtToday, 0) + 1;
    s.stats.bought = this.num(s.stats.bought, 0) + 1;
    s.stats.spent = this.num(s.stats.spent, 0) + def.price;
    f.stats.scratchBought = this.num(f.stats.scratchBought, 0) + 1;
    const tier = this._rollTier(def);
    s.open = {
      id:def.id, price:def.price, mult:this.num(tier.mult, 0),
      label:tier.label || '', em:tier.em || '',
      grid:this._makeGrid(def, tier),
      opened:new Array(Math.max(6, Math.floor(this.num(def.grid, 9)))).fill(false),
      done:false, at:Date.now()
    };
    try { if (typeof Sound !== 'undefined' && Sound.play) Sound.play('click'); } catch(e){}
    if (!this._quiet){ try { if (typeof World !== 'undefined' && World.refresh) World.refresh(); } catch(e){} }
    return { ok:true, def:def, tier:tier };
  },

  scratchReveal(i){
    const f = this.ensure(); if (!f) return { ok:false };
    const t = f.scratch.open;
    if (!t || t.done) return { ok:false, msg:this.txt('scratch_done','') };
    const idx = Math.floor(this.num(i, -1));
    if (idx < 0 || idx >= t.grid.length) return { ok:false };
    if (t.opened[idx]) return { ok:false };
    t.opened[idx] = true;
    let all = true;
    for (let k = 0; k < t.opened.length; k++) if (!t.opened[k]) { all = false; break; }
    if (all) this._scratchSettle(t);
    try { if (typeof Sound !== 'undefined' && Sound.play) Sound.play('click'); } catch(e){}
    return { ok:true, all:all };
  },

  scratchOpenAll(){
    const f = this.ensure(); if (!f) return { ok:false };
    const t = f.scratch.open;
    if (!t || t.done) return { ok:false, msg:this.txt('scratch_done','') };
    const last = this._scratchSettle(t);
    try { if (typeof World !== 'undefined' && World.refresh) World.refresh(); } catch(e){}
    return { ok:true, last:last };
  },

  _scratchSettle(t){
    if (!t || t.done) return null;
    const f = this.ensure(); if (!f) return null;
    const s = f.scratch;
    t.done = true;
    for (let i = 0; i < t.opened.length; i++) t.opened[i] = true;
    const mult = this.num(t.mult, 0);
    const price = this.num(t.price, 0);
    const payout = Math.max(0, Math.round(price * mult));
    state.coins = this.num(state.coins, 0) + payout;
    if (mult > 1) s.stats.won = this.num(s.stats.won, 0) + 1;
    s.stats.gained = this.num(s.stats.gained, 0) + payout;
    s.stats.best = Math.max(this.num(s.stats.best, 0), mult);
    f.stats.scratchPayout = this.num(f.stats.scratchPayout, 0) + payout;
    s.history.unshift({ day:this.day(), id:t.id, mult:mult, price:price, payout:payout });
    if (s.history.length > 30) s.history.length = 30;
    s.last = {
      id:t.id, mult:mult, price:price, payout:payout,
      net:payout - price, label:t.label, em:t.em
    };
    return s.last;
  },

  /* =========================================================
     二、赌场赔率语义修正
     旧 Casino.settle(win, stake, mult) 在赢时直接 chips += stake*mult，
     而下注时并不扣本金 —— 所以 mult 实际是「净倍数」，
     但所有玩法都按「总返还倍数」在传，等于每种玩法的返还率都虚高一倍。
     这里统一折算成净倍数，再对三处正期望玩法单独收口。
     ========================================================= */
  patchPayTable(){
    const D = this.D();
    const g = (D && Array.isArray(D.CASINO_GAMES)) ? D.CASINO_GAMES[0] : null;
    if (!g || !Array.isArray(g.symbols) || g.symbols.length < 5) return false;
    const pays = [6, 10, 18, 30, 55];
    g.symbols.forEach((s, i) => { if (pays[i] != null) s.pay = pays[i]; });
    return true;
  },

  patchVipRebate(){
    const D = this.D();
    if (!D || !D.CASINO || !Array.isArray(D.CASINO.vip)) return false;
    const table = [0, 0.01, 0.025, 0.045, 0.07];
    D.CASINO.vip.forEach((v, i) => { if (table[i] != null) v.rebate = table[i]; });
    return true;
  },

  patchSettle(){
    if (typeof Casino === 'undefined' || !Casino || typeof Casino.settle !== 'function' || Casino.settle._fx33) return false;
    const self = this;
    const orig = Casino.settle.bind(Casino);
    const wrapped = function(win, stake, mult, extra){
      const k = extra && extra.kind;
      const b = self.num(stake, 1);
      let total = self.num(mult, 1);
      let tie = false;

      /* 廿一点和局应该退本金，不能算输 */
      if (k === 'bj' && !win && extra &&
          self.num(extra.pv, 99) <= 21 && self.num(extra.pv, -1) === self.num(extra.dv, -2)){
        win = true; total = 1; tie = true;
      }

      if (k === 'mem' && win && !(extra && extra.giveUp)){
        /* 12 张牌每张至少翻一次，正常一局 18—24 次；
           16 次以内属于记得极准，26 次以上基本是乱点。 */
        const flips = self.num(extra.flips, 99);
        if (flips <= 18) total = 1 + Math.round(b * 0.3) / b;
        else if (flips <= 22) total = 1 + Math.round(b * 0.05) / b;
        else if (flips <= 26) total = 1 - Math.round(b * 0.2) / b;
        else { win = false; total = 1; }
      }
      if (k === 'racing' && win){
        total = 1 + Math.round(b * 3.5) / b;
      }

      /* 旧 settle 的 mult 是净倍数：赢时加 stake*mult。
         total 可以小于 1，表示只拿回一部分（部分返还）。 */
      const net = win ? (total - 1) : 1;
      const out = orig(win, b, net, extra);
      if (out && typeof out === 'object'){
        out.total = total;
        out.net = out.delta;
        out.tie = tie;
      }
      return out;
    };
    wrapped._fx33 = true;
    Casino.settle = wrapped;
    return true;
  },

  patchSlots(){
    if (typeof Casino === 'undefined' || !Casino || typeof Casino.slots !== 'function' || Casino.slots._fx33) return false;
    const self = this;
    const wrapped = function(bet){
      const D = self.D();
      const syms = (D && Array.isArray(D.CASINO_GAMES) && D.CASINO_GAMES[0] && Array.isArray(D.CASINO_GAMES[0].symbols))
        ? D.CASINO_GAMES[0].symbols : [];
      if (!syms.length) return null;
      const b = this.bet(bet);
      if (!this.canBet(b)) return null;
      const roll = () => syms[Math.floor(Math.random() * syms.length)];
      let a = roll(), bb = roll(), c = roll();
      const pity = this.pity(false);
      if (pity){ a = bb = c = syms[0]; }
      let total = 0;
      if (a.id === bb.id && bb.id === c.id){
        total = self.num(a.pay, 6);
      }
      /* 两个相同不再给奖：这一档会把三个相同的贡献抵消掉，
         正是旧版返还率超过 100% 的来源。赔率已经调高来补偿。 */
      const win = total > 0;
      this.settle(win, b, total || 1, {
        kind:'slots', reels:[a.em, bb.em, c.em], pity, mult:total
      });
      try { if (typeof Sound !== 'undefined' && Sound.play) Sound.play(win && total > 1 ? 'level' : 'click'); } catch(e){}
      try {
        if (typeof toast === 'function'){
          const L = this.w().casino.last || {};
          toast('🎰 ' + a.em + bb.em + c.em + ' · ' +
            (total > 1 ? '中了 +' : total >= 1 ? '退回 ' : '没中 -') +
            Math.abs(self.num(L.delta, 0)) + '🪙');
        }
      } catch(e){}
      return null;
    };
    wrapped._fx33 = true;
    Casino.slots = wrapped;
    return true;
  },

  /* 翻牌配原本是必赢：下注不扣本金，全配完稳拿 3—6 倍。
     现在按翻牌次数分档，奖励压到接近回本；连翻太多算没配上。 */
  patchMemory(){
    if (typeof Casino === 'undefined' || !Casino) return false;
    if (typeof Casino.memStart === 'function' && !Casino.memStart._fx33){
      const self = this;
      const os = Casino.memStart.bind(Casino);
      const ws = function(bet){
        const r = os(bet);
        try {
          const g = self.W().casino.game;
          if (g && g.kind === 'mem'){ g.miss = 0; }
        } catch(e){}
        return r;
      };
      ws._fx33 = true;
      Casino.memStart = ws;
    }
    return true;
  },

  casinoSnapshot(){
    if (typeof Casino === 'undefined' || !Casino) return null;
    const out = {};
    ['slots','dice','blackjack','roulette','memory','racing'].forEach(k => { out[k] = !!(Casino[k] && Casino[k]._fx33); });
    out.settle = !!(Casino.settle && Casino.settle._fx33);
    return out;
  },

  /* =========================================================
     三、证券：指数 / 限价单 / 做空 / 券商任务
     ========================================================= */
  stocks(){ const F = this.F(); return F ? F.stocks() : []; },
  stock(sym){ const F = this.F(); return F ? F.stock(sym) : null; },
  price(sym){ const F = this.F(); return F ? this.num(F.price(sym), 0) : 0; },

  indexPrice(){
    const list = this.stocks();
    if (!list.length) return 0;
    /* 按各支的基准价加权，和说明书里写的口径一致 */
    let num = 0, den = 0;
    list.forEach(s => {
      const p = this.price(s.sym);
      const w = Math.max(1, this.num(s.base, 100));
      if (p > 0){ num += p * w; den += w; }
    });
    return den ? Math.round(num / den * 100) / 100 : 0;
  },
  indexDef(){ const D = this.D(); return (D && D.FX33_INDEX) ? D.FX33_INDEX : null; },

  orders(){
    const f = this.ensure(); if (!f) return [];
    return Array.isArray(f.orders) ? f.orders.slice() : [];
  },

  order(sym, side, n, price){
    const f = this.ensure(); if (!f) return { ok:false, msg:'还没准备好' };
    const F = this.F(); if (!F) return { ok:false, msg:'盘面没开' };
    if (String(sym) === 'IDX') return { ok:false, msg:'指数只用来看看' };
    const st = this.stock(sym); if (!st) return { ok:false, msg:'没有这支' };
    side = (side === 'sell') ? 'sell' : 'buy';
    n = Math.max(1, Math.min(9999, Math.floor(this.num(n, 1))));
    price = Math.round(this.num(price, 0) * 100) / 100;
    if (price <= 0) return { ok:false, msg:'价格不对' };
    if (f.orders.length >= this.cfg('orderMax', 8)) return { ok:false, msg:this.txt('order_full','') };
    const cur = this.price(sym);
    if (side === 'buy' && price >= cur) return { ok:false, msg:this.txt('order_need_low','') };
    if (side === 'sell' && price <= cur) return { ok:false, msg:this.txt('order_need_high','') };

    if (side === 'buy'){
      const amount = Math.round(price * n * 100) / 100;
      const cost = amount + F.feeOf(amount);
      if (this.num(state.coins, 0) < cost) return { ok:false, msg:this.txt('order_poor','') };
      state.coins = this.num(state.coins, 0) - cost;
      f.frozen = this.num(f.frozen, 0) + cost;
    } else {
      const have = F.shares(sym) - this.num((f.frozenShares || {})[sym], 0);
      if (have < n) return { ok:false, msg:'手上没这么多股' };
      f.frozenShares[sym] = this.num((f.frozenShares || {})[sym], 0) + n;
    }
    f.orders.push({
      id:'o' + Date.now() + '_' + Math.floor(Math.random() * 1000),
      sym:String(sym), side:side, n:n, price:price, day:this.day()
    });
    try { if (typeof World !== 'undefined' && World.refresh) World.refresh(); } catch(e){}
    return { ok:true };
  },

  cancelOrder(id){
    const f = this.ensure(); if (!f) return { ok:false };
    const F = this.F(); if (!F) return { ok:false };
    const key = String(id || '');
    const o = f.orders.find(x => String(x.id) === key);
    if (!o) return { ok:false };
    this._refundOrder(f, F, o);
    f.orders = f.orders.filter(x => String(x.id) !== key);
    try { if (typeof World !== 'undefined' && World.refresh) World.refresh(); } catch(e){}
    return { ok:true };
  },

  _refundOrder(f, F, o){
    if (o.side === 'buy'){
      const amount = Math.round(this.num(o.price, 0) * this.num(o.n, 0) * 100) / 100;
      const cost = amount + F.feeOf(amount);
      f.frozen = Math.max(0, this.num(f.frozen, 0) - cost);
      state.coins = this.num(state.coins, 0) + cost;
    } else {
      const s = String(o.sym);
      f.frozenShares[s] = Math.max(0, this.num((f.frozenShares || {})[s], 0) - this.num(o.n, 0));
    }
  },

  settleOrders(){
    const f = this.ensure(); if (!f) return { filled:0, expired:0 };
    const F = this.F(); if (!F) return { filled:0, expired:0 };
    /* 持仓与交易统计在 w.fx29，挂单冻结在 w.fx33，两个存档不能串 */
    const sf = (typeof F.ensure === 'function') ? F.ensure() : null;
    if (!sf) return { filled:0, expired:0 };
    if (!f.orders.length) return { filled:0, expired:0 };
    let filled = 0, expired = 0;
    const keep = [];
    f.orders.forEach(o => {
      const cur = this.price(o.sym);
      let hit = (o.side === 'buy') ? (cur <= this.num(o.price, 0)) : (cur >= this.num(o.price, 0));
      if (!hit){
        if (this.day() - this.num(o.day, this.day()) >= this.cfg('orderKeepDays', 5)){
          this._refundOrder(f, F, o);
          expired++;
        } else keep.push(o);
        return;
      }
      /* 成交：按挂单价算，不做滑点 */
      const amount = Math.round(this.num(o.price, 0) * this.num(o.n, 0) * 100) / 100;
      const fee = F.feeOf(amount);
      if (o.side === 'buy'){
        f.frozen = Math.max(0, this.num(f.frozen, 0) - (amount + fee));
        const pos = sf.portfolio[o.sym] || (sf.portfolio[o.sym] = { n:0, avg:0 });
        const oldN = this.num(pos.n, 0), oldAvg = this.num(pos.avg, 0);
        pos.avg = (oldN + this.num(o.n, 0)) > 0
          ? Math.round((oldN * oldAvg + amount) / (oldN + this.num(o.n, 0)) * 100) / 100
          : this.num(o.price, 0);
        pos.n = oldN + this.num(o.n, 0);
        f.stats.ordersFilled = this.num(f.stats.ordersFilled, 0) + 1;
        sf.stats.buys = this.num(sf.stats.buys, 0) + 1;
      } else {
        f.frozenShares[o.sym] = Math.max(0, this.num((f.frozenShares || {})[o.sym], 0) - this.num(o.n, 0));
        const pos = sf.portfolio[o.sym];
        if (pos){
          const before = this.num(pos.avg, 0);
          pos.n = Math.max(0, this.num(pos.n, 0) - this.num(o.n, 0));
          if (pos.n === 0) pos.avg = 0;
          sf.stats.realized = Math.round(this.num(sf.stats.realized, 0) + (this.num(o.price, 0) - before) * this.num(o.n, 0));
        }
        state.coins = this.num(state.coins, 0) + Math.max(0, amount - fee);
        sf.stats.sells = this.num(sf.stats.sells, 0) + 1;
      }
      f.stats.volume = Math.round(this.num(f.stats.volume, 0) + amount);
      sf.stats.volume = Math.round(this.num(sf.stats.volume, 0) + amount);
      f.stats.ordersFilled = this.num(f.stats.ordersFilled, 0) + 1;
      try { F.logPush({ t:'order', sym:o.sym, n:this.num(o.n, 0), price:this.num(o.price, 0), amount:amount, fee:fee, side:o.side }); } catch(e){}
      filled++;
    });
    f.orders = keep;
    if (filled || expired){
      try { if (F.refreshQuiet) F.refreshQuiet(); } catch(e){}
    }
    return { filled:filled, expired:expired };
  },

  shorts(){
    const f = this.ensure(); if (!f) return [];
    return Object.keys(f.shorts || {}).filter(k => this.num(f.shorts[k] && f.shorts[k].n, 0) > 0)
      .map(k => ({ sym:k, n:this.num(f.shorts[k].n, 0), avg:this.num(f.shorts[k].avg, 0) }));
  },

  short(sym, n){
    const f = this.ensure(); if (!f) return { ok:false, msg:'还没准备好' };
    const F = this.F(); if (!F) return { ok:false, msg:'盘面没开' };
    const st = this.stock(sym); if (!st) return { ok:false, msg:'没有这支' };
    const cur = this.price(sym);
    if (cur <= 0) return { ok:false, msg:'这支今天没价' };
    n = Math.max(1, Math.min(this.cfg('shortMaxShares', 60), Math.floor(this.num(n, 1))));
    const have = this.num((f.shorts[sym] || {}).n, 0);
    if (have + n > this.cfg('shortMaxShares', 60)) return { ok:false, msg:this.txt('short_max','') };
    const margin = Math.round(cur * n * this.cfg('shortMargin', 0.5));
    if (this.num(state.coins, 0) < margin) return { ok:false, msg:'保证金不够 · 需要 ' + margin + '🪙' };
    state.coins = this.num(state.coins, 0) - margin;
    f.frozen = this.num(f.frozen, 0) + margin;
    const amount = Math.round(cur * n * 100) / 100;
    const fee = F.feeOf(amount);
    state.coins = this.num(state.coins, 0) + Math.max(0, amount - fee);
    const slot = f.shorts[sym] || (f.shorts[sym] = { n:0, avg:0, margin:0 });
    const oldN = this.num(slot.n, 0), oldAvg = this.num(slot.avg, 0);
    slot.avg = Math.round(((oldN * oldAvg) + cur * n) / (oldN + n) * 100) / 100;
    slot.n = oldN + n;
    slot.margin = this.num(slot.margin, 0) + margin;
    try { if (typeof World !== 'undefined' && World.refresh) World.refresh(); } catch(e){}
    return { ok:true, n:n, price:cur };
  },

  cover(sym, n){
    const f = this.ensure(); if (!f) return { ok:false, msg:'还没准备好' };
    const F = this.F(); if (!F) return { ok:false, msg:'盘面没开' };
    const slot = f.shorts[sym];
    const have = this.num(slot && slot.n, 0);
    if (have <= 0) return { ok:false, msg:this.txt('short_none','') };
    n = Math.max(1, Math.min(have, Math.floor(this.num(n, have))));
    const cur = this.price(sym);
    const amount = Math.round(cur * n * 100) / 100;
    const fee = F.feeOf(amount);
    const cost = amount + fee;
    if (this.num(state.coins, 0) < cost) return { ok:false, msg:'金币不够买回 · 需要 ' + Math.ceil(cost) + '🪙' };
    const avg = this.num(slot.avg, cur);
    state.coins = this.num(state.coins, 0) - cost;
    const pnl = Math.round((avg - cur) * n - fee);
    slot.n = have - n;
    if (slot.n <= 0){ slot.n = 0; slot.avg = 0; }
    const back = Math.round(this.num(slot.margin, 0) * (n / Math.max(1, have)));
    slot.margin = Math.max(0, this.num(slot.margin, 0) - back);
    f.frozen = Math.max(0, this.num(f.frozen, 0) - back);
    state.coins = this.num(state.coins, 0) + back;
    f.stats.shortPnl = this.num(f.stats.shortPnl, 0) + pnl;
    try { if (typeof World !== 'undefined' && World.refresh) World.refresh(); } catch(e){}
    return { ok:true, n:n, pnl:pnl };
  },

  /* 价格涨到建仓价 1.45 倍就强平，避免无限亏损 */
  checkShortCall(){
    const f = this.ensure(); if (!f) return { called:0 };
    const F = this.F(); if (!F) return { called:0 };
    let called = 0;
    Object.keys(f.shorts || {}).forEach(sym => {
      const slot = f.shorts[sym];
      const n = this.num(slot && slot.n, 0);
      if (n <= 0) return;
      const cur = this.price(sym), avg = this.num(slot.avg, 0);
      if (avg > 0 && cur >= avg * this.cfg('shortCallAt', 1.45)){
        const amount = Math.round(cur * n * 100) / 100;
        const fee = F.feeOf(amount);
        /* 强平必须扣钱：钱不够就扣到 0，不能平了仓却一分不出 */
        state.coins = Math.max(0, this.num(state.coins, 0) - amount - fee);
        f.stats.shortPnl = this.num(f.stats.shortPnl, 0) - fee;
        slot.n = 0; slot.avg = 0;
        f.frozen = Math.max(0, this.num(f.frozen, 0) - this.num(slot.margin, 0));
        slot.margin = 0;
        called++;
        try { if (typeof toast === 'function') toast('📈 ' + this.txt('short_call', '') + '（' + sym + '）'); } catch(e){}
      }
    });
    return { called:called };
  },

  missionPool(){
    const D = this.D();
    return (D && Array.isArray(D.FX33_MISSIONS)) ? D.FX33_MISSIONS : [];
  },
  mission(){
    const f = this.ensure(); if (!f) return null;
    const td = this.day();
    if (!f.mission || f.mission.day !== td){
      const pool = this.missionPool();
      if (!pool.length) return null;
      const pick = pool[Math.floor(Math.random() * pool.length)];
      f.mission = { day:td, id:pick.id, text:pick.text, need:this.num(pick.need, 1), got:0, done:false, reward:pick.reward || { coins:0 } };
    }
    return f.mission;
  },
  missionTick(kind, n){
    const f = this.ensure(); if (!f) return null;
    const m = this.mission();
    if (!m || m.done) return m;
    const id = m.id;
    /* hold 型看的是「收盘时手上有没有仓」，不能看到一次就累加一次；
       行情刷新会反复调用这里，累加会让任务一天内凭空完成。 */
    if (id === 'm_hold'){
      if (kind !== 'hold') return m;
      m.got = Math.max(this.num(m.got, 0), this.num(n, 0));
      if (m.got < m.need) return m;
    } else {
      let add = 0;
      if (id === 'm_buy' && kind === 'buy') add = this.num(n, 1);
      else if (id === 'm_sell' && kind === 'sell') add = this.num(n, 1);
      else if (id === 'm_trade' || id === 'm_trade3'){
        if (kind === 'buy' || kind === 'sell' || kind === 'trade') add = this.num(n, 1);
      }
      else if (id === 'm_daytrade'){
        if (kind === 'buy' || kind === 'sell' || kind === 'trade') add = this.num(n, 1);
      }
      else if (id === 'm_profit'){
        if (kind === 'profit') add = this.num(n, 1);
      }
      else if (id === 'm_order'){
        if (kind === 'order') add = this.num(n, 1);
      }
      else if (id === 'm_short'){
        if (kind === 'short') add = this.num(n, 1);
      }
      if (!add) return m;
      m.got = this.num(m.got, 0) + add;
      if (m.got < m.need) return m;
    }
    if (m.got >= m.need){
      m.done = true;
      const coins = Math.round(this.num(m.reward && m.reward.coins, 0));
      if (coins > 0) state.coins = this.num(state.coins, 0) + coins;
      f.stats.missionsDone = this.num(f.stats.missionsDone, 0) + 1;
      try { if (typeof toast === 'function') toast('📋 ' + this.txt('mission_done', '') + ' +' + coins + '🪙'); } catch(e){}
    }
    return m;
  },

  /* =========================================================
     四、深渊：结晶与图鉴
     ========================================================= */
  crystalCfg(){ const D = this.D(); return (D && D.FX33_CRYSTAL) || {}; },
  crystals(){
    const f = this.ensure(); if (!f) return 0;
    return this.num(f.crystals, 0);
  },
  crystalAdd(n){
    const f = this.ensure(); if (!f) return 0;
    const add = Math.max(0, Math.round(this.num(n, 0)));
    if (!add) return this.num(f.crystals, 0);
    f.crystals = this.num(f.crystals, 0) + add;
    f.bestiary.crystals = this.num(f.bestiary.crystals, 0) + add;
    return f.crystals;
  },
  crystalShop(){
    const D = this.D();
    return (D && Array.isArray(D.FX33_CRYSTAL_SHOP)) ? D.FX33_CRYSTAL_SHOP : [];
  },
  buyCrystal(id){
    const f = this.ensure(); if (!f) return { ok:false, msg:'还没准备好' };
    const def = this.crystalShop().find(x => String(x.id) === String(id));
    if (!def) return { ok:false, msg:'没有这件' };
    if (this.num(f.crystals, 0) < def.cost) return { ok:false, msg:this.txt('abyss_shop_none','') };
    f.crystals = this.num(f.crystals, 0) - def.cost;
    let text = '';
    if (def.kind === 'relic'){
      let relic = null;
      try {
        const E = this.E();
        if (E && typeof E.giveRandomRelic === 'function') relic = E.giveRandomRelic();
      } catch(e){}
      text = relic ? '遗物「' + (relic.name || '旧物') + '」' : '一件旧物';
    } else if (def.kind === 'rank'){
      let pts = Math.max(1, Math.round(this.num(def.n, 25)));
      try {
        const X = this.X();
        if (X && typeof X.ensure === 'function'){
          const xf = X.ensure();
          if (xf && xf.rank){ xf.rank.pts = this.num(xf.rank.pts, 0) + pts; }
        }
      } catch(e){}
      text = '声望 +' + pts;
    } else {
      text = def.name || '东西';
    }
    if (!Array.isArray(f.purchases)) f.purchases = [];
    f.purchases.unshift({ day:this.day(), id:def.id, cost:def.cost });
    if (f.purchases.length > 30) f.purchases.length = 30;
    try { if (typeof Sound !== 'undefined' && Sound.play) Sound.play('rare'); } catch(e){}
    try { if (typeof toast === 'function') toast('💠 ' + this.fmt('abyss_bought', { name:text }, '换到了 ' + text)); } catch(e){}
    try { if (typeof World !== 'undefined' && World.refresh) World.refresh(); } catch(e){}
    return { ok:true, text:text };
  },
  bestiary(){
    const f = this.ensure(); if (!f) return null;
    return f.bestiary;
  },
  abyssReward(deep, win){
    const f = this.ensure(); if (!f) return null;
    const C = this.crystalCfg();
    const b = f.bestiary;
    b.runs = this.num(b.runs, 0) + 1;
    if (win) b.clears = this.num(b.clears, 0) + 1;
    const d = Math.max(0, Math.floor(this.num(deep, 0)));
    b.bestFloor = Math.max(this.num(b.bestFloor, 0), d);
    const perFloor = Math.max(1, this.num(C.perFloor, 1));
    const clearBonus = win ? Math.max(0, this.num(C.perClear, 12)) : 0;
    const gain = Math.round(d * perFloor + clearBonus);
    if (gain > 0) this.crystalAdd(gain);
    b.last = { deep:d, win:!!win, gain:gain, day:this.day() };
    [5, 10, 15, 20].forEach(n => { if (d >= n && b.miles.indexOf(n) < 0) b.miles.push(n); });
    b.miles.sort((a, c) => a - c);
    if (gain > 0){
      try { if (typeof toast === 'function') toast('💠 这一趟带回 ' + gain + ' 枚结晶'); } catch(e){}
    }
    return b.last;
  },

  /* =========================================================
     五、包装：把新逻辑挂到旧流程上
     ========================================================= */
  /* 包装一层时要把旧包装的标记带过来，否则老回归认不出 FX31/FX29 的痕迹 */
  _keepMarks(dst, src){
    if (!src) return dst;
    ['_fx21Wrapped','_fx29Wrapped','_fx31Wrapped','_fx30Wrapped'].forEach(k => {
      try { if (src[k]) dst[k] = src[k]; } catch(e){}
    });
    return dst;
  },

  patchMarket(){
    const F = this.F();
    if (!F || typeof F.rollDay !== 'function' || F.rollDay._fx33) return false;
    const self = this;
    const prev = F.rollDay;
    const orig = prev.bind(F);
    const wrapped = function(){
      /* 先记住滚动前的指数，滚动后它就是「昨收」 */
      let prevIdx = 0;
      try { prevIdx = self.indexPrice(); } catch(e){ prevIdx = 0; }
      const out = orig();
      try {
        const f = self.ensure();
        if (f && prevIdx > 0) f.idxPrev = prevIdx;
      } catch(e){}
      try { self.settleOrders(); } catch(e){}
      try { self.checkShortCall(); } catch(e){}
      try { if (F.positions) self.missionTick('hold', F.positions().length); } catch(e){}
      return out;
    };
    self._keepMarks(wrapped, prev);
    wrapped._fx33 = true;
    F.rollDay = wrapped;
    return true;
  },

  patchTrade(){
    const F = this.F(); if (!F) return false;
    const self = this;
    if (typeof F.buy === 'function' && !F.buy._fx33){
      const prev = F.buy;
      const ob = prev.bind(F);
      const wb = function(sym, n){
        const r = ob(sym, n);
        if (r && r.ok){
          try { self.missionTick('buy', 1); } catch(e){}
          try { self.missionTick('trade', 1); } catch(e){}
        }
        return r;
      };
      self._keepMarks(wb, prev);
      wb._fx33 = true; F.buy = wb;
    }
    if (typeof F.sell === 'function' && !F.sell._fx33){
      const prev = F.sell;
      const os = prev.bind(F);
      const ws = function(sym, n){
        const r = os(sym, n);
        if (r && r.ok){
          try { self.missionTick('sell', 1); } catch(e){}
          try { self.missionTick('trade', 1); } catch(e){}
        }
        return r;
      };
      self._keepMarks(ws, prev);
      ws._fx33 = true; F.sell = ws;
    }
    return true;
  },

  patchAbyss(){
    const X = this.X();
    if (!X || typeof X.finishHook !== 'function' || X.finishHook._fx33) return false;
    const self = this;
    const prev = X.finishHook;
    const orig = prev.bind(X);
    const wrapped = function(win){
      let deep = 0;
      try {
        const E = self.E();
        const r = (E && typeof E.ensure === 'function') ? E.ensure() : null;
        let a = null;
        try { if (typeof FX14 !== 'undefined' && FX14 && FX14.abyss) a = FX14.abyss(); } catch(e){}
        deep = Math.max(self.num(r && r.deep, 0), self.num(a && a.floor, 0));
      } catch(e){}
      const out = orig(win === true);
      try { self.abyssReward(deep === 0 ? self.num((self.bestiary() || {}).last && self.bestiary().last.deep, 0) : deep, win === true); } catch(e){}
      return out;
    };
    self._keepMarks(wrapped, prev);
    wrapped._fx33 = true;
    X.finishHook = wrapped;
    return true;
  },

  /* =========================================================
     六、诊断
     ========================================================= */
  diagnostics(){
    const f = this.ensure();
    const out = {
      version:(this.D() && this.D().FX33_VERSION) || '',
      hasSave:!!f,
      scratch:{ ev:{}, bought:0, spent:0, gained:0 },
      casino:{},
      market:{ orders:0, shorts:0, mission:null, index:this.indexPrice() },
      abyss:{ crystals:0, bestFloor:0, runs:0, clears:0, miles:[] }
    };
    this.scratchDefs().forEach(d => { out.scratch.ev[d.id] = Math.round(this.scratchEV(d) * 10000) / 10000; });
    if (f){
      out.scratch.bought = this.num(f.scratch.stats.bought, 0);
      out.scratch.spent = this.num(f.scratch.stats.spent, 0);
      out.scratch.gained = this.num(f.scratch.stats.gained, 0);
      out.market.orders = f.orders.length;
      out.market.shorts = this.shorts().length;
      out.market.mission = this.mission();
      out.abyss.crystals = this.num(f.crystals, 0);
      out.abyss.bestFloor = this.num(f.bestiary.bestFloor, 0);
      out.abyss.runs = this.num(f.bestiary.runs, 0);
      out.abyss.clears = this.num(f.bestiary.clears, 0);
      out.abyss.miles = f.bestiary.miles.slice();
    }
    out.casino = this.casinoSnapshot();
    return out;
  },

  init(){
    const r = {
      pay:this.patchPayTable(), vip:this.patchVipRebate(),
      settle:this.patchSettle(), slots:this.patchSlots(), memory:this.patchMemory(),
      market:this.patchMarket(), trade:this.patchTrade(), abyss:this.patchAbyss()
    };
    this._installHooks();
    return r;
  },

  _installHooks(){
    try {
      if (typeof Hooks !== 'undefined' && Hooks.on && !this._hooked){
        this._hooked = true;
        Hooks.on('newDay', () => { try { this.missionTick('hold', (this.F() && this.F().positions) ? this.F().positions().length : 0); } catch(e){} });
      }
    } catch(e){}
  }
};

if (typeof globalThis !== 'undefined') globalThis.FX33 = FX33;

/* 加载即生效：此处 Casino / FX29 / FX22 / FX18 均已定义 */
try { FX33.init(); } catch(e){ try { console.error('[fx33 init]', e); } catch(e2){} }
