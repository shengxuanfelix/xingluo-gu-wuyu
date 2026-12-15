/* =========================================================
   world58.js —— FX5.8 希望峰整理规则
   只读校园展示数据 + 一个筛选状态；不碰金币、好感主表、剧情账本。
   ========================================================= */
'use strict';

const FX58 = {
  D(){ return (typeof DATA !== 'undefined' && DATA) ? DATA : null; },
  W(){ try { return (typeof World !== 'undefined' && World && World.w) ? World.w() : null; } catch(e){ return null; } },
  num(v, d){ const n = Number(v); return isFinite(n) ? n : (d === undefined ? 0 : d); },
  day(){ try { return Math.max(1, Math.floor(this.num(state.day, 1))); } catch(e){ return 1; } },
  cfg(k, d){ const D = this.D(), c = (D && D.FX58_CFG) || {}; return c[k] === undefined ? d : c[k]; },
  txt(k, vars){
    const D = this.D(), t = (D && D.FX58_TEXTS) || {};
    let s = String(t[k] || '');
    if (vars) Object.keys(vars).forEach(v => { s = s.split('{' + v + '}').join(String(vars[v])); });
    return s;
  },
  keep(dst, src){
    if (!dst || !src) return dst;
    try { Object.keys(src).forEach(k => { if (k.indexOf('_fx') === 0) dst[k] = src[k]; }); } catch(e){}
    return dst;
  },

  roster(){
    const D = this.D();
    return (D && Array.isArray(D.FX56_ROSTER)) ? D.FX56_ROSTER : [];
  },
  places(){ const D = this.D(); return (D && Array.isArray(D.FX58_PLACES)) ? D.FX58_PLACES : []; },
  placeIds(){ return this.places().map(p => p.id); },
  placeOf(id){
    const D = this.D(), m = (D && D.FX58_PLACE_OF) || {};
    return m[id] || 'classroom';
  },
  placeName(id){
    const p = this.places().find(x => x.id === id);
    return p ? p.name : this.txt('allPlace');
  },
  placeIcon(id){
    const p = this.places().find(x => x.id === id);
    return p ? p.icon : '▦';
  },
  hint(id){
    const D = this.D(), m = (D && D.FX58_HINTS) || {};
    return String(m[id] || '今天没什么特别。');
  },

  ensure(){
    const w = this.W(); if (!w) return null;
    let f = w.fx58;
    if (!f || typeof f !== 'object' || Array.isArray(f)){ f = {}; w.fx58 = f; }
    if (f.filter !== 'all' && this.placeIds().indexOf(f.filter) < 0) f.filter = 'all';
    if (typeof f.boardDay !== 'number' || !isFinite(f.boardDay)) f.boardDay = 0;
    if (!Array.isArray(f.readBoard)) f.readBoard = [];
    f.readBoard = f.readBoard.filter(x => typeof x === 'number' && isFinite(x)).slice(-30);
    return f;
  },
  filter(){ const f = this.ensure(); return f ? f.filter : 'all'; },
  setFilter(id){
    const f = this.ensure(); if (!f) return false;
    const key = String(id == null ? '' : id).replace(/^f:/, '');
    if (key !== 'all' && this.placeIds().indexOf(key) < 0) return false;
    f.filter = key;
    return true;
  },
  people(place){
    const key = place || this.filter();
    if (!key || key === 'all') return this.roster();
    return this.roster().filter(r => this.placeOf(r.id) === key);
  },

  /* 当天告示按天取三条，固定公式，不读存档以外的随机数。 */
  board(day){
    const D = this.D(), list = (D && Array.isArray(D.FX58_BOARD)) ? D.FX58_BOARD : [];
    if (!list.length) return [];
    const d = Math.max(1, Math.floor(this.num(day, this.day())));
    const max = Math.min(this.num(this.cfg('boardMax', 3), 3), list.length);
    const out = [], used = {};
    for (let k = 0; out.length < max && k < list.length + 4; k++){
      const i = (d - 1 + k * 3) % list.length;
      if (used[i]) continue;
      used[i] = true;
      out.push(String(list[i]));
    }
    return out;
  },
  boardSeen(i){
    const f = this.ensure(); return !!f && f.readBoard.indexOf(this.day() * 10 + Number(i)) >= 0;
  },
  readBoard(i){
    const f = this.ensure(); if (!f) return false;
    const key = this.day() * 10 + Math.max(0, Math.floor(this.num(i, 0)));
    if (f.readBoard.indexOf(key) < 0) f.readBoard.push(key);
    if (f.readBoard.length > 30) f.readBoard.splice(0, f.readBoard.length - 30);
    return true;
  },

  /* 今日在附近的人：优先没走完、门槛已到、再根据天数错开。 */
  recommend(){
    const F56 = (typeof FX56 !== 'undefined') ? FX56 : null;
    const ledger = F56 && F56.ensure ? F56.ensure() : null;
    const max = Math.min(this.num(this.cfg('recommendMax', 2), 2), this.roster().length);
    const list = this.roster().map((r, i) => {
      const p = ledger && ledger.people ? ledger.people[r.id] : null;
      const seq = F56 && F56.story ? F56.story(r.id) : [];
      const seen = (p && Array.isArray(p.seen)) ? p.seen.length : 0;
      const next = seq.find(s => !(p && Array.isArray(p.seen) && p.seen.indexOf(String(s.id)) >= 0));
      const afford = p ? this.num(p.afford, 0) : 0;
      const ready = !!next && afford >= this.num(next.need, 0);
      return { r:r, i:i, seen:seen, done:seen >= seq.length, ready:ready };
    });
    list.sort((a, b) => {
      if (a.done !== b.done) return a.done ? 1 : -1;
      if (a.ready !== b.ready) return a.ready ? -1 : 1;
      const ka = (this.day() + a.i * 5) % 17;
      const kb = (this.day() + b.i * 5) % 17;
      return ka - kb;
    });
    return list.slice(0, max).map(x => x.r);
  },

  init(){
    if (this._init) return this._init;
    const r = {};
    try { this.ensure(); r.ledger = true; } catch(e){ r.ledger = false; }
    try {
      if (typeof Hooks !== 'undefined' && Hooks && typeof Hooks.on === 'function'){
        const self = this;
        Hooks.on('loaded', () => { try { self.ensure(); } catch(e){} });
        Hooks.on('newDay', () => { try { const f = self.ensure(); if (f) f.boardDay = self.day(); } catch(e){} });
        r.hooks = true;
      } else r.hooks = false;
    } catch(e){ r.hooks = false; }
    this._init = r;
    return r;
  }
};

if (typeof globalThis !== 'undefined') globalThis.FX58 = FX58;
try { FX58.init(); } catch(e){}
