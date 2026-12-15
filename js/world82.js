/* =========================================================
   world82.js —— 导入数值脏档清洗（skills / inv）
   不改版本号、不发货币、不动硬断言表，只包装 World.migrateWorld。
   Bug：sanitizeLoadedState 用 Object.assign(defaultState(), src) 浅拷贝，
        coins/day/stamina 有清洗，但 world.skills[id] 与 inv[id] 的数值没有。
        导入手改档/坏档后 skills.farming=-1000 -> skillLv=-84（UI 显示负等级），
        inv[id] 负数/NaN/字符串会在 sellAll/priceOf 里产生异常价格。
   ========================================================= */
'use strict';

const FX82 = {
  diag: { skillsFixed:0, invFixed:0, numFixed:0, ecoFixed:0, wraps:0, errors:0 },
  diagnostics(){ return Object.assign({}, this.diag); },
  contract(){
    return { layer:'fx82', versionless:true, wrappers:1,
      skillNonNeg:true, invNonNeg:true, numNonNeg:true, ecoNonNeg:true, migrateSanitize:true };
  },
  inherit(dst, src){
    try { Object.keys(src).forEach(k => { if (k.indexOf('_fx') === 0) dst[k] = src[k]; }); } catch(e){}
    return dst;
  },
  install(dst, name, wrapped, marker){
    wrapped[marker] = true;
    wrapped._fx82Prev = dst[name];
    this.inherit(wrapped, dst[name]);
    dst[name] = wrapped;
    this.diag.wraps++;
  },
  clean(w){
    try {
      if (!w || typeof w !== 'object') return;
      // skills：非有限 / 负数 -> 0；合法值（含 0）原样保留
      if (w.skills && typeof w.skills === 'object' && !Array.isArray(w.skills)){
        Object.keys(w.skills).forEach(k => {
          const raw = w.skills[k];
          const n = Number(raw);
          if (raw === null || raw === '' || !isFinite(n) || n < 0){
            w.skills[k] = 0; FX82.diag.skillsFixed++;
          }
        });
      }
      // inv：非有限 / 负数 / 非数值 -> 删除该键（等同没有该物品）
      if (w.inv && typeof w.inv === 'object' && !Array.isArray(w.inv)){
        Object.keys(w.inv).forEach(k => {
          const n = Number(w.inv[k]);
          if (!isFinite(n) || n < 0 || n === 0){ delete w.inv[k]; FX82.diag.invFixed++; }
        });
      }
      // 世界层数值：负数 / NaN -> 安全默认。这些字段 sanitizeLoadedState 未覆盖。
      // 只处理客观非法的（负数/非有限），合法 0 与正常值原样保留。
      const fixNum = (obj, key, def) => {
        if (!obj || typeof obj !== 'object') return;
        const raw = obj[key];
        const n = Number(raw);
        if (raw === null || raw === '' || !isFinite(n) || n < 0){
          obj[key] = def; FX82.diag.numFixed++;
        }
      };
      fixNum(w, 'petCoins', 0);
      if (typeof state !== 'undefined' && state){
        fixNum(state, 'exp', 0);
        fixNum(state, 'pomoToday', 0);
        fixNum(state, 'focusMinToday', 0);
        fixNum(state, 'harvestTotal', 0);
      }
      if (w.casino && typeof w.casino === 'object'){
        fixNum(w.casino, 'chips', 0);
        // plays 是次数计数：脏字符串会在 c.plays=(c.plays||0)+1 处变成 'abc1'
        const pv = w.casino.plays;
        const pn = Number(pv);
        if (pv === null || pv === '' || !isFinite(pn) || pn < 0 || Math.floor(pn) !== pn){
          w.casino.plays = 0; FX82.diag.ecoFixed++;
        }
      }
      // season.seen/festSeen 是节气到访记录(map)。migrateWorld 的 fill() 会把脏字符串
      // 'abcdef' 展开成 {0:'a',1:'b'...} 的数字键对象，污染节气手札与 summary.solarTerms。
      // 识别：所有键都是纯数字 => 由字符串展开而来，重建空对象。
      const allDigitKeys = obj => {
        if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return false;
        const ks = Object.keys(obj);
        return ks.length > 0 && ks.every(k => /^\d+$/.test(k));
      };
      if (w.season && typeof w.season === 'object'){
        if (allDigitKeys(w.season.seen)){ w.season.seen = {}; FX82.diag.ecoFixed++; }
        if (allDigitKeys(w.season.festSeen)){ w.season.festSeen = {}; FX82.diag.ecoFixed++; }
      }
      if (w.diner && typeof w.diner === 'object') fixNum(w.diner, 'lv', 1);
      fixNum(w, 'farmLevel', 0);
      if (w.stats && typeof w.stats === 'object') fixNum(w.stats, 'gamble', 0);
      // 商店货架：price<=0 或 limit 非正整数 -> 删除该格（否则负数价买东西倒加钱、字符串limit无限购）
      if (w.shop && w.shop.stock && Array.isArray(w.shop.stock)){
        w.shop.stock = w.shop.stock.filter(s => {
          if (!s || typeof s !== 'object'){ FX82.diag.ecoFixed++; return false; }
          const price = Number(s.price), limit = Number(s.limit);
          if (!isFinite(price) || price <= 0 || !isFinite(limit) || limit < 1 ||
              String(s.limit).indexOf('.') >= 0){
            FX82.diag.ecoFixed++; return false;
          }
          return true;
        });
      }
      // 饭馆订单：qty<=0 -> 删除该单（否则 World.take 负数凭空加物品）；reward 负数 -> 0
      if (w.diner && w.diner.orders && Array.isArray(w.diner.orders)){
        w.diner.orders = w.diner.orders.filter(o => {
          if (!o || typeof o !== 'object'){ FX82.diag.ecoFixed++; return false; }
          const qty = Number(o.qty);
          if (!isFinite(qty) || qty < 1){ FX82.diag.ecoFixed++; return false; }
          const reward = Number(o.reward);
          if (!isFinite(reward) || reward < 0){ o.reward = 0; FX82.diag.ecoFixed++; }
          return true;
        });
      }
    } catch(e){ FX82.diag.errors++; }
  },
  patchMigrate(){
    try {
      if (typeof World === 'undefined' || typeof World.migrateWorld !== 'function' || World.migrateWorld._fx82Wrapped) return;
      const prev = World.migrateWorld;
      const wrapped = function(){
        const out = prev.apply(this, arguments);
        if (out && typeof out === 'object') FX82.clean(out);
        return out;
      };
      this.install(World, 'migrateWorld', wrapped, '_fx82Wrapped');
    } catch(e){ this.diag.errors++; }
  },
  init(){
    if (this._init) return this._init;
    this._init = true;
    this.patchMigrate();
    return this._init;
  }
};

if (typeof globalThis !== 'undefined') globalThis.FX82 = FX82;
try { FX82.init(); } catch(e){}
