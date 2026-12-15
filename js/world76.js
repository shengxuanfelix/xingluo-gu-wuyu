/* =========================================================
   world76.js —— FX7.6 伴侣切换修复（纯状态，零经济改动）
   FX7.4 预留了 w._fx74Pick，却没有任何写入点；FX7.3 的「换一位」
   仍走旧 presencePick，被 FX74.current() 遮住，点了不换人。
   本层只包装 FX73.canSwitch / switchMate，把选择写进 _fx74Pick。
   ========================================================= */
'use strict';

const FX76 = {
  diag: { switches:0, errors:0 },
  diagnostics(){ return Object.assign({}, this.diag); },
  W(){ try { return (typeof World !== 'undefined' && World && World.w) ? World.w() : null; } catch(e){ return null; } },
  inherit(dst, src){
    try { Object.keys(src).forEach(k => { if (k.indexOf('_fx') === 0) dst[k] = src[k]; }); } catch(e){}
    return dst;
  },
  sources(){
    try {
      if (typeof FX74 !== 'undefined' && FX74.sources) return FX74.sources() || [];
    } catch(e){ this.diag.errors++; }
    return [];
  },

  /* 两位及以上恋人才给切换按钮；彩蛋 + 山谷恋人也算 */
  canSwitch(){ return this.sources().length > 1; },

  /* 按重心顺序轮换；写入 FX7.4 已读未写的 _fx74Pick */
  switchMate(){
    try {
      const list = this.sources();
      if (list.length < 2) return null;
      const w = this.W(); if (!w) return null;
      const cur = (typeof FX74 !== 'undefined' && FX74.current) ? FX74.current() : null;
      const idx = cur ? list.findIndex(p => p.kind === cur.kind) : -1;
      const next = list[(idx + 1) % list.length];
      w._fx74Pick = next.kind;
      if (next.kind === 'npc' || next.kind === 'diva') w.presencePick = next.kind;
      try {
        if (typeof UI6 !== 'undefined' && UI6.updatePresence) UI6.updatePresence();
      } catch(e){}
      this.diag.switches++;
      return next;
    } catch(e){ this.diag.errors++; return null; }
  },

  patch73(){
    try {
      if (typeof FX73 === 'undefined') return;
      if (typeof FX73.canSwitch === 'function' && !FX73.canSwitch._fx76Wrapped){
        const prevCan = FX73.canSwitch;
        const can = function(){ return FX76.canSwitch(); };
        can._fx76Wrapped = true;
        can._fx76Prev = prevCan;
        this.inherit(can, prevCan);
        FX73.canSwitch = can;
      }
      if (typeof FX73.switchMate === 'function' && !FX73.switchMate._fx76Wrapped){
        const prevSwitch = FX73.switchMate;
        const sw = function(){ return FX76.switchMate(); };
        sw._fx76Wrapped = true;
        sw._fx76Prev = prevSwitch;
        this.inherit(sw, prevSwitch);
        FX73.switchMate = sw;
      }
    } catch(e){ this.diag.errors++; }
  },

  init(){
    if (this._init) return this._init;
    this._init = true;
    this.patch73();
    return this._init;
  }
};

if (typeof globalThis !== 'undefined') globalThis.FX76 = FX76;
try { FX76.init(); } catch(e){}
