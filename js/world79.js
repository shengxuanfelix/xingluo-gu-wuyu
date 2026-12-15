/* =========================================================
   world79.js —— 本地内容层：七海剧情结算与双伴侣状态修复
   不改版本号、不发货币、不动硬断言表，只包装两处冷路径。
   1) 普通故事/约会播完误调 eggFinish，跳过第一次彩蛋并提前发信物
   2) Wedding.ensure / migrateWorld 忽略 _fx14Patched，抹掉歌姬伴侣
   ========================================================= */
'use strict';

const FX79 = {
  diag: { eggSceneGuards:0, doubleKeeps:0, conflictSkips:0, wraps:0, errors:0 },
  diagnostics(){ return Object.assign({}, this.diag); },
  /* 供静态门禁与运行时体检读取的不变量清单 */
  contract(){
    return { layer:'fx79', versionless:true, wrappers:4,
      keepEggOnScene:true, keepDivaOnDual:true, exactConfessed:true, conflictSafe:true };
  },
  _sceneCine: false,
  W(){ try { return (typeof World !== 'undefined' && World && World.w) ? World.w() : null; } catch(e){ return null; } },
  inherit(dst, src){
    try { Object.keys(src).forEach(k => { if (k.indexOf('_fx') === 0) dst[k] = src[k]; }); } catch(e){}
    return dst;
  },
  install(dst, name, wrapped, marker){
    wrapped[marker] = true;
    wrapped._fx79Prev = dst[name];
    this.inherit(wrapped, dst[name]);
    dst[name] = wrapped;
    this.diag.wraps++;
  },

  /* 1) 只有彩蛋正片/婚礼才结算彩蛋计数与信物 */
  patchEgg(){
    try {
      if (typeof FX38 === 'undefined' || typeof FX38.eggFinish !== 'function' || FX38.eggFinish._fx79Wrapped) return;
      const prevFinish = FX38.eggFinish;
      const finish = function(){
        if (FX79._sceneCine){
          FX79.diag.eggSceneGuards++;
          return { ok:false, got:[], all:false };
        }
        return prevFinish.apply(this, arguments);
      };
      this.install(FX38, 'eggFinish', finish, '_fx79Wrapped');

      if (typeof UI38 === 'undefined' || typeof UI38.closeEgg !== 'function' || UI38.closeEgg._fx79Wrapped) return;
      const prevClose = UI38.closeEgg;
      const close = function(){
        const kind = this && this._kind;
        const finished = arguments[0] === true;
        if (kind !== 'scene' || !finished) return prevClose.apply(this, arguments);
        const prevFlag = FX79._sceneCine;
        FX79._sceneCine = true;
        try { return prevClose.apply(this, arguments); }
        finally { FX79._sceneCine = prevFlag; }
      };
      this.install(UI38, 'closeEgg', close, '_fx79Wrapped');
    } catch(e){ this.diag.errors++; }
  },

  /* 2) 双伴侣：把 world10 的开关真正接到 ensure / migrate 上 */
  /* 只认真实存在的歌姬 id，避免脏档里的任意字符串被恢复成伴侣 */
  validDiva(id){
    if (typeof id !== 'string' || !id) return false;
    if (typeof DATA === 'undefined' || !Array.isArray(DATA.DIVAS)) return true;
    return DATA.DIVAS.some(d => d && d.id === id);
  },
  snapshot(w){
    if (!w || typeof w !== 'object') return null;
    const id = w.divaPartner;
    if (!this.validDiva(id)) return null;
    return { id:id, confessed:!!(w.divas && w.divas[id] && w.divas[id].confessed),
      lover:(typeof w.divaLover === 'string' ? w.divaLover : '') };
  },
  applyConfessed(w, snap){
    if (!w.divas || typeof w.divas !== 'object' || Array.isArray(w.divas)) w.divas = {};
    if (w.divas[snap.id] && typeof w.divas[snap.id] === 'object'){
      /* 原值是什么就恢复什么，不把「未告白」误写成「已告白」 */
      w.divas[snap.id].confessed = snap.confessed;
    } else if (snap.confessed){
      w.divas = w.divas || {};
      w.divas[snap.id] = { confessed:true };
    }
    if (snap.lover) w.divaLover = snap.lover;
  },
  restore(w, snap){
    if (!w || typeof w !== 'object' || !snap || !this.validDiva(snap.id)) return false;
    if (!(typeof Wedding !== 'undefined' && Wedding._fx14Patched)) return false;
    /* 若旧逻辑之外有人主动换成了另一位合法歌姬，尊重新选择，不回写旧 id */
    const cur = w.divaPartner;
    if (cur && cur !== snap.id && this.validDiva(cur)){
      FX79.diag.conflictSkips++;
      return false;
    }
    if (cur === snap.id){
      /* 已被上一层恢复过：只校正告白态，不再计一次恢复 */
      this.applyConfessed(w, snap);
      return false;
    }
    w.divaPartner = snap.id;
    this.applyConfessed(w, snap);
    return true;
  },

  patchWedding(){
    try {
      if (typeof Wedding === 'undefined' || typeof Wedding.ensure !== 'function' || Wedding.ensure._fx79Wrapped) return;
      const prev = Wedding.ensure;
      const wrapped = function(){
        const snap = FX79.snapshot(FX79.W());
        const r = prev.apply(this, arguments);
        if (FX79.restore(FX79.W(), snap)) FX79.diag.doubleKeeps++;
        return r;
      };
      this.install(Wedding, 'ensure', wrapped, '_fx79Wrapped');
    } catch(e){ this.diag.errors++; }
  },

  patchMigrate(){
    try {
      if (typeof World === 'undefined' || typeof World.migrateWorld !== 'function' || World.migrateWorld._fx79Wrapped) return;
      const prev = World.migrateWorld;
      const wrapped = function(w, old){
        const snap = FX79.snapshot(w);
        const out = prev.apply(this, arguments);
        if (!out || typeof out !== 'object') return out;
        if (FX79.restore(out, snap)) FX79.diag.doubleKeeps++;
        return out;
      };
      this.install(World, 'migrateWorld', wrapped, '_fx79Wrapped');
    } catch(e){ this.diag.errors++; }
  },

  init(){
    if (this._init) return this._init;
    this._init = true;
    this.patchEgg();
    this.patchWedding();
    this.patchMigrate();
    return this._init;
  }
};

if (typeof globalThis !== 'undefined') globalThis.FX79 = FX79;
try { FX79.init(); } catch(e){}
