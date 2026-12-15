/* =========================================================
   world23.js —— FX2.6「第二天，人来敲门」· 规则层（无 DOM）
   ---------------------------------------------------------
   问题：FX2.2 的日切 rollDoors() 会在约定过夜时直接记一次爽约
   并清空 promise，而入口只是家园场景顶部一张卡。玩家第二天
   没去家园 / 没注意到那张卡，就被判「没去」。

   这层做三件事，全部用包装，不改任何旧文件：
     1) 包装 FX23.dayGate()（游戏实际走的入口），把过夜的约定
        保护下来：调用原 rollDoors 之前先把 promise / note 挪开，
        调完再放回去，并把 day 刷成今天 —— 约定不会消失，
        也永远不会被自动结算成爽约。
        ★ 不包装 FX23.rollDoors()：老回归直接测它，必须保持原语义。
     2) 把当前约定登记成「上门邀请」w.fx27，供界面主动弹给人看。
     3) defer() 只收起浮层，不动 promise、不动数值、不记爽约。

   唯一记爽约的路径仍是 FX23.decline()（玩家明确点「今天不去了」）。
   ========================================================= */
'use strict';

const FX27 = {
  /* ---------------- 基础 ---------------- */
  D(){ return (typeof DATA !== 'undefined' && DATA) ? DATA : {}; },
  w(){
    try { return (typeof World !== 'undefined' && World && typeof World.w === 'function') ? World.w() : null; }
    catch(e){ return null; }
  },
  day(){
    try { return (typeof state !== 'undefined' && state) ? (Number(state.day) || 1) : 1; }
    catch(e){ return 1; }
  },
  F23(){ return (typeof FX23 !== 'undefined' && FX23) ? FX23 : null; },

  ensure(){
    const w = this.w();
    if (!w) return { visits:{}, active:null, deferred:false, deferredDay:0, stats:{} };
    if (!w.fx27 || typeof w.fx27 !== 'object') w.fx27 = {};
    const g = w.fx27;
    if (g.visits === undefined || !g.visits || typeof g.visits !== 'object' || Array.isArray(g.visits)) g.visits = {};
    if (g.active === undefined || (g.active !== null && typeof g.active !== 'string')) g.active = null;
    if (g.deferred === undefined || typeof g.deferred !== 'boolean') g.deferred = false;
    if (g.deferredDay === undefined || typeof g.deferredDay !== 'number' || !isFinite(g.deferredDay)) g.deferredDay = 0;
    if (g.stats === undefined || !g.stats || typeof g.stats !== 'object' || Array.isArray(g.stats)) g.stats = {};
    ['arrivals','defers','reopens'].forEach(k => { if (g.stats[k] === undefined) g.stats[k] = 0; });
    return g;
  },
  cfg(k, dft){ const c = this.D().FX27_CFG || {}; return c[k] === undefined ? dft : c[k]; },
  text(k, dft){ const t = this.D().FX27_TEXTS || {}; return t[k] === undefined ? dft : t[k]; },
  fmt(k, vars, dft){
    let s = String(this.text(k, dft) || '');
    const v = vars || {};
    Object.keys(v).forEach(key => {
      s = s.split('{' + key + '}').join(String(v[key] == null ? '' : v[key]));
    });
    return s;
  },
  nameOf(id){
    const F = this.F23();
    try { if (F && typeof F.nameOf === 'function') return F.nameOf(String(id || '')); } catch(e){}
    return String(id || '');
  },
  emojiOf(id, kind){
    const F = this.F23();
    try { if (F && typeof F.emojiOf === 'function') return F.emojiOf(String(id || ''), kind); } catch(e){}
    return '🚪';
  },
  kindOf(id){
    const F = this.F23();
    try { if (F && typeof F.kindOf === 'function') return F.kindOf(String(id || '')); } catch(e){}
    return 'npc';
  },
  linesOf(id, name){
    const map = this.D().FX27_VISITS || {};
    let raw = map[String(id || '')] || map.default || null;
    if (!Array.isArray(raw) || !raw.length) raw = [this.text('door_hint', '不用特意去找，人会自己上门。')];
    return raw.map(s => String(s).split('{name}').join(name));
  },

  /* ---------------- 一、保护约定，不让日切自动爽约 ---------------- */
  patchDayGate(){
    const F23 = this.F23();
    if (!F23 || typeof F23.dayGate !== 'function' || F23.dayGate._fx27Wrapped) return false;
    const self = this;
    const orig = F23.dayGate.bind(F23);
    const wrapped = function(){
      const F = self.F23();
      const f = F ? F.ensure() : null;
      const today = self.day();
      let carried = null, carriedNote = null;
      /* 只有「过夜」的约定才需要保护：当天的原逻辑照跑，
         免得把当天刚写的纸条一起挡在门外。 */
      const stale = !!(f && f.promise && f.promise.id &&
                       Number(f.promise.day || 0) < today);
      if (stale){
        carried = f.promise;
        carriedNote = f.note || null;
        f.promise = null;
        f.note = null;
      }
      let r;
      try { r = orig(); }
      finally {
        if (carried && f){
          /* 原 rollDoors 看不到 promise / note，5.1 与 5.2 都不会动；
             把人放回门口，day 刷成今天，明天仍会再保护一次。 */
          f.promise = carried;
          f.promise.day = today;
          if (carriedNote && !f.note) f.note = carriedNote;
        }
      }
      try { self.afterGate(); } catch(e){}
      return r;
    };
    wrapped._fx27Wrapped = true;
    F23.dayGate = wrapped;
    return true;
  },

  /* ---------------- 二、上门邀请登记 ---------------- */
  afterGate(){
    const F23 = this.F23();
    const f = F23 ? F23.ensure() : null;
    const g = this.ensure();
    if (!f) return null;
    const p = (f.promise && f.promise.id) ? f.promise : null;
    const today = this.day();
    /* 「待会儿」只压当天，隔天重新提醒一次 */
    if (g.deferredDay !== today){
      g.deferred = false;
      g.deferredDay = today;
    }
    if (!p){
      g.active = null;
      g.visits = {};
      return null;
    }
    const id = String(p.id);
    g.active = id;
    if (!g.visits[id] || g.visits[id].day !== today){
      g.visits[id] = { id:id, kind:String(p.kind || this.kindOf(id)),
                       day:today, tplId:String(p.tplId || '') };
      g.stats.arrivals = (g.stats.arrivals || 0) + 1;
    }
    return this.nextVisit();
  },

  nextVisit(){
    const F23 = this.F23();
    const f = F23 ? F23.ensure() : null;
    if (!f || !f.promise || !f.promise.id) return null;
    const g = this.ensure();
    const id = String(f.promise.id);
    const kind = String(f.promise.kind || this.kindOf(id));
    const name = this.nameOf(id);
    if (g.deferredDay !== this.day()){ g.deferred = false; g.deferredDay = this.day(); }
    return {
      id: id,
      kind: kind,
      name: name,
      em: this.emojiOf(id, kind),
      day: this.day(),
      lines: this.linesOf(id, name),
      auto: !g.deferred && !!this.cfg('autoPopup', true),
      bar: !!this.cfg('bar', true)
    };
  },

  /* 收起浮层：只记一次「待会儿」，约定与数值原样不动 */
  defer(){
    const g = this.ensure();
    g.deferred = true;
    g.deferredDay = this.day();
    g.stats.defers = (g.stats.defers || 0) + 1;
    return { ok:true, day:g.deferredDay };
  },
  /* 点常驻条重新打开：解除当天的压弹标记 */
  reopen(){
    const g = this.ensure();
    g.deferred = false;
    g.deferredDay = this.day();
    g.stats.reopens = (g.stats.reopens || 0) + 1;
    return this.nextVisit();
  },

  init(){
    try { this.patchDayGate(); } catch(e){ console.error('[fx27 dayGate]', e); }
    const self = this;
    try { Hooks.on('loaded', () => setTimeout(() => { try { self.afterGate(); } catch(e){} }, 220)); } catch(e){}
    try { Hooks.on('newDay', () => setTimeout(() => { try { self.afterGate(); } catch(e){} }, 80)); } catch(e){}
    try { Hooks.on('dayStart', () => setTimeout(() => { try { self.afterGate(); } catch(e){} }, 80)); } catch(e){}
  }
};

FX27.init();
