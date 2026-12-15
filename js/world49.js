/* =========================================================
   world49.js —— FX4.9「夜谈与后台」规则层
   只管章节解锁、一天一段、选择与回声，不碰任何数值与解锁。
   不包 rollDay / addHearts / renderWorld 这类热路径。
   加载顺序：world48.js 之后、ui49.js 之前、boot.js 之前。
   ========================================================= */
'use strict';

const FX49 = {
  D(){ return (typeof DATA !== 'undefined' && DATA) ? DATA : null; },
  W(){ try { return (typeof World !== 'undefined' && World && World.w) ? World.w() : null; } catch(e){ return null; } },
  S(){ try { return (typeof state !== 'undefined' && state) ? state : null; } catch(e){ return null; } },
  num(v, d){ const n = Number(v); return isFinite(n) ? n : (d === undefined ? 0 : d); },
  day(){ const s = this.S(); return s ? this.num(s.day, 0) : 0; },
  txt(k, d){ const D = this.D(), t = (D && D.FX49_TEXTS) || {}; return t[k] === undefined ? (d || '') : t[k]; },
  F38(){ return (typeof globalThis !== 'undefined' && globalThis.FX38) ? globalThis.FX38 :
                 (typeof FX38 !== 'undefined' ? FX38 : null); },
  Diva(){ return (typeof Diva !== 'undefined' && Diva) ? Diva :
                  ((typeof globalThis !== 'undefined' && globalThis.Diva) ? globalThis.Diva : null); },
  keep(dst, src){
    if (!dst || !src) return dst;
    try {
      Object.keys(src).forEach(k => { if (k.indexOf('_fx') === 0) dst[k] = src[k]; });
    } catch(e){}
    return dst;
  },

  /* 旧档没有 fx49，访问时懒建；结构脏了就地补齐，不动别的字段 */
  ensure(){
    const w = this.W(); if (!w) return null;
    let f = w.fx49;
    if (!f || typeof f !== 'object' || Array.isArray(f)){ f = {}; w.fx49 = f; }
    if (!f.seen || typeof f.seen !== 'object' || Array.isArray(f.seen)) f.seen = {};
    if (!f.marks || typeof f.marks !== 'object' || Array.isArray(f.marks)) f.marks = {};
    if (!f.echo || typeof f.echo !== 'object' || Array.isArray(f.echo)) f.echo = {};
    if (!f.day || typeof f.day !== 'object' || Array.isArray(f.day)) f.day = {};
    if (!f.order || typeof f.order !== 'object' || Array.isArray(f.order)) f.order = {};
    const D = this.D();
    const chains = D && D.FX49_CHAPTERS ? Object.keys(D.FX49_CHAPTERS) : ['nanami','tianyi','theatre'];
    chains.forEach(c => { if (!Array.isArray(f.order[c])) f.order[c] = []; });
    return f;
  },

  chapters(chain){
    const D = this.D();
    const all = (D && D.FX49_CHAPTERS) || {};
    return Array.isArray(all[chain]) ? all[chain] : [];
  },
  chainOf(id){
    const D = this.D();
    const all = (D && D.FX49_CHAPTERS) || {};
    const k = Object.keys(all).filter(c => (all[c] || []).some(x => String(x.id) === String(id)))[0];
    return k || '';
  },
  byId(id){
    const D = this.D();
    const all = (D && D.FX49_CHAPTERS) || {};
    let hit = null;
    Object.keys(all).forEach(c => {
      (all[c] || []).forEach(x => { if (String(x.id) === String(id)) hit = x; });
    });
    return hit;
  },
  /* 三条链各自读自己的进度，不新造门槛 */
  progress(chain){
    try {
      if (chain === 'nanami'){
        const F = this.F38(); return F && typeof F.aff === 'function' ? this.num(F.aff(), 0) : 0;
      }
      if (chain === 'tianyi'){
        const V = this.Diva(); return V && typeof V.hearts === 'function' ? this.num(V.hearts('tianyi'), 0) : 0;
      }
      if (chain === 'theatre'){
        const V = this.Diva(); return V && typeof V.unlockedCount === 'function' ? this.num(V.unlockedCount(), 0) : 1;
      }
    } catch(e){}
    return 0;
  },
  seen(id){ const f = this.ensure(); return !!(f && f.seen[String(id)] === 1); },
  readList(chain){
    const f = this.ensure(); if (!f) return [];
    const arr = Array.isArray(f.order[chain]) ? f.order[chain] : [];
    const list = this.chapters(chain);
    return arr.map(id => list.filter(x => String(x.id) === String(id))[0])
              .filter(Boolean).map(x => ({ id:x.id, title:x.title }));
  },
  /* 下一段永远是当前链里第一段没读过的 */
  next(chain){
    const list = this.chapters(chain);
    for (let i = 0; i < list.length; i++){
      if (!this.seen(list[i].id)) return list[i];
    }
    return null;
  },
  reachable(c){
    if (!c) return false;
    return this.progress(this.chainOf(c.id)) >= this.num(c.need, 0);
  },
  spentToday(chain){
    const f = this.ensure();
    return !!(f && this.num(f.day[chain], -1) === this.day());
  },
  echo(chain){ const f = this.ensure(); return f ? String(f.echo[chain] || '') : ''; },
  streetLine(){
    const D = this.D(), a = (D && D.FX49_STREET) || [];
    if (!a.length) return '';
    /* 隔两天换一句，确定性，不碰 Math.random */
    return String(a[Math.floor(this.day() / 2) % a.length] || '');
  },

  /* 跨章变体：她记得你上次怎么选 */
  build(c){
    const f = this.ensure(); if (!c || !f) return [];
    let head = [];
    Object.keys(c.variants || {}).forEach(preId => {
      const mark = f.marks[preId];
      const g = c.variants[preId];
      if (mark && Array.isArray(g[mark])) head = head.concat(g[mark]);
    });
    return head.concat(Array.isArray(c.beats) ? c.beats : []);
  },
  optOf(c, optId){
    const opts = (c && c.choice && Array.isArray(c.choice.opts)) ? c.choice.opts : [];
    return opts.filter(o => String(o.id) === String(optId))[0] || null;
  },

  /* 开始一段。已读的走回看，不消耗次数也不能改选择。 */
  begin(id, replay){
    const c = this.byId(id);
    if (!c) return { ok:false, msg:this.txt('noMore', '') };
    const chain = this.chainOf(id);
    const f = this.ensure(); if (!f) return { ok:false, msg:'' };
    const isReplay = !!replay || this.seen(id);
    if (!isReplay){
      const nx = this.next(chain);
      if (!nx || String(nx.id) !== String(id)) return { ok:false, msg:this.txt('need', '') };
      if (!this.reachable(c)) return { ok:false, msg:this.txt('need', '') };
      if (this.spentToday(chain)) return { ok:false, msg:this.txt('later', '') };
    }
    let beats = this.build(c);
    let choice = isReplay ? null : (c.choice || null);
    if (isReplay){
      const o = this.optOf(c, f.marks[id]);
      if (o && Array.isArray(o.after)) beats = beats.concat(o.after);
    }
    return { ok:true, id:String(id), chain, replay:isReplay,
      title:c.title || '', tag:c.tag || '', beats, choice,
      optId:isReplay ? (f.marks[id] || '') : '' };
  },

  /* 选完才写状态。中途收起不消耗次数，也不改回声。 */
  choose(id, optId){
    const c = this.byId(id);
    if (!c) return { ok:false };
    if (this.seen(id)) return { ok:false, done:true };
    if (String((this.next(this.chainOf(id)) || {}).id) !== String(id)) return { ok:false };
    if (this.spentToday(this.chainOf(id))) return { ok:false, spent:true };
    const o = this.optOf(c, optId);
    if (!o) return { ok:false };
    const f = this.ensure(); if (!f) return { ok:false };
    const chain = this.chainOf(id), key = String(id);
    f.marks[key] = String(optId);
    f.seen[key] = 1;
    f.echo[chain] = String(o.echo || '');
    f.day[chain] = this.day();
    if (f.order[chain].indexOf(key) < 0) f.order[chain].push(key);
    return { ok:true, after:Array.isArray(o.after) ? o.after.slice() : [], echo:String(o.echo || '') };
  },

  /* 回归用：进度无关的干净快照 */
  snapshot(){
    const f = this.ensure();
    if (!f) return null;
    return JSON.parse(JSON.stringify({ seen:f.seen, marks:f.marks, echo:f.echo, day:f.day, order:f.order }));
  },

  /* 既有重点线逐句润色。只在字符串完全相等时覆盖，不做子串替换。 */
  applyRewrites(){
    const D = this.D(); if (!D) return 0;
    const R = D.FX49_REWRITES || {};
    const self = this;
    let hits = 0;
    const hitKeys = {};
    function walk(o, depth){
      if (depth > 9 || !o) return o;
      if (typeof o === 'string'){
        if (R[o] !== undefined){ hits++; hitKeys[o] = 1; return R[o]; }
        return o;
      }
      if (Array.isArray(o)){ for (let i = 0; i < o.length; i++) o[i] = walk(o[i], depth + 1); return o; }
      if (typeof o === 'object'){
        Object.keys(o).forEach(k => { o[k] = walk(o[k], depth + 1); });
      }
      return o;
    }
    /* ITEM_LIST 是全局裸常量，物品描述落在它和 DATA.ITEMS 上，一并走到 */
    const bareList = (typeof ITEM_LIST !== 'undefined' && Array.isArray(ITEM_LIST)) ? ITEM_LIST : null;
    [D.FX38_DATES, D.FX38_STORY, D.FX38_EGG, D.FX38_TEXTS, D.FX38_TOPICS, D.FX38_TALK,
     D.FX39_EVENTS, D.FX39_LIFE, D.FX39_ANNIV, D.FX39_DATES, D.FX39_TEXTS,
     D.DIVAS, D.FX48_TEXTS, D.ITEMS, D.ITEM_LIST, bareList].forEach(t => {
      try { walk(t, 0); } catch(e){}
    });
    const uniq = Object.keys(hitKeys);
    self._rewriteHits = uniq.length;
    self._rewriteHitKeys = uniq;
    return uniq.length;
  },

  /* 旧档补齐默认结构。包装链上的 _fx* 标记全数继承。 */
  patchMigrate(){
    if (typeof World === 'undefined' || !World || typeof World.migrateWorld !== 'function') return false;
    if (World.migrateWorld._fx49Wrapped) return false;
    const self = this, prev = World.migrateWorld;
    const wrapped = function(w, old){
      const r = prev.call(this, w, old);
      try {
        if (r && (!r.fx49 || typeof r.fx49 !== 'object')) r.fx49 = {};
        if (r && r.fx49){
          const f = r.fx49;
          if (!f.seen || typeof f.seen !== 'object') f.seen = {};
          if (!f.marks || typeof f.marks !== 'object') f.marks = {};
          if (!f.echo || typeof f.echo !== 'object') f.echo = {};
          if (!f.day || typeof f.day !== 'object') f.day = {};
          if (!f.order || typeof f.order !== 'object') f.order = {};
        }
      } catch(e){}
      return r;
    };
    self.keep(wrapped, prev);
    wrapped._fx49Wrapped = true;
    World.migrateWorld = wrapped;
    return true;
  },

  init(){
    const r = { rewrites:0, migrate:false };
    try { r.rewrites = this.applyRewrites(); } catch(e){}
    try { r.migrate = this.patchMigrate(); } catch(e){}
    try { this.ensure(); } catch(e){}
    this._init = r;
    return r;
  }
};

if (typeof globalThis !== 'undefined') globalThis.FX49 = FX49;
try { FX49.init(); } catch(e){ try { console.warn('[fx49 init]', e); } catch(e2){} }
