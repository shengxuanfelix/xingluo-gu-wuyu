/* =========================================================
   world55.js —— FX5.5 规则层
   1) 读档加固三个证红点：npc.hearts、aviary.follower、daily.exchange
   2) 常客来信：GDD §6 的 27 条短笺，按真实痕迹确定性选句，只读、金币 0
   只包冷路径 sanitizeLoadedState，不碰 rollDay / endRun / renderWorld。
   ========================================================= */
'use strict';

const FX55 = {
  D(){ return (typeof DATA !== 'undefined' && DATA) ? DATA : null; },
  W(){ try { return (typeof World !== 'undefined' && World && World.w) ? World.w() : null; } catch(e){ return null; } },
  num(v, d){ const n = Number(v); return isFinite(n) ? n : (d === undefined ? 0 : d); },
  day(){ try { return Math.max(1, Math.floor(this.num(state.day, 1))); } catch(e){ return 1; } },
  cfg(k, d){ const D = this.D(), c = (D && D.FX55_CFG) || {}; return c[k] === undefined ? d : c[k]; },
  txt(k, vars){
    const D = this.D(), t = (D && D.FX55_TEXTS) || {};
    let s = String(t[k] || '');
    if (vars) Object.keys(vars).forEach(v => { s = s.split('{' + v + '}').join(String(vars[v])); });
    return s;
  },
  keep(dst, src){
    if (!dst || !src) return dst;
    try { Object.keys(src).forEach(k => { if (k.indexOf('_fx') === 0) dst[k] = src[k]; }); } catch(e){}
    return dst;
  },

  /* ---------- 自身状态：契约三字段 + GDD 的 letterDay / letter / recent ---------- */
  ensure(){
    const w = this.W(); if (!w) return null;
    let f = w.fx55;
    if (!f || typeof f !== 'object' || Array.isArray(f)){ f = {}; w.fx55 = f; }
    if (typeof f.day !== 'number' || !isFinite(f.day)) f.day = 0;
    if (!Array.isArray(f.seen)) f.seen = [];
    if (typeof f.last !== 'string') f.last = '';
    if (typeof f.letterDay !== 'number' || !isFinite(f.letterDay)) f.letterDay = f.day || 0;
    if (typeof f.letter !== 'string') f.letter = '';
    if (!Array.isArray(f.recent)) f.recent = [];
    if (typeof f.readDay !== 'number' || !isFinite(f.readDay)) f.readDay = 0;
    return f;
  },
  markRead(){
    const f = this.ensure(); if (!f) return false;
    f.readDay = this.day();
    return true;
  },

  /* ---------- 三条已证红 bug 的修复 ---------- */

  /* B1 npc[id].hearts 夹到 [0,5] 整数，非数/NaN 归 0。 */
  cleanNpcHearts(){
    const w = this.W(); if (!w) return 0;
    if (!w.npc || typeof w.npc !== 'object' || Array.isArray(w.npc)) w.npc = {};
    let fixed = 0;
    Object.keys(w.npc).forEach(id => {
      let rec = w.npc[id];
      if (!rec || typeof rec !== 'object' || Array.isArray(rec)){
        w.npc[id] = { hearts:0 }; fixed++; return;
      }
      const raw = rec.hearts, n = Number(raw);
      const v = isFinite(n) ? Math.round(n) : 0;
      const c = Math.max(0, Math.min(5, v));
      if (c !== raw) fixed++;
      rec.hearts = c;
    });
    return fixed;
  },

  /* B2 跟随鸟失效则清掉 follower，Aviary.follower() 随即返回 null。 */
  cleanFollower(){
    const w = this.W(); if (!w || !w.aviary || typeof w.aviary !== 'object') return 0;
    const a = w.aviary;
    if (a.follower === null || a.follower === undefined) return 0;
    const D = this.D(), byId = (D && D.BIRDS_BY_ID) || {};
    let valid = false;
    if (typeof a.follower === 'object' && !Array.isArray(a.follower)){
      valid = !!byId[a.follower.id];
    } else if (Array.isArray(a.birds)){
      const bird = a.birds.find(b => b && b.uid === a.follower);
      valid = !!(bird && byId[bird.id]);
    }
    if (valid) return 0;
    a.follower = null;
    return 1;
  },

  /* B3 兑换次数按天归零，挂在 newDay 上。 */
  resetExchange(){
    const w = this.W(); if (!w) return false;
    if (!w.daily || typeof w.daily !== 'object' || Array.isArray(w.daily)) w.daily = { day:0, quests:[], done:[], exchange:0 };
    w.daily.exchange = 0;
    return true;
  },

  /* 包在 sanitizeLoadedState 返回后；keep() 继承 FX54 的 _fx54Wrapped 等标记。 */
  patchSanitize(){
    if (typeof sanitizeLoadedState !== 'function' || sanitizeLoadedState._fx55Wrapped) return false;
    const self = this, prev = sanitizeLoadedState;
    const wrapped = function(s){
      const out = prev.call(this, s);
      try { self.cleanNpcHearts(); } catch(e){}
      try { self.cleanFollower(); } catch(e){}
      return out;
    };
    this.keep(wrapped, prev);
    wrapped._fx55Wrapped = true;
    if (typeof window !== 'undefined') window.sanitizeLoadedState = wrapped;
    sanitizeLoadedState = wrapped;
    return true;
  },

  /* ---------- 确定性工具 ---------- */

  /* FNV-1a + 雪崩，与 FX54.hash 同款，固定输入固定输出。 */
  hash(s){
    let h = 2166136261 >>> 0;
    const str = String(s == null ? '' : s);
    for (let i = 0; i < str.length; i++){ h ^= str.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
    h ^= h >>> 16; h = Math.imul(h, 2246822507) >>> 0;
    h ^= h >>> 13; h = Math.imul(h, 3266489909) >>> 0;
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  },
  pickIndex(n, tag){ return n > 0 ? Math.min(n - 1, Math.max(0, Math.floor(this.hash(tag) * n))) : 0; },
  pick(list, tag){ return list && list.length ? list[this.pickIndex(list.length, tag)] : null; },
  dateKey(){
    try { if (typeof todayStr === 'function') return String(todayStr()); } catch(e){}
    const d = new Date();
    return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
  },
  safe(s){
    let out = String(s == null ? '' : s);
    const bad = this.cfg('forbidden', []);
    if (Array.isArray(bad)) bad.forEach(w => { if (w) out = out.split(String(w)).join(''); });
    return out.replace(/[：—<>]/g, '').slice(0, 40);
  },
  /* 名字里出现任何禁词就整条不要，宁可少一封也不编造。 */
  safeName(v){
    const s = String(v == null ? '' : v).trim();
    if (!s) return '';
    return this.safe(s) === s ? s : '';
  },
  intCount(v){ const n = Math.floor(this.num(v, 0)); return n > 0 ? n : 0; },

  /* ---------- 只读痕迹读取：每类各自 try/catch，坏一个不影响其余 ---------- */

  found(){
    const w = this.W();
    if (!w || !w.collection || !w.collection.found || typeof w.collection.found !== 'object') return {};
    return w.collection.found;
  },
  collectIds(cat){
    const D = this.D();
    try { return (D && typeof D.collectIds === 'function') ? D.collectIds(cat) : []; } catch(e){ return []; }
  },
  foundNames(ids, nameOf, tag){
    const found = this.found(), out = [];
    ids.forEach(id => {
      if (!found[id]) return;
      try {
        const name = this.safeName(nameOf(id));
        if (name) out.push(name);
      } catch(e){}
    });
    return out;
  },
  fx38(){
    const w = this.W();
    return (w && w.fx38 && typeof w.fx38 === 'object' && !Array.isArray(w.fx38)) ? w.fx38 : null;
  },
  metNpcs(){
    const D = this.D(), w = this.W(), f = this.fx38();
    if (!D || !Array.isArray(D.NPCS)) return [];
    const seen = (f && f.seen && typeof f.seen === 'object' && !Array.isArray(f.seen)) ? f.seen : {};
    const out = [];
    D.NPCS.forEach(n => {
      try {
        const rec = (w && w.npc && typeof w.npc === 'object') ? w.npc[n.id] : null;
        const met = seen[n.id] === 1 || !!(rec && (this.num(rec.hearts, 0) > 0 || rec.lastGiftDay));
        if (!met) return;
        const name = this.safeName(n.name);
        if (name) out.push({ id:n.id, name:name });
      } catch(e){}
    });
    return out;
  },
  visitedPlaces(){
    const D = this.D(), f = this.fx38();
    if (!D || !Array.isArray(D.SCENES)) return [];
    const seen = (f && f.seen && typeof f.seen === 'object' && !Array.isArray(f.seen)) ? f.seen : {};
    const out = [];
    D.SCENES.forEach(s => {
      if (seen[s.id] !== 1) return;
      const name = this.safeName(s.name);
      if (name) out.push(name);
    });
    return out;
  },
  minePlace(){
    const D = this.D();
    try {
      const layers = (D && Array.isArray(D.MINE_LAYERS)) ? D.MINE_LAYERS : [];
      const open = layers.find(l => l && !l.unlock) || layers[0];
      if (open && open.name) return this.safeName(open.name) || this.safeName(this.cfg('defaultPlace', '镇上路边'));
    } catch(e){}
    return this.safeName(this.cfg('defaultPlace', '镇上路边'));
  },
  bestFloor(){
    const w = this.W(); let floor = 0;
    if (!w) return null;
    try { if (w.fx22 && w.fx22.stats) floor = Math.max(floor, this.intCount(w.fx22.stats.bestFloor)); } catch(e){}
    try { if (w.fx32 && w.fx32.abyss) floor = Math.max(floor, this.intCount(w.fx32.abyss.bestFloor)); } catch(e){}
    try { if (w.fx18) floor = Math.max(floor, this.intCount(w.fx18.deep)); } catch(e){}
    return floor > 0 ? floor : null;
  },

  /* 组装当天可用的全部候选，名字只从真实 found / seen / NPC 表取。 */
  context(day){
    const D = this.D(), ctx = { day:day, npcs:[], places:[], floor:null, hOk:false, iOk:false };
    const itemName = id => (D && typeof D.item === 'function') ? D.item(id).name : '';
    const fishName = id => (D && typeof D.fishById === 'function') ? ((D.fishById(id) || {}).name || '') : '';
    const dishName = id => (D && typeof D.dishById === 'function') ? ((D.dishById(id) || {}).name || '') : '';
    try { ctx.crop = this.foundNames(this.collectIds('crop'), itemName, 'crop'); } catch(e){ ctx.crop = []; }
    try {
      const fish = (D && Array.isArray(D.FISH)) ? D.FISH.map(x => x.id) : [];
      ctx.fish = this.foundNames(fish, fishName, 'fish');
    } catch(e){ ctx.fish = []; }
    try {
      const ore = this.collectIds('mineral').concat(this.collectIds('relic'));
      ctx.ore = this.foundNames(ore, itemName, 'ore');
    } catch(e){ ctx.ore = []; }
    try {
      const dishes = (D && Array.isArray(D.DISHES)) ? D.DISHES.map(x => x.id) : [];
      ctx.dish = this.foundNames(dishes, dishName, 'dish');
    } catch(e){ ctx.dish = []; }
    try {
      const ids = Object.keys((D && D.ITEMS) || {});
      ctx.gift = this.foundNames(ids, itemName, 'gift');
    } catch(e){ ctx.gift = []; }
    try { ctx.npcs = this.metNpcs(); } catch(e){ ctx.npcs = []; }
    try { ctx.places = this.visitedPlaces(); } catch(e){ ctx.places = []; }
    try { ctx.minePlace = this.minePlace(); } catch(e){ ctx.minePlace = ''; }
    try { ctx.floor = this.bestFloor(); } catch(e){ ctx.floor = null; }
    try {
      const f = this.fx38();
      ctx.hOk = !!(f && (f.met || f.lover || this.num(f.loverDay, 0) > 0 ||
        (f.keepsake && f.keepsake.nanami_console)));
    } catch(e){ ctx.hOk = false; }
    try {
      const w = this.W(), fx = w && w.fx49;
      ctx.iOk = !!(fx && fx.seen && typeof fx.seen === 'object' && Object.keys(fx.seen).length > 0);
    } catch(e){ ctx.iOk = false; }
    return ctx;
  },

  /* 按模板占位符逐项校验；缺真实值、含禁词、超 40 字整条不入池。 */
  fill(tpl, vars){
    let s = String(tpl || '');
    const map = { n:vars.n, who:vars.who, place:vars.place, floor:vars.floor };
    for (let i = 0; i < Object.keys(map).length; i++){
      const k = Object.keys(map)[i];
      if (s.indexOf('{' + k + '}') < 0) continue;
      const v = map[k];
      if (v === undefined || v === null || v === '') return '';
    }
    Object.keys(map).forEach(k => {
      if (map[k] !== undefined && map[k] !== null) s = s.split('{' + k + '}').join(String(map[k]));
    });
    s = this.safe(s);
    if (!s || s.indexOf('{') >= 0) return '';
    if (s.length > this.cfg('letterMaxChars', 40)) return '';
    return s;
  },

  candidates(day){
    const D = this.D();
    const tpls = (D && Array.isArray(D.FX55_LETTERS)) ? D.FX55_LETTERS : [];
    const ids = (D && Array.isArray(D.FX55_LETTER_IDS)) ? D.FX55_LETTER_IDS : [];
    const groups = (D && D.FX55_LETTER_GROUPS) || {};
    const ctx = this.context(day), out = [];
    const tag = k => this.cfg('salt', 'fx55letter') + '|' + day + '|';
    const nameOf = (arr, k) => {
      const v = this.pick(arr, tag(k));
      return (v && (typeof v === 'string' ? v : v.name)) || '';
    };
    tpls.forEach((tpl, i) => {
      const id = ids[i] || ('L' + i), g = id.charAt(0);
      const meta = groups[g] || { key:g, label:'kindNeutral', neutral:g === 'G' };
      try {
        let vars = null;
        if (g === 'A') vars = { n:nameOf(ctx.crop, g + i + 'n'), who:nameOf(ctx.npcs, g + i + 'w') };
        else if (g === 'B') vars = { n:nameOf(ctx.fish, g + i + 'n'), who:nameOf(ctx.npcs, g + i + 'w') };
        else if (g === 'C') vars = { n:nameOf(ctx.ore, g + i + 'n'), who:nameOf(ctx.npcs, g + i + 'w'), place:ctx.minePlace || nameOf(ctx.places, g + i + 'p') };
        else if (g === 'D') vars = { n:nameOf(ctx.dish, g + i + 'n'), who:nameOf(ctx.npcs, g + i + 'w') };
        else if (g === 'E') vars = { n:nameOf(ctx.gift, g + i + 'n'), who:nameOf(ctx.npcs, g + i + 'w') };
        else if (g === 'F') vars = { place:nameOf(ctx.places, g + i + 'p'), who:nameOf(ctx.npcs, g + i + 'w') };
        else if (g === 'G') vars = {};
        else if (g === 'H'){ if (!ctx.hOk) return; vars = {}; }
        else if (g === 'I'){ if (!ctx.iOk) return; vars = { who:nameOf(ctx.npcs, g + i + 'w') }; }
        else if (g === 'J'){ if (!ctx.floor) return; vars = { floor:ctx.floor }; }
        else return;
        const body = this.fill(tpl, vars);
        if (body) out.push({ id:id, idx:i, group:g, meta:meta, body:body });
      } catch(e){}
    });
    return out;
  },

  makeLetter(day){
    const f = this.ensure(); if (!f) return null;
    const all = this.candidates(day); if (!all.length) return null;
    const recent = Array.isArray(f.recent) ? f.recent : [];
    let pool = all.filter(c => c.meta.neutral || recent.indexOf(c.id) < 0);
    if (!pool.length) pool = all;
    const score = c => this.hash(this.cfg('salt', 'fx55letter') + '|' + day + '|' + c.group + '|' + c.idx);
    pool = pool.slice().sort((a, b) => (score(a) - score(b)) || (a.idx - b.idx));
    const c = pool[0];
    const title = this.safe(this.txt('letterTitle', { k:this.txt(c.meta.label) }));
    return { title:title, body:c.body, day:day, id:c.id, neutral:!!c.meta.neutral };
  },

  /* 一天一封：letterDay + 日期键命中即复用缓存；同日重复调用只读不重选。 */
  letter(){
    const f = this.ensure(); if (!f) return null;
    const day = this.day(), key = this.dateKey() + '|' + day;
    if (f.letterDay === day && f.letter && f.last){
      try {
        const o = JSON.parse(f.last);
        if (o && o.k === key && o.day === day && o.title && o.body)
          return { title:String(o.title), body:String(o.body), day:Number(o.day) };
      } catch(e){}
    }
    const made = this.makeLetter(day); if (!made) return null;
    f.day = day;
    f.letterDay = day;
    f.letter = made.body;
    f.last = JSON.stringify({ k:key, title:made.title, body:made.body, day:made.day, id:made.id });
    if (f.seen.indexOf(key) < 0){
      f.seen.push(key);
      const max = Math.max(1, Math.floor(this.cfg('seenMax', 120)));
      while (f.seen.length > max) f.seen.shift();
    }
    if (!made.neutral){
      f.recent.push(made.id);
      const keep = Math.max(0, Math.floor(this.cfg('recentKeep', 4)));
      while (f.recent.length > keep) f.recent.shift();
    }
    return { title:made.title, body:made.body, day:made.day };
  },

  init(){
    if (this._init) return this._init;
    const r = {};
    try { r.sanitize = !!this.patchSanitize(); } catch(e){ r.sanitize = false; }
    try {
      const self = this;
      if (typeof Hooks !== 'undefined' && Hooks && typeof Hooks.on === 'function'){
        Hooks.on('newDay', () => {
          try { self.resetExchange(); } catch(e){}
          try { self.ensure(); } catch(e){}
        });
        Hooks.on('loaded', () => { try { self.ensure(); } catch(e){} });
        r.hooks = true;
      } else r.hooks = false;
    } catch(e){ r.hooks = false; }
    try { this.ensure(); } catch(e){}
    this._init = r;
    return r;
  }
};

if (typeof globalThis !== 'undefined') globalThis.FX55 = FX55;
try { FX55.init(); } catch(e){}
