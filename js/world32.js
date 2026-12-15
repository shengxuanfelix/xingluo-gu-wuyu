/* =========================================================
   world32.js —— FX3.4「更远的地方」规则层
   无 DOM。做三件事：
   1) 把雾港、盐碱滩注入 DATA.MAPS 并拦住农事/任务消费点
   2) 每天头一回去的拾获
   3) 深渊里程碑奖励与预计结晶
   ========================================================= */
'use strict';

const FX36 = {
  D(){ return (typeof DATA !== 'undefined' && DATA) ? DATA : null; },
  W(){ try { return (typeof World !== 'undefined' && World && World.w) ? World.w() : null; } catch(e){ return null; } },
  A(){ return (typeof FX33 !== 'undefined' && FX33) ? FX33 : null; },
  num(v, d){ const n = Number(v); return isFinite(n) ? n : (d === undefined ? 0 : n); },
  /* 中文数字：地图增到几块，图鉴分组标题就写几地，不写死 */
  cn(v){
    const n = Math.max(0, Math.floor(this.num(v, 0)));
    const d = ['零','一','二','三','四','五','六','七','八','九'];
    if (n < 10) return d[n];
    if (n < 20) return '十' + (n % 10 ? d[n % 10] : '');
    if (n < 100) return d[Math.floor(n / 10)] + '十' + (n % 10 ? d[n % 10] : '');
    return String(n);
  },
  day(){
    try { return Math.max(1, Math.floor(Number((typeof state !== 'undefined' && state.day) || 1))); }
    catch(e){ return 1; }
  },
  /* 确定性 0~1 hash（FNV-1a）：每日拾获要按天固定，不能用 Math.random */
  hash(s){
    let h = 2166136261;
    const str = String(s == null ? '' : s);
    for (let i = 0; i < str.length; i++){ h ^= str.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
    return (h >>> 0) / 4294967296;
  },
  cfg(k, d){ const c = (this.D() && this.D().FX36_CFG) || {}; return c[k] === undefined ? d : c[k]; },
  txt(k, d){ const t = (this.D() && this.D().FX36_TEXTS) || {}; return t[k] || d || ''; },
  fmt(key, vars, fallback){
    let s = this.txt(key, fallback || '');
    const o = vars || {};
    Object.keys(o).forEach(k => { s = s.split('{' + k + '}').join(String(o[k])); });
    return s;
  },

  regions(){ const D = this.D(); return (D && Array.isArray(D.FX36_REGIONS)) ? D.FX36_REGIONS : []; },
  region(id){ return this.regions().find(r => String(r.id) === String(id)) || null; },
  isNewRegion(id){ return this.regions().some(r => String(r.id) === String(id)); },
  newIds(){ return this.regions().map(r => String(r.id)); },

  ensure(){
    const w = this.W(); if (!w) return null;
    if (!w.fx36 || typeof w.fx36 !== 'object' || Array.isArray(w.fx36)) w.fx36 = {};
    const f = w.fx36;
    if (!f.visits || typeof f.visits !== 'object' || Array.isArray(f.visits)) f.visits = {};
    if (!f.gifts || typeof f.gifts !== 'object' || Array.isArray(f.gifts)) f.gifts = {};
    if (!f.abyss || typeof f.abyss !== 'object' || Array.isArray(f.abyss)) f.abyss = {};
    if (!Array.isArray(f.abyss.milestones)) f.abyss.milestones = [];
    if (typeof f.abyss.bestFloor !== 'number') f.abyss.bestFloor = 0;
    if (!f.stats || typeof f.stats !== 'object' || Array.isArray(f.stats)) f.stats = {};
    ['visits','gifts','miles'].forEach(k => { if (typeof f.stats[k] !== 'number') f.stats[k] = 0; });
    return f;
  },

  /* ---------------- 注入两个区域 ---------------- */
  installRegions(){
    const D = this.D();
    if (!D || !Array.isArray(D.MAPS)) return { added:0 };
    let added = 0;
    this.regions().forEach(R => {
      if (!R || !R.id) return;
      if (D.MAPS.some(m => m && m.id === R.id)) return;
      D.MAPS.push({
        id: String(R.id),
        name: String(R.name || R.id),
        emoji: String(R.emoji || '🌐'),
        lv: Math.max(1, this.num(R.lv, 18)),
        climate: String(R.climate || ''),
        desc: String(R.desc || ''),
        tagline: String(R.tagline || ''),
        crops: [],              /* 不产生农场格子 */
        fishSpot: null,         /* 不设鱼点 */
        facility: String(R.facility || R.id),
        local: String(R.local || 'walk'),
        localName: String(R.localName || '走一趟'),
        perk: (R.perk && typeof R.perk === 'object') ? R.perk : null,
        _fx36: true
      });
      added++;
    });
    if (added) D.MAP_TOTAL = D.MAPS.length;
    return { added:added, total:D.MAPS.length };
  },

  /* ---------------- 拦住农事 / 任务消费点 ----------------
     新区域没有地块、没有订单，旧逻辑读到会当成「那块地还没开」，
     这里让它们直接看到空结果，其余地图照旧。 */
  patchConsumers(){
    const self = this;
    const isNew = id => self.isNewRegion(id);
    const wrap = (obj, key, fn, label) => {
      if (!obj || typeof obj[key] !== 'function') return false;
      if (obj[key]._fx36Wrapped) return false;
      const orig = obj[key].bind(obj);
      const wrapped = function(){
        const a = arguments;
        try { if (isNew(a[0])) return fn(); } catch(e){}
        return orig.apply(null, a);
      };
      wrapped._fx36Wrapped = true;
      obj[key] = wrapped;
      return true;
    };
    const done = {};
    try {
      if (typeof MapFarm !== 'undefined' && MapFarm){
        done.farmEnsure = wrap(MapFarm, 'ensure', () => ({ plots:[], slots:0, selected:'', fert:0 }), 'MapFarm.ensure');
        done.farmGrow = wrap(MapFarm, 'growStep', () => null, 'MapFarm.growStep');
        done.farmCrops = wrap(MapFarm, 'crops', () => [], 'MapFarm.crops');
      }
    } catch(e){}
    try {
      if (typeof MapQuests !== 'undefined' && MapQuests){
        done.qCurrent = wrap(MapQuests, 'current', () => null, 'MapQuests.current');
        done.qIdx = wrap(MapQuests, 'idx', () => 0, 'MapQuests.idx');
        done.qList = wrap(MapQuests, 'list', () => [], 'MapQuests.list');
        done.qProg = wrap(MapQuests, 'progress', () => ({ cur:0, need:0, done:false }), 'MapQuests.progress');
      }
    } catch(e){}
    try {
      if (typeof MapSys !== 'undefined' && MapSys && typeof MapSys.def === 'function' && !MapSys.def._fx36Wrapped){
        const orig = MapSys.def.bind(MapSys);
        const wrapped = function(id){
          if (isNew(id)){
            const D = self.D();
            return (D && D.mapById) ? D.mapById(String(id)) : null;
          }
          return orig(id);
        };
        wrapped._fx36Wrapped = true;
        MapSys.def = wrapped;
        done.sysDef = true;
      }
    } catch(e){}
    try {
      if (typeof UI5 !== 'undefined' && UI5 && typeof UI5.atlasGroups === 'function' && !UI5.atlasGroups._fx36Wrapped){
        const orig = UI5.atlasGroups.bind(UI5);
        const wrapped = function(){
          const r = orig();
          if (!Array.isArray(r)) return r;
          /* 「远方七地」是把 DATA.MAPS 整组收进来的，地图涨到九块还叫七地说不过去。
             这里只改标题，ids 仍由 ui5.js 自己算，顺序与覆盖范围一个字都不动。 */
          const D = self.D();
          const n = (D && Array.isArray(D.MAPS)) ? D.MAPS.length : 0;
          if (n > 0){
            const g = r.find(x => x && typeof x.name === 'string' && x.name.indexOf('远方') === 0);
            if (g) g.name = '远方' + self.cn(n) + '地';
          }
          return r;
        };
        wrapped._fx36Wrapped = true;
        wrapped._fx21Wrapped = UI5.atlasGroups._fx21Wrapped === true;
        UI5.atlasGroups = wrapped;
        done.atlas = true;
      }
    } catch(e){}
    return done;
  },

  /* 新区域按等级放行 */
  patchSceneUnlock(){
    if (typeof World === 'undefined' || !World || typeof World.sceneUnlocked !== 'function') return false;
    if (World.sceneUnlocked._fx36Wrapped) return false;
    const self = this;
    const orig = World.sceneUnlocked.bind(World);
    const wrapped = function(id){
      if (self.isNewRegion(id)){
        const R = self.region(id);
        const lv = Math.max(1, self.num(R && R.lv, 18));
        try { return self.num(typeof state !== 'undefined' ? state.level : 1, 1) >= lv; } catch(e){ return false; }
      }
      return orig(id);
    };
    wrapped._fx36Wrapped = true;
    World.sceneUnlocked = wrapped;
    return true;
  },

  /* ---------------- 每日拾获 ---------------- */
  giftPool(id){
    const D = this.D();
    const g = (D && D.FX36_GIFTS) || {};
    const pool = g[String(id)];
    return Array.isArray(pool) ? pool : [];
  },
  visitGift(id){
    const R = this.region(id);
    if (!R) return null;
    const f = this.ensure(); if (!f) return null;
    const td = this.day();
    if (this.num(f.visits[id], 0) === td) return null;
    f.visits[id] = td;
    f.stats.visits = this.num(f.stats.visits, 0) + 1;
    const pool = this.giftPool(id);
    if (!pool.length) return null;
    /* 每日拾获必须是确定性的：同一天同一区域刷新页面拿到的东西要一样。
       原来用 Math.random 抽，早刷新能反复重抽当天的晶洞。 */
    const pick = pool[Math.min(pool.length - 1,
      Math.floor(this.hash('fx32gift:' + td + ':' + String(id)) * pool.length))] || pool[0];
    let got = null;
    try {
      if (pick.coins){
        state.coins = this.num(state.coins, 0) + Math.round(this.num(pick.coins, 0));
        got = { coins:Math.round(this.num(pick.coins, 0)), text:pick.text || '' };
      } else if (pick.item && typeof World !== 'undefined' && World.add){
        World.add(pick.item, pick.n || 1);
        got = { item:pick.item, n:pick.n || 1, text:pick.text || '' };
      }
    } catch(e){ got = null; }
    if (got){
      f.stats.gifts = this.num(f.stats.gifts, 0) + 1;
      f.gifts[id] = (f.gifts[id] || 0) + 1;
    }
    return got;
  },

  /* ---------------- 深渊里程碑 ---------------- */
  abyssMiles(){
    const D = this.D();
    return Array.isArray(D && D.FX36_ABYSS_MILES) ? D.FX36_ABYSS_MILES : [];
  },
  abyssMilestone(deep){
    const f = this.ensure(); if (!f) return null;
    const d = Math.max(0, Math.floor(this.num(deep, 0)));
    f.abyss.bestFloor = Math.max(this.num(f.abyss.bestFloor, 0), d);
    const hit = [];
    this.abyssMiles().forEach(M => {
      const n = Math.floor(this.num(M.floor, 0));
      if (n <= 0 || d < n) return;
      if (f.abyss.milestones.indexOf(n) >= 0) return;
      f.abyss.milestones.push(n);
      const coins = Math.round(this.num(M.coins, 0));
      const cry = Math.round(this.num(M.crystal, 0));
      try { if (coins) state.coins = this.num(state.coins, 0) + coins; } catch(e){}
      try { const A = this.A(); if (cry && A && A.crystalAdd) A.crystalAdd(cry); } catch(e){}
      f.stats.miles = this.num(f.stats.miles, 0) + 1;
      hit.push({ floor:n, coins:coins, crystal:cry });
    });
    f.abyss.milestones.sort((a, b) => a - b);
    return hit.length ? hit : null;
  },

  /* 本趟预计结晶（与 FX33 的发放口径一致） */
  abyssForecast(deep, win){
    const D = this.D();
    const C = (D && D.FX33_CRYSTAL) || {};
    const d = Math.max(0, Math.floor(this.num(deep, 0)));
    const perFloor = Math.max(1, this.num(C.perFloor, 1));
    const clearBonus = win ? Math.max(0, this.num(C.perClear, 12)) : 0;
    return Math.round(d * perFloor + clearBonus);
  },

  /* ---------------- 包装 ---------------- */
  patchAbyss(){
    if (typeof FX22 === 'undefined' || !FX22 || typeof FX22.finishHook !== 'function') return false;
    if (FX22.finishHook._fx36Wrapped) return false;
    const self = this;
    const orig = FX22.finishHook.bind(FX22);
    const wrapped = function(win){
      let deep = 0;
      try {
        const E = (typeof FX18 !== 'undefined' && FX18 && FX18.ensure) ? FX18.ensure() : null;
        let a = null;
        try { if (typeof FX14 !== 'undefined' && FX14 && FX14.abyss) a = FX14.abyss(); } catch(e){}
        deep = Math.max(self.num(E && E.deep, 0), self.num(a && a.floor, 0));
      } catch(e){}
      const out = orig(win === true);
      try {
        const hit = self.abyssMilestone(deep);
        if (hit && typeof toast === 'function'){
          hit.forEach(h => {
            toast('🕯️ ' + self.fmt('abyss_mile', { n:h.floor, coins:h.coins, crystal:h.crystal }, ''));
          });
        }
      } catch(e){}
      return out;
    };
    wrapped._fx36Wrapped = true;
    if (FX22.finishHook._fx33) wrapped._fx33 = true;
    if (FX22.finishHook._fx31Wrapped) wrapped._fx31Wrapped = true;
    FX22.finishHook = wrapped;
    return true;
  },

  installHooks(){
    if (this._hooked) return false;
    this._hooked = true;
    try {
      if (typeof Hooks !== 'undefined' && Hooks.on){
        Hooks.on('sceneSwitch', (p) => {
          try {
            const id = p && p.id;
            if (!this.isNewRegion(id)) return;
            const got = this.visitGift(id);
            if (got && typeof toast === 'function'){
              toast('🌫️ ' + (got.text || this.txt('gift_got', '')));
            }
          } catch(e){}
        });
      }
    } catch(e){}
    return true;
  },

  diagnostics(){
    const f = this.ensure();
    const D = this.D();
    return {
      version:(D && D.FX36_VERSION) || '',
      hasSave:!!f,
      regions:this.regions().map(r => r.id),
      inMaps:(D && Array.isArray(D.MAPS)) ? D.MAPS.filter(m => m && m._fx36).map(m => m.id) : [],
      mapTotal:(D && D.MAP_TOTAL) || 0,
      visits:f ? f.visits : {},
      miles:f ? f.abyss.milestones.slice() : [],
      bestFloor:f ? this.num(f.abyss.bestFloor, 0) : 0
    };
  },

  init(){
    const r = {
      region:this.installRegions(),
      consumers:this.patchConsumers(),
      unlock:this.patchSceneUnlock(),
      abyss:this.patchAbyss()
    };
    /* 拾获交给「走一趟」按钮，进场景不自动发，玩家自己动手 */
    try { this.ensure(); } catch(e){}
    return r;
  }
};

if (typeof globalThis !== 'undefined') globalThis.FX36 = FX36;

try { FX36.init(); } catch(e){ try { console.error('[fx36 init]', e); } catch(e2){} }
