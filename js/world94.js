/* =========================================================
   world94.js —— FX9.4 初见回顾（记录层，零经济改动）
   不碰 world83 的 _fx83Foot（首次数据），另存 w._fx94Visits[id]={n,last}。
   包装 FX83.record：首次照旧走 prev，重访时记次数与最近到访日。
   timeline() 按首次到访 at 升序排列，detail() 返回初见日/现实日期/回访数。
   只展示玩家去过的地方，不列未登场者、不剧透。
   ========================================================= */
'use strict';

const FX94 = {
  diag: { wraps:0, records:0, revisits:0, cleaned:0, errors:0 },
  diagnostics(){ return Object.assign({}, this.diag); },
  contract(){
    return { layer:'fx94', versionless:true, wrappers:2, noEconomy:true, noSpoiler:true };
  },
  inherit(dst, src){
    try { Object.keys(src).forEach(k => { if (k.indexOf('_fx') === 0) dst[k] = src[k]; }); } catch(e){}
    return dst;
  },
  install(dst, name, wrapped, marker){
    wrapped[marker] = true;
    wrapped['_fx94Prev'] = dst[name];
    this.inherit(wrapped, dst[name]);
    dst[name] = wrapped;
    this.diag.wraps++;
  },
  W(){ try { return (typeof World !== 'undefined' && World.w) ? World.w() : null; } catch(e){ return null; } },
  visits(){
    const w = this.W(); if (!w) return {};
    if (!w._fx94Visits || typeof w._fx94Visits !== 'object' || Array.isArray(w._fx94Visits)){
      w._fx94Visits = {};
    }
    return w._fx94Visits;
  },
  /* 清洗脏档：只保留合法场景 id + 正整数 n + 正整数 last */
  clean(w){
    try {
      if (!w || typeof w !== 'object') return;
      const v = w._fx94Visits;
      if (v === undefined) return;
      if (!v || typeof v !== 'object' || Array.isArray(v)){ w._fx94Visits = {}; this.diag.cleaned++; return; }
      Object.keys(v).forEach(k => {
        const o = v[k];
        const validScene = (typeof FX83 !== 'undefined' && FX83.isScene) ? FX83.isScene(k) : false;
        if (!validScene || !o || typeof o !== 'object' || Array.isArray(o) ||
            !isFinite(Number(o.n)) || Number(o.n) < 1 || Math.floor(Number(o.n)) !== Number(o.n) ||
            !isFinite(Number(o.last)) || Number(o.last) < 1){
          delete v[k]; this.diag.cleaned++;
        }
      });
    } catch(e){ this.diag.errors++; }
  },
  /* 时间轴：所有 _fx83Foot 里的场景，按首次 at 升序；只含合法场景 */
  timeline(){
    try {
      if (typeof FX83 === 'undefined' || !FX83.foot) return [];
      const f = FX83.foot();
      const curDay = (typeof state !== 'undefined' && state) ? Number(state.day) : 1;
      const v = this.visits();
      const out = [];
      Object.keys(f).forEach(id => {
        if (typeof FX83.isScene !== 'function' || !FX83.isScene(id)) return;
        const rec = f[id];
        if (!rec || typeof rec !== 'object' || Array.isArray(rec)) return;
        const day = Number(rec.day), at = Number(rec.at);
        if (!isFinite(day) || day < 1 || !isFinite(at) || at <= 0) return;
        const vv = v[id];
        const n = (vv && isFinite(Number(vv.n)) && Number(vv.n) >= 1) ? Math.floor(Number(vv.n)) : 1;
        const last = (vv && isFinite(Number(vv.last)) && Number(vv.last) >= 1) ? Math.floor(Number(vv.last)) : day;
        const s = (typeof DATA !== 'undefined' && DATA.SCENES) ?
          (DATA.SCENES.find(x => x && x.id === id) || {}) : {};
        out.push({ id:id, name:s.name || id, emoji:s.emoji || '·', day:day, at:at, n:n, last:last, curDay:curDay });
      });
      out.sort((a, b) => a.at - b.at || a.day - b.day);
      const max = (typeof DATA !== 'undefined' && DATA.FX94 && DATA.FX94.maxList) || 25;
      return out.slice(0, max);
    } catch(e){ this.diag.errors++; return []; }
  },
  /* 单个地点的初见回顾；只返回已去过的地方 */
  detail(id){
    const row = this.timeline().find(x => x.id === id);
    if (!row) return null;
    try {
      const date = new Date(row.at);
      /* 早于 2000 年的时间戳是脏值（手改档/坏档），不显示，避免 1970 年 */
      row.date = (isNaN(date.getTime()) || date.getFullYear() < 2000) ? '' :
        date.getFullYear() + '-' + String(date.getMonth() + 1).padStart(2,'0') + '-' + String(date.getDate()).padStart(2,'0');
    } catch(e){ row.date = ''; }
    return row;
  },
  patchRecord(){
    try {
      if (typeof FX83 === 'undefined' || typeof FX83.record !== 'function' || FX83.record._fx94Wrapped) return;
      const prev = FX83.record;
      const wrapped = function(id){
        const before = FX94.visits();
        const existed = (typeof FX83.foot === 'function' && FX83.foot()[id]) ? true : false;
        const out = prev.apply(this, arguments);
        FX94.diag.records++;
        if (existed && FX94.W){
          /* 重访：只记次数与最近到访日，不覆盖 _fx83Foot 的首次数据 */
          const curDay = (typeof state !== 'undefined' && state) ? Number(state.day) : 1;
          const o = before[id] || { n:1, last:curDay };
          o.n = (isFinite(Number(o.n)) && Number(o.n) >= 1) ? Math.floor(Number(o.n)) + 1 : 2;
          o.last = (isFinite(curDay) && curDay >= 1) ? Math.floor(curDay) : 1;
          before[id] = o;
          FX94.diag.revisits++;
        }
        return out;
      };
      this.install(FX83, 'record', wrapped, '_fx94Wrapped');
    } catch(e){ this.diag.errors++; }
  },
  patchMigrate(){
    try {
      if (typeof World === 'undefined' || typeof World.migrateWorld !== 'function' || World.migrateWorld._fx94Wrapped) return;
      const prev = World.migrateWorld;
      const wrapped = function(){
        const out = prev.apply(this, arguments);
        if (out && typeof out === 'object') FX94.clean(out);
        return out;
      };
      this.install(World, 'migrateWorld', wrapped, '_fx94Wrapped');
    } catch(e){ this.diag.errors++; }
  },
  init(){
    if (this._init) return this._init;
    this._init = true;
    this.patchMigrate();
    this.patchRecord();
    return this._init;
  }
};

if (typeof globalThis !== 'undefined') globalThis.FX94 = FX94;
try { FX94.init(); } catch(e){}
