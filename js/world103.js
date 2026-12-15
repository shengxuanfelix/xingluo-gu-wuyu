/* =========================================================
   world103.js —— FX10.3 计时型数组元素脏档清洗（eggs / barrels / season.hist）
   老猎体检探针 _probe_hunt4.js 证红（走真实 applyImport 路径，每条清场避免串扰）：
     H9 eggs=[null]      -> Game.shiftTime() 抛 reading 'start'、
                            Pets.tick() 抛 reading 'notified'。
     H10a barrels=[null] -> shiftTime()/tickBarrels() 抛 start/notified。
     H10b barrels minutes=0.0001,start=0 -> barrelState 品质恒 gold(qMul=1.6)，
                            collectBarrel 白拿 104 金币（对照档品质空、无溢价）。
     H11 season.hist=[null] -> shiftTime() 抛 reading 'at'。
   根因：migrateWorld 对这三个字段只做 Array.isArray，元素完全不校验；
        Game.shiftTime()/Pets.tick()/World.tickBarrels()/barrelState() 无条件信任元素字段。
   本层包装 migrateWorld，继承全部 _fx* 标记（含 FX79/82/96/101/102）。
   合法元素原样保留；脏元素删除；barrel 的脏 minutes 归一到配方的合法值（不坑玩家已付原料）。
   零经济规则改动、不 push 硬断言表、不动玩法逻辑。
   ========================================================= */
'use strict';

const FX103 = {
  diag: { eggFixed:0, barrelFixed:0, histFixed:0, wraps:0, errors:0 },
  diagnostics(){ return Object.assign({}, this.diag); },
  contract(){
    return { layer:'fx103', versionless:true, wrappers:1, noEconomy:true,
      timerShape:true, barrelMinutesBounded:true, migrateSanitize:true };
  },
  W(){ try { return (typeof World !== 'undefined' && World && World.w) ? World.w() : null; } catch(e){ return null; } },
  inherit(dst, src){
    try { Object.keys(src).forEach(k => { if (k.indexOf('_fx') === 0) dst[k] = src[k]; }); } catch(e){}
    return dst;
  },
  install(dst, name, wrapped, marker){
    wrapped[marker] = true;
    wrapped._fx103Prev = dst[name];
    this.inherit(wrapped, dst[name]);
    dst[name] = wrapped;
    this.diag.wraps++;
  },
  /* 时间戳：正数有限（Date.now() 级别）。数字串归一为 number。 */
  validAt(v){
    if (v === null || v === '' || v === undefined) return null;
    const n = Number(v);
    if (!isFinite(n) || n <= 0) return null;
    return typeof v === 'number' ? v : n;
  },
  /* 蛋：tier 1~3、start 正时间戳、minutes 正数有限、notified 布尔。 */
  cleanEggs(w){
    try {
      if (!Array.isArray(w.eggs)){ w.eggs = []; this.diag.eggFixed++; return; }
      w.eggs = w.eggs.filter(e => {
        if (!e || typeof e !== 'object' || Array.isArray(e)){ this.diag.eggFixed++; return false; }
        const tier = Number(e.tier), min = Number(e.minutes);
        if (!isFinite(tier) || tier < 1 || tier > 3 || Math.floor(tier) !== tier){
          this.diag.eggFixed++; return false;
        }
        if (e.minutes === null || e.minutes === '' || e.minutes === undefined ||
            !isFinite(min) || min <= 0){
          this.diag.eggFixed++; return false;
        }
        const start = this.validAt(e.start);
        if (start === null){ this.diag.eggFixed++; return false; }
        if (typeof e.tier !== 'number') e.tier = tier;
        if (typeof e.minutes !== 'number') e.minutes = min;
        e.start = start;
        if (typeof e.notified !== 'boolean') e.notified = false;
        return true;
      });
    } catch(e){ this.diag.errors++; }
  },
  /* 酒桶：rid 必须合法（DATA.BREW），start 正时间戳，notified 布尔。
     minutes 必须正数有限且在合理范围 [1,60]（合法配方 3~10）；
     脏 minutes 归一到该 rid 的配方值，保留桶（玩家已付原料，不坑）。 */
  cleanBarrels(w){
    try {
      if (!Array.isArray(w.barrels)){ w.barrels = []; this.diag.barrelFixed++; return; }
      const recipes = (typeof DATA !== 'undefined' && Array.isArray(DATA.BREW)) ? DATA.BREW : [];
      w.barrels = w.barrels.filter(b => {
        if (!b || typeof b !== 'object' || Array.isArray(b)){ this.diag.barrelFixed++; return false; }
        if (typeof b.rid !== 'string' || !b.rid ||
            !recipes.some(r => r.id === b.rid)){
          this.diag.barrelFixed++; return false;
        }
        const start = this.validAt(b.start);
        if (start === null){ this.diag.barrelFixed++; return false; }
        b.start = start;
        let min = Number(b.minutes);
        const recipe = recipes.find(r => r.id === b.rid);
        const legitMin = recipe && Number(recipe.minutes);
        if (b.minutes === null || b.minutes === '' || b.minutes === undefined ||
            !isFinite(min) || min < 1 || min > 60){
          // 脏 minutes：归一到配方合法值，不删桶
          if (isFinite(legitMin) && legitMin > 0) b.minutes = legitMin;
          else { this.diag.barrelFixed++; return false; }
          this.diag.barrelFixed++;
        } else if (typeof b.minutes !== 'number'){
          b.minutes = min;
        }
        if (typeof b.notified !== 'boolean') b.notified = false;
        return true;
      });
    } catch(e){ this.diag.errors++; }
  },
  /* 季节历史：元素必须是对象；存在的 d/wx/term 字段若非字符串则删元素。
     H11 的 null 元素在此被清（shiftTime 读 h.at 不再抛）。 */
  cleanHist(w){
    try {
      if (!w.season || typeof w.season !== 'object') return;
      if (!Array.isArray(w.season.hist)){ w.season.hist = []; this.diag.histFixed++; return; }
      w.season.hist = w.season.hist.filter(h => {
        if (!h || typeof h !== 'object' || Array.isArray(h)){ this.diag.histFixed++; return false; }
        ['d','wx','term'].forEach(k => {
          if (h[k] !== undefined && typeof h[k] !== 'string') h[k] = String(h[k]);
        });
        return true;
      });
    } catch(e){ this.diag.errors++; }
  },
  clean(w){
    if (!w || typeof w !== 'object') return;
    this.cleanEggs(w);
    this.cleanBarrels(w);
    this.cleanHist(w);
  },
  patchMigrate(){
    try {
      if (typeof World === 'undefined' || typeof World.migrateWorld !== 'function' || World.migrateWorld._fx103Wrapped) return;
      const prev = World.migrateWorld;
      const wrapped = function(){
        const out = prev.apply(this, arguments);
        if (out && typeof out === 'object') FX103.clean(out);
        return out;
      };
      this.install(World, 'migrateWorld', wrapped, '_fx103Wrapped');
    } catch(e){ this.diag.errors++; }
  },
  init(){
    if (this._init) return this._init;
    this._init = true;
    this.patchMigrate();
    return this._init;
  }
};

if (typeof globalThis !== 'undefined') globalThis.FX103 = FX103;
try { FX103.init(); } catch(e){}
