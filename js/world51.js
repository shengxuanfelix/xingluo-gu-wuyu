/* =========================================================
   world51.js —— FX5.1 上线前收口（规则层）
   1. 脏档自愈：行情日非有限值会让跨天结算链挂死，读档/跨天/切场景时归一化
   2. RNG 守卫：每日深渊中断后把全局 Math.random 还回去
   3. 挂单价合理区间：不让 0.01 / 999999 白占槽位
   绝不包装 FX29.rollDay 重入链；新增内容金币产出 0。
   ========================================================= */
'use strict';

const FX51 = {
  D(){ return (typeof DATA !== 'undefined' && DATA) ? DATA : null; },
  W(){ try { return (typeof World !== 'undefined' && World && World.w) ? World.w() : null; } catch(e){ return null; } },
  num(v, d){ const n = Number(v); return isFinite(n) ? n : (d === undefined ? 0 : d); },
  day(){ try { return Math.max(1, Math.floor(this.num(state.day, 1))); } catch(e){ return 1; } },
  txt(k, d){ const t = (this.D() && this.D().FX51_TEXTS) || {}; return t[k] || d || ''; },
  cfg(k, d){ const c = (this.D() && this.D().FX51_CFG) || {}; return c[k] === undefined ? d : c[k]; },

  ensure(){
    const w = this.W(); if (!w) return null;
    let f = w.fx51;
    if (!f || typeof f !== 'object' || Array.isArray(f)){ f = {}; w.fx51 = f; }
    if (typeof f.fixes !== 'number') f.fixes = 0;
    if (typeof f.lastDay !== 'number') f.lastDay = 0;
    if (typeof f.shortSince !== 'number') f.shortSince = 0;
    if (!Array.isArray(f.notices)) f.notices = [];
    return f;
  },
  notice(msg){ const f = this.ensure(); if (f && msg){ f.notices.push(String(msg)); if (f.notices.length > 8) f.notices.shift(); } },
  keep(dst, src){
    if (!dst || !src) return dst;
    try { Object.keys(src).forEach(k => { if (k.indexOf('_fx') === 0) dst[k] = src[k]; }); } catch(e){}
    return dst;
  },

  /* 只归一化非法值，合法存档一个字段都不动 */
  cleanNum(obj, key, def, min, max){
    if (!obj || typeof obj !== 'object') return 0;
    const v = obj[key];
    if (typeof v === 'number' && isFinite(v) && v >= (min === undefined ? 0 : min) &&
        (max === undefined || v <= max)) return 0;
    obj[key] = def;
    return 1;
  },

  sanitize(){
    const w = this.W(); if (!w) return 0;
    const f = this.ensure(); if (!f) return 0;
    let fixes = 0;
    const d = this.day();
    try {
      /* 1 行情日：非有限值会让 rollDay 包装链拿到非法基准，实测会挂死页面 */
      const sf = w.fx29;
      if (sf && typeof sf === 'object' && !Array.isArray(sf)){
        if (!(typeof sf.day === 'number' && isFinite(sf.day) && sf.day >= 0 && sf.day <= d)){
          const raw = Number(sf.day);
          sf.day = (isFinite(raw) && raw > d) ? d : Math.max(0, d - 1);
          fixes++;
        }
        if (!(typeof sf.tradeDay === 'number' && isFinite(sf.tradeDay) && sf.tradeDay >= 0 && sf.tradeDay <= d)){
          sf.tradeDay = d; fixes++;
        }
        fixes += this.cleanNum(sf, 'tradedToday', 0, 0, 9999);
        fixes += this.cleanNum(sf, 'dev', 0, 0, 1e6);
        if (!sf.prices || typeof sf.prices !== 'object' || Array.isArray(sf.prices)){ sf.prices = {}; fixes++; }
        Object.keys(sf.prices).forEach(sym => {
          const v = sf.prices[sym];
          if (!(typeof v === 'number' && isFinite(v) && v > 0)){ sf.prices[sym] = 1; fixes++; }
        });
        if (sf.portfolio && typeof sf.portfolio === 'object' && !Array.isArray(sf.portfolio)){
          Object.keys(sf.portfolio).forEach(sym => {
            const p = sf.portfolio[sym];
            if (!p || typeof p !== 'object' || Array.isArray(p)){ sf.portfolio[sym] = {n:0,avg:0}; fixes++; return; }
            fixes += this.cleanNum(p, 'n', 0, 0, 1e9);
            fixes += this.cleanNum(p, 'avg', 0, 0, 1e9);
          });
        } else if (sf.portfolio !== undefined){ sf.portfolio = {}; fixes++; }
        if (sf.stats && typeof sf.stats === 'object'){
          ['buys','sells','volume','realized'].forEach(k => { fixes += this.cleanNum(sf.stats, k, 0, 0, 1e12); });
        }
      }
      /* 2 挂单与冻结：坏单直接丢掉并释放对应冻结，免得 settleOrders 拿到非数组 */
      const kf = w.fx33;
      if (kf && typeof kf === 'object' && !Array.isArray(kf)){
        fixes += this.cleanNum(kf, 'frozen', 0, 0, 1e9);
        fixes += this.cleanNum(kf, 'crystals', 0, 0, 1e9);
        if (!kf.frozenShares || typeof kf.frozenShares !== 'object' || Array.isArray(kf.frozenShares)){ kf.frozenShares = {}; fixes++; }
        Object.keys(kf.frozenShares).forEach(sym => {
          if (!(typeof kf.frozenShares[sym] === 'number' && isFinite(kf.frozenShares[sym]) && kf.frozenShares[sym] >= 0)){
            kf.frozenShares[sym] = 0; fixes++;
          }
        });
        if (!kf.shorts || typeof kf.shorts !== 'object' || Array.isArray(kf.shorts)){ kf.shorts = {}; fixes++; }
        Object.keys(kf.shorts).forEach(sym => {
          const s = kf.shorts[sym];
          if (!s || typeof s !== 'object' || Array.isArray(s)){ kf.shorts[sym] = {n:0,avg:0,margin:0}; fixes++; return; }
          ['n','avg','margin'].forEach(k2 => { fixes += this.cleanNum(s, k2, 0, 0, 1e9); });
        });
        if (!Array.isArray(kf.orders)){
          kf.orders = []; fixes++;
        } else {
          const keep = [];
          kf.orders.forEach(o => {
            if (!o || typeof o !== 'object' || Array.isArray(o)){ fixes++; return; }
            const okN = typeof o.n === 'number' && isFinite(o.n) && o.n > 0;
            const okP = typeof o.price === 'number' && isFinite(o.price) && o.price > 0;
            const okD = typeof o.day === 'number' && isFinite(o.day);
            const okS = (o.side === 'buy' || o.side === 'sell') && typeof o.sym === 'string';
            if (okN && okP && okD && okS) keep.push(o);
            else {
              if (o.side === 'buy' && okP && okN) kf.frozen = Math.max(0, this.num(kf.frozen,0) - o.price*o.n);
              if (o.side === 'sell' && typeof o.sym === 'string')
                kf.frozenShares[o.sym] = Math.max(0, this.num(kf.frozenShares[o.sym],0) - this.num(o.n,0));
              fixes++;
            }
          });
          if (keep.length !== kf.orders.length) kf.orders = keep;
        }
        if (kf.mission && (typeof kf.mission !== 'object' || Array.isArray(kf.mission) ||
            !(typeof kf.mission.day === 'number' && isFinite(kf.mission.day)) ||
            !(typeof kf.mission.need === 'number' && isFinite(kf.mission.need)))){
          kf.mission = null; fixes++;
        }
        if (kf.bestiary && typeof kf.bestiary === 'object'){
          ['runs','clears','bestFloor','crystals'].forEach(k2 => {
            if (typeof kf.bestiary[k2] === 'number' && !isFinite(kf.bestiary[k2])){ kf.bestiary[k2] = 0; fixes++; }
          });
        }
      }
      /* 3 深渊层数与运行态 */
      const ab = w.fx14 && w.fx14.abyss;
      if (ab && typeof ab === 'object'){
        if (!(typeof ab.floor === 'number' && isFinite(ab.floor) && ab.floor >= 1 && ab.floor <= 12)){
          ab.floor = 1; fixes++;
        }
        ['best','runs'].forEach(k2 => { fixes += this.cleanNum(ab, k2, 0, 0, 1e9); });
        if (!Array.isArray(ab.deck) && ab.deck !== undefined){ ab.deck = []; fixes++; }
      }
      const r = w.fx18;
      if (r && typeof r === 'object'){
        ['hp','maxHp','step','deep','wins','deaths','k'].forEach(k2 => {
          fixes += this.cleanNum(r, k2, k2 === 'step' ? 1 : 0, 0, 1e9);
        });
        if (!(typeof r.step === 'number' && r.step >= 1 && r.step <= 6)){ r.step = 1; fixes++; }
        ['relics','choices','log','seen'].forEach(k2 => {
          if (r[k2] !== undefined && !Array.isArray(r[k2])){ r[k2] = []; fixes++; }
        });
      }
      /* 4 各层日闸，非有限值会让「今天结过了」恒成立或恒不成立 */
      [['fx31','divDay'],['fx34','lastDay'],['fx37','lastDay']].forEach(p => {
        try {
          const o = w[p[0]];
          if (o && typeof o[p[1]] === 'number' && !isFinite(o[p[1]])){ o[p[1]] = 0; fixes++; }
        } catch(e){}
      });
      try {
        if (w.fx40 && w.fx40.lot){
          if (!(typeof w.fx40.lot.day === 'number' && isFinite(w.fx40.lot.day))){ w.fx40.lot.day = d; fixes++; }
          if (!w.fx40.lot.rows || typeof w.fx40.lot.rows !== 'object'){ w.fx40.lot.rows = {}; fixes++; }
        }
      } catch(e){}
      /* 5 每日深渊中断后，全局 Math.random 还被固定种子顶着 */
      try {
        const A22 = (typeof FX22 !== 'undefined') ? FX22 : null;
        if (A22 && A22._rng && typeof A22.isDaily === 'function' && !A22.isDaily() &&
            typeof A22._restoreRandom === 'function'){
          A22._restoreRandom(); fixes++;
        }
      } catch(e){}
    } catch(e){}
    f.fixes = this.num(f.fixes, 0) + fixes;
    f.lastDay = d;
    if (fixes > 0) this.notice(this.txt('noticeTidy',''));
    return fixes;
  },

  /* 柜台上能看见的状态，只读不写钱 */
  status(){
    const K = (typeof FX33 !== 'undefined') ? FX33 : null;
    const f = K && K.ensure ? K.ensure() : null;
    if (!f) return { orders:0, shortN:0, shortKinds:0, frozen:0 };
    let shortN = 0, shortKinds = 0;
    Object.keys(f.shorts || {}).forEach(sym => {
      const n = this.num(f.shorts[sym] && f.shorts[sym].n, 0);
      if (n > 0){ shortN += n; shortKinds++; }
    });
    const s = this.ensure();
    if (shortN > 0){
      if (!s.shortSince) s.shortSince = this.day();
    } else if (s.shortSince) s.shortSince = 0;
    const heldDays = s.shortSince ? Math.max(0, this.day() - s.shortSince) : 0;
    return {
      orders: Array.isArray(f.orders) ? f.orders.length : 0,
      shortN: shortN, shortKinds: shortKinds,
      heldDays: heldDays,
      frozen: Math.max(0, this.num(f.frozen, 0))
    };
  },

  /* 最关键的安全网：ensure 是行情/交易每条路径的第一步。
     只做 O(1) 检查，不改 rollDay 重入链，也不改正常存档的任何值。 */
  patchEnsure(){
    const F = (typeof FX29 !== 'undefined') ? FX29 : null;
    if (!F || typeof F.ensure !== 'function' || F.ensure._fx51Wrapped) return false;
    const self = this, prev = F.ensure;
    const wrapped = function(){
      const f = prev.call(this);
      try {
        if (f){
          const d = self.day();
          if (!(typeof f.day === 'number' && isFinite(f.day) && f.day >= 0 && f.day <= d)){
            /* 与 FX41.syncMarketDay 对齐：未来日拉回当天，非有限/负数回到昨天。
               别自作主张把未来日也压到 d-1，否则历史断言读不到它的契约值。 */
            const raw = Number(f.day);
            f.day = (isFinite(raw) && raw > d) ? d : Math.max(0, d - 1);
          }
          if (!(typeof f.tradeDay === 'number' && isFinite(f.tradeDay) && f.tradeDay >= 0 && f.tradeDay <= d)){
            f.tradeDay = d;
          }
        }
        const A22 = (typeof FX22 !== 'undefined') ? FX22 : null;
        if (A22 && A22._rng && typeof A22.isDaily === 'function' && !A22.isDaily() &&
            typeof A22._restoreRandom === 'function') A22._restoreRandom();
      } catch(e){}
      return f;
    };
    this.keep(wrapped, prev);
    wrapped._fx51Wrapped = true;
    F.ensure = wrapped;
    return true;
  },

  /* 挂单价夹在现价的半倍到两倍之间 */
  patchOrder(){
    const K = (typeof FX33 !== 'undefined') ? FX33 : null;
    if (!K || typeof K.order !== 'function' || K.order._fx51Wrapped) return false;
    const self = this, prev = K.order;
    const wrapped = function(sym, side, n, price){
      let p = self.num(price, 0);
      if (p > 0){
        try {
          const cur = self.num(K.price(sym), 0);
          if (cur > 0){
            const lo = cur * self.num(self.cfg('priceBandLo',0.5),0.5);
            const hi = cur * self.num(self.cfg('priceBandHi',2),2);
            if (p < lo){ p = Math.round(lo*100)/100; self.notice(self.txt('priceLow','')); }
            else if (p > hi){ p = Math.round(hi*100)/100; self.notice(self.txt('priceHigh','')); }
          }
        } catch(e){}
      }
      return prev.call(this, sym, side, n, p);
    };
    this.keep(wrapped, prev);
    wrapped._fx51Wrapped = true;
    K.order = wrapped;
    return true;
  },

  /* 读档与重置的入口：运行时 RNG 接管不跨存档存活 */
  onLoaded(){
    try {
      const A22 = (typeof FX22 !== 'undefined') ? FX22 : null;
      if (A22 && A22._rng && typeof A22._restoreRandom === 'function') A22._restoreRandom();
    } catch(e){}
    try { return this.sanitize(); } catch(e){ return 0; }
  },

  init(){
    const r = { ensure:false, order:false, hooks:0, clean:0 };
    try { r.ensure = !!this.patchEnsure(); } catch(e){}
    try { r.order = !!this.patchOrder(); } catch(e){}
    const self = this;
    try {
      if (typeof Hooks !== 'undefined' && Hooks && typeof Hooks.on === 'function'){
        ['loaded','newDay','stateReset'].forEach(name => {
          try {
            Hooks.on(name, () => {
              try { (name === 'newDay') ? self.sanitize() : self.onLoaded(); } catch(e){}
            });
            r.hooks++;
          } catch(e){}
        });
      }
    } catch(e){}
    try { r.clean = this.sanitize(); } catch(e){}
    this._init = r;
    return r;
  }
};

if (typeof globalThis !== 'undefined') globalThis.FX51 = FX51;
try { FX51.init(); } catch(e){}
