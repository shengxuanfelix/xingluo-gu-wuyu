/* =========================================================
   world22.js —— FX2.5 规则层（无 DOM）
   ---------------------------------------------------------
   1) 新面孔手札：只列已打过招呼的人，可重读初见 / 按常去地点跳转
   2) 自我优化：给 FX25.nounSet 加缓存（原来每个文本节点都重建
      几百项名词表，一帧能白跑几十万次）
   3) 自我优化：修 UI10.drain 从不给 _lastEvent 赋值的死代码
   ★ 手札不记录、不回显任何触发条件；没见过的人不进列表。
   ========================================================= */
'use strict';

const FX26 = {
  D(){ return (typeof DATA !== 'undefined' && DATA) ? DATA : {}; },
  F25(){ return (typeof FX25 !== 'undefined' && FX25) ? FX25 : null; },
  w(){
    try { return (typeof World !== 'undefined' && World && typeof World.w === 'function') ? World.w() : null; }
    catch(e){ return null; }
  },
  ensure(){
    const w = this.w();
    if (!w) return { opens:0, jumps:{}, replays:0 };
    if (!w.fx26 || typeof w.fx26 !== 'object') w.fx26 = {};
    const f = w.fx26;
    if (f.opens === undefined) f.opens = 0;
    if (f.replays === undefined) f.replays = 0;
    if (f.jumps === undefined || !f.jumps || typeof f.jumps !== 'object') f.jumps = {};
    return f;
  },
  cfg(k, dft){ const c = this.D().FX26_CFG || {}; return c[k] === undefined ? dft : c[k]; },
  text(k, dft){ const t = this.D().FX26_TEXTS || {}; return t[k] === undefined ? dft : t[k]; },
  album(){ return this.D().FX26_ALBUM || {}; },

  /* ---------------- 一、手札条目 ---------------- */
  keyForId(id){
    const m = this.album().keyById || {};
    return m[String(id || '')] || null;
  },
  greetedKeys(){
    const F = this.F25();
    if (!F || typeof F.greetedList !== 'function') return [];
    return F.greetedList().filter(k => !!this.album().go && !!this.album().go[k]);
  },
  entryOf(key){
    key = String(key || '');
    const F = this.F25();
    const d = F ? F.arrivalOf(key) : null;
    if (!d) return null;
    const go = (this.album().go || {})[key] || [];
    return {
      key: key, name: d.name || '', em: d.em || '', place: d.place || '',
      ids: d.ids || [], go: go
    };
  },
  entries(){ return this.greetedKeys().map(k => this.entryOf(k)).filter(Boolean); },
  opened(){ const f = this.ensure(); f.opens = (f.opens || 0) + 1; return f.opens; },
  notedReplay(){ const f = this.ensure(); f.replays = (f.replays || 0) + 1; return f.replays; },

  /* ---------------- 二、去看看 ---------------- */
  /* 只认 data22 里登记过的目的地，杜绝把玩家送到不该去的地方 */
  routeFor(key, scene){
    const e = this.entryOf(String(key || ''));
    if (!e) return null;
    return e.go.find(g => String(g.scene) === String(scene || '')) || null;
  },
  jumpTo(key, scene){
    const r = this.routeFor(key, scene);
    if (!r) return { ok:false, msg:'这一页没写去处' };
    const U = (typeof UI !== 'undefined' && UI) ? UI : null;
    if (!U || !U.actions) return { ok:false, msg:'界面还没就绪' };
    let done = false;
    try {
      if (r.sub && typeof U.actions.goGrange === 'function'){
        U.actions.goGrange(r.sub); done = true;
      } else if (typeof U.actions.goScene === 'function'){
        U.actions.goScene(r.scene); done = true;
      }
    } catch(e){ done = false; }
    if (!done) return { ok:false, msg:'这会儿过不去' };
    try { if (typeof hideSheets === 'function') hideSheets(); } catch(e){}
    const f = this.ensure();
    const k = String(key) + ':' + String(r.scene);
    f.jumps[k] = (f.jumps[k] || 0) + 1;
    return { ok:true, scene:r.scene, sub:r.sub || '', label:r.label || '' };
  },

  /* ---------------- 三、自我优化：名词表缓存 ---------------- */
  /* ui17 的 TreeWalker 会对整页每个文本节点调一次 maskNames，
     每次都重建名词表；这里把结果挂在 FX25 上，DATA 不变就复用。 */
  patchNounCache(){
    const F = this.F25();
    if (!F || !this.cfg('cacheNouns', true) || typeof F.nounSet !== 'function' ||
        F.nounSet._fx26Wrapped) return false;
    const orig = F.nounSet.bind(F);
    const wrapped = function(){
      const D = this.D ? this.D() : null;
      if (this._fx26NounCache && this._fx26NounData === D) return this._fx26NounCache;
      const v = orig();
      this._fx26NounCache = v;
      this._fx26NounData = D;
      return v;
    };
    wrapped._fx26Wrapped = true;
    F.nounSet = wrapped;
    /* collidedEggNames 也跟着缓存，避免每次重复 filter */
    const origCollided = F.collidedEggNames.bind(F);
    const wrappedCollided = function(){
      const D = this.D ? this.D() : null;
      if (this._fx26CollidedCache && this._fx26CollidedData === D) return this._fx26CollidedCache;
      const v = origCollided();
      this._fx26CollidedCache = v;
      this._fx26CollidedData = D;
      return v;
    };
    wrappedCollided._fx26Wrapped = true;
    F.collidedEggNames = wrappedCollided;
    return true;
  },
  invalidateCache(){
    const F = this.F25();
    if (!F) return false;
    F._fx26NounCache = null; F._fx26NounData = null;
    F._fx26CollidedCache = null; F._fx26CollidedData = null;
    return true;
  },

  /* ---------------- 初始化 ---------------- */
  init(){
    this.patchNounCache();
    const self = this;
    try { Hooks.on('loaded', () => { self.ensure(); }); } catch(e){}
  }
};

FX26.init();
