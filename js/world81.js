/* =========================================================
   world81.js —— 歌姬脏档清洗（divas[id] 非对象时重建）
   不改版本号、不发货币、不动硬断言表，只包装 World.migrateWorld。
   Bug：sanitize -> migrateWorld 不清洗 state.world.divas[id]。
        若某项被写成字符串/数字/布尔（手改档、坏档、旧版残留），
        Diva.rec() 里 `r.events=[]` 会在原始值上抛 TypeError，
        导致 hearts/status/checkEvent/pendingEvent 全部崩溃，剧院瘫痪。
   ========================================================= */
'use strict';

const FX81 = {
  diag: { sanitized:0, wraps:0, errors:0 },
  diagnostics(){ return Object.assign({}, this.diag); },
  contract(){
    return { layer:'fx81', versionless:true, wrappers:1,
      divaShapeSafe:true, migrateSanitize:true };
  },
  inherit(dst, src){
    try { Object.keys(src).forEach(k => { if (k.indexOf('_fx') === 0) dst[k] = src[k]; }); } catch(e){}
    return dst;
  },
  install(dst, name, wrapped, marker){
    wrapped[marker] = true;
    wrapped._fx81Prev = dst[name];
    this.inherit(wrapped, dst[name]);
    dst[name] = wrapped;
    this.diag.wraps++;
  },
  /* 只重建「非对象 / 数组」的条目；合法对象原样保留，绝不覆盖玩家进度 */
  clean(w){
    try {
      if (!w || typeof w !== 'object') return;
      if (!w.divas || typeof w.divas !== 'object' || Array.isArray(w.divas)){
        w.divas = {};
        return;
      }
      Object.keys(w.divas).forEach(id => {
        const r = w.divas[id];
        if (!r || typeof r !== 'object' || Array.isArray(r)){
          w.divas[id] = {
            hearts:0, events:[], pending:null, confessed:false,
            lastListenDay:'', lastChatDay:'', lastGiftDay:'', lastDateDay:'',
            listenCount:0, chatCount:0, songs:{}, marriedDay:0, lastSay:'',
            meetDay:(typeof state !== 'undefined' && state) ? state.day : 1
          };
          FX81.diag.sanitized++;
        }
      });
    } catch(e){ FX81.diag.errors++; }
  },
  patchMigrate(){
    try {
      if (typeof World === 'undefined' || typeof World.migrateWorld !== 'function' || World.migrateWorld._fx81Wrapped) return;
      const prev = World.migrateWorld;
      const wrapped = function(){
        const out = prev.apply(this, arguments);
        if (out && typeof out === 'object') FX81.clean(out);
        return out;
      };
      this.install(World, 'migrateWorld', wrapped, '_fx81Wrapped');
    } catch(e){ this.diag.errors++; }
  },
  init(){
    if (this._init) return this._init;
    this._init = true;
    this.patchMigrate();
    return this._init;
  }
};

if (typeof globalThis !== 'undefined') globalThis.FX81 = FX81;
try { FX81.init(); } catch(e){}
