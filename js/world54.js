/* =========================================================
   world54.js —— FX5.4 规则层
   读档加固（chickens / order 两个崩溃点）+ 回响手账长线载体。
   只包冷路径：sanitizeLoadedState 在 load/import 时调用，非热路径。
   不改 core.js 旧层，金币产出恒 0，不碰硬断言表。
   ========================================================= */
'use strict';

const FX54 = {
  D(){ return (typeof DATA !== 'undefined' && DATA) ? DATA : null; },
  W(){ try { return (typeof World !== 'undefined' && World && World.w) ? World.w() : null; } catch(e){ return null; } },
  num(v, d){ const n = Number(v); return isFinite(n) ? n : (d === undefined ? 0 : d); },
  day(){ try { return Math.max(1, Math.floor(this.num(state.day, 1))); } catch(e){ return 1; } },
  cfg(k, d){ const D = this.D(), c = (D && D.FX54_CFG) || {}; return c[k] === undefined ? d : c[k]; },
  txt(k, vars){
    const D = this.D(), t = (D && D.FX54_TEXTS) || {};
    let s = String(t[k] || '');
    if (vars) Object.keys(vars).forEach(v => { s = s.split('{' + v + '}').join(String(vars[v])); });
    return s;
  },
  keep(dst, src){
    if (!dst || !src) return dst;
    try { Object.keys(src).forEach(k => { if (k.indexOf('_fx') === 0) dst[k] = src[k]; }); } catch(e){}
    return dst;
  },

  ensure(){
    const w = this.W(); if (!w) return null;
    let f = w.fx54;
    if (!f || typeof f !== 'object' || Array.isArray(f)){ f = {}; w.fx54 = f; }
    if (!Array.isArray(f.lines)) f.lines = [];
    if (typeof f.noteDay !== 'number' || !isFinite(f.noteDay)) f.noteDay = 0;
    if (typeof f.notice !== 'string') f.notice = '';
    return f;
  },

  /* ---------- 读档加固：清洗两个已证红的崩溃点 ---------- */

  /* chickens 元素必须是对象，x/y 需有限数夹到 [0,100]，cd 需数字。
     正常档的 3 只鸡形状不变；只修坏元素，不无故增删。 */
  cleanChickens(){
    if (typeof state === 'undefined' || !state) return 0;
    if (!Array.isArray(state.chickens)) state.chickens = [];
    let fixed = 0;
    state.chickens = state.chickens.map(ch => {
      if (!ch || typeof ch !== 'object' || Array.isArray(ch)){ fixed++; return { x:18, y:60, cd:0 }; }
      const x = this.num(ch.x, 18), y = this.num(ch.y, 60), cd = this.num(ch.cd, 0);
      if (!isFinite(ch.x) || !isFinite(ch.y) || !isFinite(ch.cd)) fixed++;
      return { x:Math.max(0, Math.min(100, x)), y:Math.max(0, Math.min(100, y)), cd:Math.max(0, cd) };
    });
    return fixed;
  },

  /* order.crop 必须是能在 CROP_MAP 里查到的作物，否则 renderOrder 对 undefined.name 抛错。
     认不出就重出一张单（走 makeOrder 生产函数），不保留坏 id。 */
  cleanOrder(){
    if (typeof state === 'undefined' || !state) return 0;
    const o = state.order;
    const D = (typeof CROP_MAP !== 'undefined') ? CROP_MAP : null;
    const okCrop = o && typeof o === 'object' && D && D[o.crop];
    if (okCrop) return 0;
    try {
      if (typeof makeOrder === 'function') makeOrder();
      else state.order = null;
    } catch(e){ state.order = null; }
    return 1;
  },

  /* 包在 sanitizeLoadedState 返回后：两条读档通道共用这一处 */
  patchSanitize(){
    const ok = (typeof sanitizeLoadedState === 'function');
    if (!ok || sanitizeLoadedState._fx54Wrapped) return false;
    const self = this, prev = sanitizeLoadedState;
    const wrapped = function(s){
      const out = prev.call(this, s);
      try { self.cleanChickens(); } catch(e){}
      try { self.cleanOrder(); } catch(e){}
      return out;
    };
    this.keep(wrapped, prev);
    wrapped._fx54Wrapped = true;
    if (typeof window !== 'undefined') window.sanitizeLoadedState = wrapped;
    sanitizeLoadedState = wrapped;
    return true;
  },

  /* ---------- 回响手账：满环后的长线只读载体，金币 0 ---------- */

  /* 每通一环由 FX53.settle 成功时记一笔（由 ui54/finishHook 侧调用）。
     最多 5 页 × 12 笔，满后仍写入但翻页只给批注，不发资源。 */
  recordLine(ring, crystal){
    const f = this.ensure(); if (!f) return false;
    const d = this.day();
    if (f.noteDay === d) return false;
    f.noteDay = d;
    const notes = (this.D() && this.D().FX54_NOTES) || [];
    const txt = notes[Math.floor(this.hash('fx54' + ring + d) * notes.length) % Math.max(1, notes.length)] || '';
    f.lines.push({ day:d, ring:Math.floor(this.num(ring, 0)), c:Math.floor(this.num(crystal, 0)), note:String(txt) });
    if (f.lines.length > this.cfg('journalPerPage', 12) * this.cfg('journalPages', 5))
      f.lines.shift();
    return true;
  },
  hash(s){
    let h = 2166136261 >>> 0;
    const str = String(s == null ? '' : s);
    for (let i = 0; i < str.length; i++){ h ^= str.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
    h ^= h >>> 16; h = Math.imul(h, 2246822507) >>> 0;
    h ^= h >>> 13; h = Math.imul(h, 3266489909) >>> 0;
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  },
  pages(){ const f = this.ensure(); return f ? Math.ceil(f.lines.length / this.cfg('journalPerPage', 12)) : 0; },

  init(){
    const r = {};
    try { r.sanitize = !!this.patchSanitize(); } catch(e){ r.sanitize = false; }
    try { this.ensure(); } catch(e){}
    this._init = r;
    return r;
  }
};

if (typeof globalThis !== 'undefined') globalThis.FX54 = FX54;
try { FX54.init(); } catch(e){}
