/* =========================================================
   world27.js —— FX2.8「余波」· 规则层 FX31
   ---------------------------------------------------------
   纯规则，无 DOM。负责：
     · 镇上消息：注入行情偏置，让盘面跟着小镇的事走
     · 持仓过夜股息（有上限，不能躺着刷钱）
     · 批量卖出：赢家了结 / 一键清仓，算作一单
     · 余波：几天前的选择被人重新提起
     · 久留美的连载：一天一段，柜台后面的旧事
     · 谷底留言与远征手记：只记录，不改任何战斗数值
   包装全部带幂等标记；不修改旧数据表，不动 DATA.SCENES / NPCS。
   ========================================================= */
'use strict';

const FX31 = {
  D(){ return (typeof DATA !== 'undefined' && DATA) ? DATA : null; },
  W(){ try { return (typeof World !== 'undefined' && World && World.w) ? World.w() : null; } catch(e){ return null; } },
  F(){ if (typeof FX29 !== 'undefined' && FX29) return FX29;
       return (typeof globalThis !== 'undefined' && globalThis.FX29) ? globalThis.FX29 : null; },
  A(){ if (typeof FX30 !== 'undefined' && FX30) return FX30;
       return (typeof globalThis !== 'undefined' && globalThis.FX30) ? globalThis.FX30 : null; },
  E(){ if (typeof FX28 !== 'undefined' && FX28) return FX28;
       return (typeof globalThis !== 'undefined' && globalThis.FX28) ? globalThis.FX28 : null; },
  day(){ const F = this.F(); return F ? F.day() : Math.max(1, Math.floor(Number((typeof state !== 'undefined' && state.day) || 1))); },
  num(v, d){ const n = Number(v); return isFinite(n) ? n : (d || 0); },
  cfg(k, d){ const c = (this.D() && this.D().FX31_CFG) || {}; return c[k] === undefined ? d : c[k]; },
  txt(k, d){ const t = (this.D() && this.D().FX31_TEXTS) || {}; return t[k] || d || ''; },
  hash(s){ const F = this.F(); return F ? F.hash(s) : 0.5; },

  /* ---------------- 存档 ---------------- */
  ensure(){
    const w = this.W(); if (!w) return null;
    if (!w.fx31 || typeof w.fx31 !== 'object' || Array.isArray(w.fx31)) w.fx31 = {};
    const f = w.fx31;
    if (typeof f.day !== 'number') f.day = 0;
    if (typeof f.divDay !== 'number') f.divDay = 0;
    if (!f.arc || typeof f.arc !== 'object' || Array.isArray(f.arc)) f.arc = {};
    if (typeof f.arc.step !== 'number' || f.arc.step < 0) f.arc.step = 0;
    if (typeof f.arc.day !== 'number') f.arc.day = 0;
    if (!f.after || typeof f.after !== 'object' || Array.isArray(f.after)) f.after = {};
    if (!f.journal || !Array.isArray(f.journal)) f.journal = [];
    if (!f.lastEvent || typeof f.lastEvent !== 'object' || Array.isArray(f.lastEvent)) f.lastEvent = {};
    return f;
  },

  /* ---------------- 一、镇上消息 ---------------- */
  tagWeight(tag){
    const F = this.F();
    let wx = '';
    try { wx = String((typeof state !== 'undefined' && state.weather) || ''); } catch(e){}
    let fest = false;
    try { fest = !!(this.D().festival && this.D().festival(this.day())); } catch(e){}
    let w = 1;
    if (tag === 'rain' && /rain|storm/i.test(wx)) w += 2.4;
    if (tag === 'festival' && fest) w += 2.4;
    if (tag === 'harvest') w += Math.min(1.2, this.num((this.W().stats || {}).harvest, 0) * 0.004);
    if (tag === 'fish') w += Math.min(1.2, ((this.W().ponds || []).filter(p => p && p.fish).length) * 0.3);
    if (tag === 'pet') w += Math.min(1.0, Object.keys(this.W().pets || {}).length * 0.25);
    if (tag === 'ore') w += Math.min(1.0, this.num((this.W().skills || {}).mining, 0) * 0.15);
    if (tag === 'deep' && F){
      try { const A = this.A(); if (A && A.asc && A.asc() > 0) w += 1.0; } catch(e){}
    }
    return Math.max(0.2, w);
  },
  pickIndex(day){
    const list = (this.D() && this.D().FX31_EVENTS) || [];
    if (!list.length) return 0;
    const weights = list.map(x => this.tagWeight(x.tag));
    const total = weights.reduce((s, x) => s + x, 0);
    let r = this.hash(this.cfg('eventSalt', 'fx31evt') + ':' + this.num(day, 1)) * total;
    let i = 0;
    for (; i < list.length; i++){ r -= weights[i]; if (r <= 0) break; }
    return Math.max(0, Math.min(list.length - 1, i));
  },
  marketEvent(day){
    const D = this.D(); if (!D) return null;
    const list = D.FX31_EVENTS || [];
    if (!list.length) return null;
    const d = this.num(day, this.day());
    let i = this.pickIndex(d);
    /* 相邻两天别连着念同一张告示，仍然完全确定性 */
    if (d > 1 && list.length > 1 && list[i].id === list[this.pickIndex(d - 1)].id)
      i = (i + 1) % list.length;
    return list[i];
  },
  eventBias(day){
    const e = this.marketEvent(day);
    return (e && e.bias && typeof e.bias === 'object') ? e.bias : {};
  },
  patchBias(){
    const F = this.F(); if (!F || !F.biasOf || F.biasOf._fx31Wrapped) return false;
    const self = this, orig = F.biasOf.bind(F);
    const wrapped = function(day){
      const base = orig(day) || {};
      const d = self.num(day, self.day());
      const eb = self.eventBias(d);
      Object.keys(eb).forEach(k => { base[k] = (base[k] || 0) + eb[k]; });
      return base;
    };
    wrapped._fx31Wrapped = true;
    F.biasOf = wrapped;
    return true;
  },

  /* ---------------- 二、过夜股息 ----------------
     只按跨天那一刻的旧价与旧持仓结算，一天最多一次；
     空仓不写日志，免得把旧的成交单断言挤乱。 */
  settleDividend(prevPrices, prevShares){
    const F = this.F(); if (!F) return { ok:false, amount:0 };
    const f = this.ensure(); if (!f) return { ok:false, amount:0 };
    const d = this.day();
    if (f.divDay === d) return { ok:false, amount:0 };
    f.divDay = d;
    let amount = 0;
    const detail = [];
    Object.keys(prevShares || {}).forEach(sym => {
      const n = Math.max(0, Math.floor(this.num(prevShares[sym], 0)));
      if (n <= 0) return;
      const p = Math.max(1, this.num(prevPrices[sym], 0));
      const one = Math.floor(n * p * this.cfg('divYield', 0.011) * 100) / 100;
      if (one > 0){ detail.push({ sym:sym, n:n, amount:one }); amount += one; }
    });
    amount = Math.round(Math.min(this.cfg('divCap', 120), amount) * 100) / 100;
    if (amount <= 0) return { ok:true, amount:0, detail:[] };
    try { if (typeof state !== 'undefined') state.coins = this.num(state.coins, 0) + amount; } catch(e){}
    F.logPush({ t:'div', amount:amount, detail:detail });
    return { ok:true, amount:amount, detail:detail };
  },
  patchRollDay(){
    const F = this.F(); if (!F || !F.rollDay || F.rollDay._fx31Wrapped) return false;
    const self = this, orig = F.rollDay.bind(F);
    const wrapped = function(){
      const f = F.ensure();
      const before = f ? JSON.parse(JSON.stringify(f.prices || {})) : {};
      const shares = {};
      if (f && f.portfolio && typeof f.portfolio === 'object'){
        Object.keys(f.portfolio).forEach(k => { shares[k] = self.num((f.portfolio[k] || {}).n, 0); });
      }
      const r = orig();
      if (r === true){
        /* 跨天那一刻记下开盘时刻，盘中 80 格分时从这里起算 */
        try { F.ensure().dayStartAt = Date.now(); } catch(e){}
        self._bucket = self.bucket();
        self.settleDividend(before, shares);
      }
      return r;
    };
    wrapped._fx31Wrapped = true;
    F.rollDay = wrapped;
    return true;
  },

  /* ---------------- 二·补 交易护栏 ----------------
     老存档被改坏 / 迁移时字段类型不对，价格或持仓出现负数或天文数字，
     一次卖出就能凭空造出上亿金币。买卖入口先把状态夹回合法区间，
     正常存档一个字节都不动（只在越界时写回）。 */
  sanitizeMarket(){
    const F = this.F(); if (!F) return 0;
    const f = F.ensure(); if (!f) return 0;
    const min = F.cfg('minPrice', 1), maxSh = F.cfg('maxShares', 9999);
    let fixed = 0;
    F.stocks().forEach(st => {
      const p = Number(f.prices[st.sym]);
      if (!isFinite(p) || p < min){
        f.prices[st.sym] = Math.max(min, F.num(st.base, min)); fixed++;
      }
      const pos = f.portfolio[st.sym];
      if (pos && typeof pos === 'object'){
        const n = Number(pos.n);
        if (!isFinite(n) || n < 0 || n > maxSh){
          pos.n = Math.max(0, Math.min(maxSh, Math.floor(isFinite(n) ? n : 0))); fixed++;
        }
        /* 空仓时 avg 就该是 0，别当成脏值抬回价格，否则「已清仓」会假装有持仓 */
        if (pos.n > 0){
          const a = Number(pos.avg);
          if (!isFinite(a) || a < min){
            pos.avg = Math.max(min, Number(f.prices[st.sym]) || min); fixed++;
          }
        } else if (Number(pos.avg) !== 0){ pos.avg = 0; fixed++; }
      }
    });
    Object.keys(f.portfolio).forEach(sym => {
      if (!F.stock(sym) || !f.portfolio[sym] || typeof f.portfolio[sym] !== 'object')
        { delete f.portfolio[sym]; fixed++; }
    });
    return fixed;
  },
  patchTradeGuard(){
    const F = this.F(); if (!F || F.buy._fx31Wrapped) return false;
    const self = this;
    ['buy','sell'].forEach(name => {
      const orig = F[name].bind(F);
      const wrapped = function(sym, n){
        try { self.sanitizeMarket(); } catch(e){}
        /* 一笔单子里价格要锁住，不然 cost / 均价 / 成交单会各算各的 */
        const prevLock = self._lock;
        self._lock = {};
        try { return orig(sym, n); } finally { self._lock = prevLock; }
      };
      wrapped._fx31Wrapped = true;
      F[name] = wrapped;
    });
    return true;
  },

  /* ---------------- 三、批量交易 ----------------
     一键了结算一单，不占满当日 30 笔的额度，也不逐笔弹提示。 */
  batchSell(mode){
    const F = this.F(); if (!F) return { ok:false, text:'柜台还没开' };
    const f = F.ensure();
    const list = (F.positions() || []).filter(p => mode === 'winners' ? p.pnl > 0 : p.n > 0);
    if (!list.length) return { ok:false, text:this.txt('batchNone', '手上没有能卖的') };
    const keepDay = f.tradedToday;
    let gain = 0, count = 0;
    list.forEach(p => {
      f.tradedToday = 0;                     // 每支都放行，最后统一记成一单
      const r = F.sell(p.sym, p.n);
      if (r && r.ok){ gain += this.num(r.gain, 0); count += 1; }
    });
    f.tradedToday = Math.min(this.cfg('maxBatchTrades', 30), keepDay + 1);
    F.logPush({ t:'batch', mode:mode, count:count, gain:Math.round(gain * 100) / 100 });
    return { ok:count > 0, count:count, gain:Math.round(gain * 100) / 100,
      text:count ? (this.txt('batchDone', '一单结清') + ' · ' + count + ' 支 · +' + Math.floor(gain) + '🪙') : this.txt('batchNone', '手上没有能卖的') };
  },

  /* ---------------- 四、余波 ---------------- */
  afterTemplate(row){
    const list = this.D().FX31_AFTERGLOW || [];
    const hay = String((row && row.label) || '') + String((row && row.title) || '') + String((row && row.answer) || '');
    for (let i = 0; i < list.length; i++){
      if (hay.indexOf(list[i].key) >= 0) return list[i];
    }
    return this.D().FX31_AFTERGLOW_DEFAULT;
  },
  afterglowFor(){
    const f = this.ensure(); if (!f) return null;
    const E = this.E(); const w = this.W();
    const logs = (w && w.fx28 && Array.isArray(w.fx28.log)) ? w.fx28.log : [];
    const d = this.day();
    const lo = this.cfg('afterglowMinGap', 2), hi = this.cfg('afterglowMaxGap', 7);
    for (let i = 0; i < logs.length; i++){
      const row = logs[i];
      if (!row || typeof row !== 'object') continue;
      const gap = d - this.num(row.day, 0);
      if (!isFinite(gap) || gap < lo || gap > hi) continue;
      const tpl = this.afterTemplate(row);
      if (!tpl) continue;
      const key = String(row.day) + ':' + String(row.title || '') + ':' + String(row.label || '');
      const done = f.after[key];
      return { key:key, em:tpl.em, title:tpl.title,
        lines:(tpl.lines || []).slice(), opts:(tpl.opts || []).slice(),
        fromLabel:String(row.label || ''), fromDay:this.num(row.day, 0), gap:gap,
        choice:(done && typeof done === 'object') ? this.num(done.choice, -1) : -1,
        answer:(done && typeof done === 'object') ? String(done.answer || '') : '' };
    }
    return null;
  },
  answerAfterglow(key, idx){
    const f = this.ensure(); if (!f) return { ok:false };
    const cur = this.afterglowFor();
    if (!cur || cur.key !== String(key)) return { ok:false, msg:'这段已经翻过去了' };
    if (cur.choice >= 0) return { ok:false, msg:'你已经回过这句了' };
    const n = Math.floor(this.num(idx, -1));
    const opt = cur.opts[n];
    if (!opt) return { ok:false, msg:'没找着这句' };
    f.after[String(key)] = { choice:n, answer:String(opt.answer || ''), day:this.day() };
    return { ok:true, label:String(opt.label || ''), answer:String(opt.answer || '') };
  },

  /* ---------------- 五、久留美的连载 ---------------- */
  arcChapter(){
    const D = this.D(), f = this.ensure(); if (!D || !f) return null;
    const list = D.FX31_KURUMI_ARC || [];
    const step = Math.max(0, Math.min(list.length, Math.floor(this.num(f.arc.step, 0))));
    if (step >= list.length) return { done:true, step:step, total:list.length };
    return Object.assign({ step:step, total:list.length, done:false }, list[step]);
  },
  arcCanAdvance(){
    const f = this.ensure(); if (!f) return false;
    const c = this.arcChapter();
    return !!c && !c.done && f.arc.day !== this.day();
  },
  advanceArc(){
    const f = this.ensure(); if (!f) return { ok:false };
    if (!this.arcCanAdvance()) return { ok:false, msg:this.txt('arcToday', '今天先到这儿') };
    const c = this.arcChapter();
    f.arc.day = this.day();
    f.arc.step = c.step + 1;
    f.arc.last = { title:String(c.title || ''), reply:String(c.reply || ''),
      answer:String(c.answer || ''), day:this.day() };
    return { ok:true, title:c.title, reply:String(c.reply || ''), answer:String(c.answer || ''),
      remaining:c.total - f.arc.step };
  },

  /* ---------------- 六、深渊：留言与手记 ---------------- */
  asc(){ const A = this.A(); try { return A && A.asc ? this.num(A.asc(), 0) : 0; } catch(e){ return 0; } },
  abyssNote(){
    const list = this.D().FX31_ABYSS_NOTES || [];
    const a = this.asc();
    let got = list[0] || null;
    list.forEach(x => { if (a >= this.num(x.min, 0)) got = x; });
    return got;
  },
  journal(){
    const f = this.ensure();
    return f ? f.journal.slice(0, this.cfg('journalKeep', 12)) : [];
  },
  journalPush(reason){
    const f = this.ensure(); if (!f) return null;
    let floor = 1;
    try { const a = (typeof FX14 !== 'undefined' && FX14.abyss) ? FX14.abyss() : null;
          if (a) floor = Math.max(1, this.num(a.floor, 1)); } catch(e){}
    const row = { day:this.day(), reason:String(reason || 'end'), floor:floor, asc:this.asc(),
      at:Date.now(), text:String((this.D().FX31_ABYSS_AFTER || {})[reason] || '') };
    f.journal.unshift(row);
    if (f.journal.length > this.cfg('journalKeep', 12)) f.journal.length = this.cfg('journalKeep', 12);
    return row;
  },
  patchFinishRun(){
    if (typeof FX18 === 'undefined' || !FX18 || !FX18.finishRun || FX18.finishRun._fx31Wrapped) return false;
    const self = this, orig = FX18.finishRun.bind(FX18);
    const wrapped = function(reason){
      const r = orig.call(this, reason);
      try { self.journalPush(reason); } catch(e){}
      return r;
    };
    wrapped._fx31Wrapped = true;
    FX18.finishRun = wrapped;
    return true;
  },

  /* =========================================================
     七、实时行情
     日线仍由 FX29.rollDay 给出（确定性、可存档）；盘中价在此基础上
     沿「昨收 → 今收」的路径行走，叠加分时噪声、大盘共振与突发消息。
     所有计算都是纯函数（day + bucket + sym），刷新页面不会跳价。
     ========================================================= */
  tune(k, d){ const t = (this.D() && this.D().FX31_TUNE) || {}; return t[k] === undefined ? d : t[k]; },
  tuneMarket(){
    const D = this.D(); if (!D || !D.FX29_CFG || D.FX29_CFG._fx31Tuned) return false;
    D.FX29_CFG.limitPct = this.tune('limitPct', 0.18);
    (D.FX29_STOCKS || []).forEach(s => {
      s.vol = Math.round(Math.max(this.tune('volMin', 0.08), this.num(s.vol, 0.06) * this.tune('volScale', 0.92)) * 1000) / 1000;
    });
    /* 改成实时行情后，场景说明不能还写着「一天翻一次」 */
    if (D.FX29_TEXTS && D.FX29_TEXTS.headSub)
      D.FX29_TEXTS.headSub = '盘中实时跳动 · 每 3 秒一跳，柜台一直有人';
    D.FX29_CFG._fx31Tuned = true;
    return true;
  },
  dayStart(){
    const F = this.F(); const f = F ? F.ensure() : null;
    if (f && typeof f.dayStartAt === 'number' && isFinite(f.dayStartAt)) return f.dayStartAt;
    const now = Date.now();
    if (f) f.dayStartAt = now - 120000;   // 老档按「已过半天」开盘
    return now - 120000;
  },
  bucket(){
    const sec = Math.max(1, this.tune('tickSec', 3)) * 1000;
    const b = Math.floor((Date.now() - this.dayStart()) / sec);
    return Math.max(0, Math.min(this.tune('bars', 80) - 1, b));
  },
  setBucket(b){ this._bucket = Math.max(0, Math.min(this.tune('bars', 80) - 1, Math.floor(this.num(b, 0)))); return this._bucket; },
  curBucket(){ return typeof this._bucket === 'number' ? this._bucket : this.bucket(); },

  shockOf(day){
    const D = this.D(); if (!D) return null;
    const list = D.FX31_SHOCKS || [];
    if (!list.length) return null;
    const d = this.num(day, this.day());
    if (this.hash('shock:' + d + ':on') >= this.tune('shockChance', 0.34)) return null;
    const i = Math.min(list.length - 1, Math.floor(this.hash('shock:' + d + ':which') * list.length));
    const at = 8 + Math.floor(this.hash('shock:' + d + ':at') * 52);
    return Object.assign({}, list[i], { day:d, at:at });
  },
  shockHits(shock, sym){
    if (!shock) return false;
    const sc = shock.scope;
    return sc === 'ALL' || (Array.isArray(sc) && sc.indexOf(sym) >= 0);
  },

  prevClose(sym){
    const F = this.F(); if (!F) return 1;
    const f = F.ensure(); const st = F.stock(sym);
    const h = (f && f.history && f.history[sym]) || [];
    if (h.length > 1) return Math.max(1, this.num(h[h.length - 2], st ? st.base : 1));
    return Math.max(1, st ? this.num(st.base, 1) : 1);
  },
  intraday(sym, prev, target, bucket, shock){
    const F = this.F(), st = F ? F.stock(sym) : null;
    const vol = this.num(st && st.vol, 0.09), beta = this.num(st && st.beta, 1);
    const d = this.day(), bars = this.tune('bars', 80);
    const t = Math.max(0, Math.min(1, this.num(bucket, 0) / bars));
    /* 收盘路径：从昨收慢慢走到今日日线价 */
    let pct = (target - prev) / Math.max(1, prev) * t;
    /* 日内的波浪：低频起伏 + 每格微抖，越到收盘越收敛 */
    const wave = Math.sin(bucket / 7.5 + this.hash(sym + ':phase:' + d) * 6.283) * vol * 0.20 * (1 - t * 0.35);
    /* 平滑随机游走：六格一段、段间插值，分时线才不是一条直线也不是白噪声 */
    const seg = Math.floor(bucket / 6), fr = (bucket - seg * 6) / 6;
    const a1 = this.hash(sym + ':w:' + d + ':' + seg) * 2 - 1;
    const a2 = this.hash(sym + ':w:' + d + ':' + (seg + 1)) * 2 - 1;
    const walk = a1 * (1 - fr) + a2 * fr;
    const micro = walk * vol * this.tune('intradayNoise', 0.45) * 0.42;
    const mkt = (this.hash('mkt:' + d + ':' + Math.floor(bucket / 8)) * 2 - 1) * this.tune('marketWave', 0.010) * beta;
    pct += wave + micro + mkt;
    /* 突发：落地瞬间跳空，几格内继续发酵 */
    if (shock && bucket >= shock.at && this.shockHits(shock, sym)){
      const ease = Math.min(1, (bucket - shock.at + 1) / 5);
      pct += (shock.tone === 'good' ? 1 : -1) * this.num(shock.power, 0.1) * (0.55 + 0.45 * ease);
    }
    const lim = this.tune('liveLimit', 0.18);
    return Math.max(-lim, Math.min(lim, pct));
  },
  livePrice(sym, bucket){
    if (this._lock && this._lock[sym] !== undefined) return this._lock[sym];
    const F = this.F(); if (!F) return 1;
    const b = (bucket === undefined) ? this.curBucket() : Math.max(0, Math.floor(this.num(bucket, 0)));
    const target = this._origPrice ? this._origPrice(sym) : F.cfg('minPrice', 1);
    const prev = this.prevClose(sym);
    const shock = this.shockOf(this.day());
    const pct = this.intraday(sym, prev, target, b, shock);
    let p = Math.round(prev * (1 + pct) * 100) / 100;
    p = Math.max(F.cfg('minPrice', 1), p);
    if (this._lock) this._lock[sym] = p;
    return p;
  },
  priceAt(sym, bucket, shock){
    const F = this.F(); if (!F) return 1;
    const target = this._origPrice ? this._origPrice(sym) : F.cfg('minPrice', 1);
    const prev = this.prevClose(sym);
    const pct = this.intraday(sym, prev, target, bucket, shock === undefined ? this.shockOf(this.day()) : shock);
    return Math.max(F.cfg('minPrice', 1), Math.round(prev * (1 + pct) * 100) / 100);
  },
  quoteRow(sym, bucket){
    const F = this.F(), D = this.D(); if (!F || !D) return null;
    const st = F.stock(sym); if (!st) return null;
    const b = (bucket === undefined) ? this.curBucket() : Math.floor(this.num(bucket, 0));
    const shock = this.shockOf(this.day());
    const price = this.livePrice(sym, b), prev = this.prevClose(sym);
    const step = Math.max(1, Math.floor(b / 12)), pts = [];
    for (let k = 0; k <= b; k += step) pts.push(this.priceAt(sym, k, shock));
    if (pts[pts.length - 1] !== price) pts.push(price);
    const high = Math.max.apply(null, pts), low = Math.min.apply(null, pts);
    const open = pts[0] || prev;
    const pct = prev ? (price - prev) / prev : 0;
    const volBase = 600 + Math.floor(this.hash(sym + ':v:' + this.day() + ':' + Math.floor(b / 8)) * 2600);
    const vol = Math.round(volBase * (1 + Math.abs(pct) * 9));
    const amount = Math.round(price * vol);
    return { sym:sym, name:st.name, em:st.em, note:st.note || st.desc,
      price:price, prev:prev, open:open, high:high, low:low, pct:pct,
      chg:Math.round((price - prev) * 100) / 100,
      amp:prev ? (high - low) / prev : 0, vol:vol, amount:amount,
      shock:!!(shock && b >= shock.at && this.shockHits(shock, sym)),
      tone:(shock && b >= shock.at && this.shockHits(shock, sym)) ? shock.tone : '',
      limitUp:pct >= this.tune('liveLimit', 0.18) - 0.002,
      limitDown:pct <= -this.tune('liveLimit', 0.18) + 0.002,
      spark:pts.slice(-14), own:F.shares(sym) };
  },
  allRows(bucket){
    const F = this.F(); if (!F) return [];
    const b = (bucket === undefined) ? this.curBucket() : bucket;
    return F.stocks().map(s => this.quoteRow(s.sym, b)).filter(Boolean);
  },
  indexInfo(bucket){
    const rows = this.allRows(bucket);
    let sumW = 0, sumP = 0, adv = 0, dec = 0, flat = 0, amount = 0;
    rows.forEach(r => {
      const w = Math.max(1, r.prev);
      sumW += w; sumP += r.pct * w; amount += r.amount;
      if (r.pct > 0.001) adv++; else if (r.pct < -0.001) dec++; else flat++;
    });
    const pct = sumW ? sumP / sumW : 0;
    const sorted = rows.slice().sort((a, b) => b.pct - a.pct);
    const shock = this.shockOf(this.day());
    const b = (bucket === undefined) ? this.curBucket() : bucket;
    let state = 'flat';
    if (shock && b >= shock.at) state = 'shock';
    else if (pct > 0.055) state = 'surge';
    else if (pct < -0.055) state = 'plunge';
    else if (pct > 0.012) state = 'up';
    else if (pct < -0.012) state = 'down';
    return { pct:pct, index:Math.round(1000 * (1 + pct) * 100) / 100,
      chg:Math.round(1000 * pct * 100) / 100,
      adv:adv, dec:dec, flat:flat, amount:amount,
      lead:sorted[0] || null, lag:sorted[sorted.length - 1] || null,
      state:state, shock:(shock && b >= shock.at) ? shock : null };
  },
  boardRows(sym, bucket){
    const F = this.F(); if (!F) return { bids:[], asks:[] };
    const b = (bucket === undefined) ? this.curBucket() : bucket;
    const p = this.livePrice(sym, b);
    const bids = [], asks = [];
    for (let i = 1; i <= 5; i++){
      const seed = sym + ':b' + i + ':' + this.day() + ':' + Math.floor(b / 4);
      const n = 20 + Math.floor(this.hash(seed) * 900);
      bids.push({ n:i, price:Math.max(0.01, Math.round((p - i * 0.02) * 100) / 100), vol:n });
      const seed2 = sym + ':a' + i + ':' + this.day() + ':' + Math.floor(b / 4);
      const n2 = 20 + Math.floor(this.hash(seed2) * 900);
      asks.push({ n:i, price:Math.round((p + i * 0.02) * 100) / 100, vol:n2 });
    }
    return { bids:bids, asks:asks.slice().reverse() };
  },
  gossipState(bucket){ return this.indexInfo(bucket).state; },
  gossipTopics(bucket){
    const D = this.D(); if (!D) return null;
    const state = this.gossipState(bucket);
    const g = (D.FX31_GOSSIP || {})[state] || (D.FX31_GOSSIP || {}).flat;
    return Object.assign({}, g, { state:state, topics:(g.topics || []).slice() });
  },
  gossipAnswer(id){
    const D = this.D(); const all = D.FX31_GOSSIP || {};
    let found = null;
    Object.keys(all).forEach(k => {
      (all[k].topics || []).forEach(t => { if (t.id === String(id)) found = t; });
    });
    return found ? { ok:true, label:found.label, lines:(found.lines || []).slice(), answer:String(found.answer || '') }
                 : { ok:false, msg:'她把话岔开了' };
  },
  patchLivePrice(){
    const F = this.F(); if (!F || !F.price || F.price._fx31Wrapped) return false;
    const self = this;
    this._origPrice = F.price.bind(F);
    const wrappedPrice = function(sym){ return self.livePrice(sym, self.curBucket()); };
    wrappedPrice._fx31Wrapped = true;
    F.price = wrappedPrice;

    const origQ = F.allQuotes.bind(F);
    const wrappedQ = function(){
      const rows = origQ();
      const b = self.curBucket();
      return rows.map(r => {
        const q = self.quoteRow(r.sym, b);
        if (!q) return r;
        return Object.assign({}, r, { price:q.price, prev:q.prev, pct:q.pct,
          open:q.open, high:q.high, low:q.low, amp:q.amp, vol:q.vol, amount:q.amount,
          history:r.history.concat([q.price]) });
      });
    };
    wrappedQ._fx31Wrapped = true;
    F.allQuotes = wrappedQ;
    return true;
  },

  /* ---------------- 八、装配 ---------------- */
  init(){
    const r = { tune:false, bias:false, roll:false, guard:false, live:false, finish:false };
    try { this.ensure(); } catch(e){}
    try { r.tune = this.tuneMarket(); } catch(e){ console.error('[fx31 tune]', e); }
    try { r.bias = this.patchBias(); } catch(e){ console.error('[fx31 bias]', e); }
    try { r.roll = this.patchRollDay(); } catch(e){ console.error('[fx31 roll]', e); }
    try { r.guard = this.patchTradeGuard(); } catch(e){ console.error('[fx31 guard]', e); }
    try { r.live = this.patchLivePrice(); } catch(e){ console.error('[fx31 live]', e); }
    try { r.finish = this.patchFinishRun(); } catch(e){ console.error('[fx31 finish]', e); }
    try { this._bucket = this.bucket(); } catch(e){}
    try {
      const self = this;
      Hooks.on('newDay', () => {
        const f = self.ensure(); if (f) f.dayStartAt = Date.now();
        self._bucket = 0;
      });
    } catch(e){}
    return r;
  }
};

if (typeof globalThis !== 'undefined') globalThis.FX31 = FX31;
try { FX31.init(); } catch(e){ console.error('[FX31 init]', e); }
