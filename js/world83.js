/* =========================================================
   world83.js —— FX8.3 山谷足迹（记录层，零经济改动）
   只监听 sceneSwitch 记录首次到访，不改任何旧层、不发奖、不扣钱。
   数据存 w._fx83Foot = { [sceneId]: {day, at} }，独立于既有手札。
   ========================================================= */
'use strict';

const FX83 = {
  diag: { hooks:0, records:0, cleaned:0, milestones:0, wraps:0, errors:0 },
  diagnostics(){ return Object.assign({}, this.diag); },
  contract(){
    return { layer:'fx83', versionless:true, footprint:true, noEconomy:true };
  },
  inherit(dst, src){
    try { Object.keys(src).forEach(k => { if (k.indexOf('_fx') === 0) dst[k] = src[k]; }); } catch(e){}
    return dst;
  },
  install(dst, name, wrapped, marker){
    wrapped[marker] = true;
    wrapped._fx83Prev = dst[name];
    this.inherit(wrapped, dst[name]);
    dst[name] = wrapped;
    this.diag.wraps++;
  },
  W(){ try { return (typeof World !== 'undefined' && World.w) ? World.w() : null; } catch(e){ return null; } },
  /* 只认正式场景 id，虚拟场景不记 */
  isScene(id){
    if (typeof id !== 'string' || !id) return false;
    if (typeof DATA === 'undefined' || !Array.isArray(DATA.SCENES)) return false;
    return DATA.SCENES.some(s => s && s.id === id);
  },
  foot(){
    const w = this.W(); if (!w) return {};
    if (!w._fx83Foot || typeof w._fx83Foot !== 'object' || Array.isArray(w._fx83Foot)){
      w._fx83Foot = {};
    }
    return w._fx83Foot;
  },
  record(id){
    try {
      if (!this.isScene(id)) return false;
      const f = this.foot();
      if (f[id]) return false;                       // 只记首次
      f[id] = { day:(typeof state !== 'undefined' && state) ? state.day : 1, at:Date.now() };
      this.diag.records++;
      this.checkMilestone(f);
      return true;
    } catch(e){ this.diag.errors++; return false; }
  },
  /* 里程碑：跨过首次到达数量时给一句纪念，纯展示不发奖 */
  checkMilestone(f){
    try {
      if (!f || typeof f !== 'object') return;
      let n = 0;
      Object.keys(f).forEach(k => { if (this.isScene(k)) n++; });
      const marks = (typeof DATA !== 'undefined' && DATA.FX83 && DATA.FX83.milestones) || [];
      marks.forEach(m => {
        if (n >= m.n && !f['_ms' + m.n]){
          f['_ms' + m.n] = (typeof state !== 'undefined' && state) ? state.day : 1;
          this.diag.milestones++;
          if (typeof toast === 'function' && m.text) toast(m.text);
        }
      });
    } catch(e){ this.diag.errors++; }
  },
  seenCount(){
    const f = this.foot();
    let n = 0;
    Object.keys(f).forEach(k => { if (this.isScene(k)) n++; });
    return n;
  },
  /* 已解锁的里程碑：[{n,text,day}]，供 UI 展示；只读，不发任何奖励。
     校验足迹数 >= n：导入脏档可能带孤儿 _msN 标记（无对应足迹），
     若不校验会出现「走过 15 处」徽章但实际只到过 1 处的矛盾。 */
  milestonesGot(){
    const out = [];
    try {
      const f = this.foot();
      const seen = this.seenCount();
      const marks = (typeof DATA !== 'undefined' && DATA.FX83 && DATA.FX83.milestones) || [];
      marks.forEach(m => {
        const key = '_ms' + m.n;
        if (f[key] != null && seen >= m.n) out.push({ n:m.n, text:m.text || '', day:f[key] });
        else if (f[key] != null){ delete f[key]; this.diag.cleaned++; }
      });
    } catch(e){ this.diag.errors++; }
    return out;
  },
  /* 清洗导入脏档里的足迹条目 */
  clean(w){
    try {
      if (!w || typeof w !== 'object') return;
      const f = w._fx83Foot;
      if (f === undefined) return;
      if (!f || typeof f !== 'object' || Array.isArray(f)){ w._fx83Foot = {}; this.diag.cleaned++; return; }
      /* 天数上限 = 当前游戏日；state 未就绪时不设上限，避免误删合法条目 */
      const curDay = (typeof state !== 'undefined' && state && isFinite(Number(state.day))) ? Number(state.day) : 0;
      const maxDay = curDay > 0 ? curDay : Number.MAX_SAFE_INTEGER;
      Object.keys(f).forEach(k => {
        /* _msN 是里程碑标记，保留（值为天数）；未来天数属脏值 */
        if (k.indexOf('_ms') === 0){
          const d = Number(f[k]);
          if (!isFinite(d) || d < 1 || d > maxDay) delete f[k];
          return;
        }
        const v = f[k];
        if (!this.isScene(k) || !v || typeof v !== 'object' || Array.isArray(v) ||
            !isFinite(Number(v.day)) || Number(v.day) < 1 || Number(v.day) > maxDay){
          delete f[k]; this.diag.cleaned++; return;
        }
        /* at 是首次到访时间戳，脏值只清该字段，不删整条有效足迹 */
        if (v.at !== undefined && (!isFinite(Number(v.at)) || Number(v.at) <= 0)){
          delete v.at; this.diag.cleaned++;
        }
      });
    } catch(e){ this.diag.errors++; }
  },
  patchMigrate(){
    try {
      if (typeof World === 'undefined' || typeof World.migrateWorld !== 'function' || World.migrateWorld._fx83Wrapped) return;
      const prev = World.migrateWorld;
      const wrapped = function(){
        const out = prev.apply(this, arguments);
        if (out && typeof out === 'object') FX83.clean(out);
        return out;
      };
      this.install(World, 'migrateWorld', wrapped, '_fx83Wrapped');
    } catch(e){ this.diag.errors++; }
  },
  init(){
    if (this._init) return this._init;
    this._init = true;
    this.patchMigrate();
    if (typeof Hooks !== 'undefined' && Hooks.on){
      Hooks.on('sceneSwitch', p => this.record(p && p.id));
      /* 开局把当前场景也记上（boot 的首次渲染可能早于任何 sceneSwitch） */
      Hooks.on('loaded', () => { const w = this.W(); if (w && w.scene) this.record(w.scene); });
      this.diag.hooks++;
    }
    return this._init;
  }
};

if (typeof globalThis !== 'undefined') globalThis.FX83 = FX83;
try { FX83.init(); } catch(e){}
