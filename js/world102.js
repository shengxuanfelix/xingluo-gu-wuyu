/* =========================================================
   world102.js —— FX10.2 增益元素脏档清洗（buffs[]）
   老猎体检探针 _probe_hunt3.js 证红（走真实 applyImport 路径）：
     H6 buffs=[null] 导入后原样保留 ->
       Season.buffVal() 抛 TypeError(reading 'kind')，
       Game.shiftTime() 抛 TypeError(reading 'until')（离线补偿全瘫）；
       console 出现 [hook:hud]/[hook:render] 各 2 条 error —— 每次 HUD/渲染都崩。
       合法档对照 buffVal=0.05 / shift=ok。
   根因：migrateWorld 对 buffs 只做 Array.isArray，元素完全不校验，
        玩法侧 Season.buffVal/Game.shiftTime 无条件信任 b.kind/b.until/b.val。
   本层包装 migrateWorld，继承全部 _fx* 标记（含 FX96/101），只清洗脏元素。
   合法 buff 原样保留（含已过期 until < now 的，由玩法侧 filter 自然淘汰）；
   零经济规则改动、不 push 硬断言表、不动玩法逻辑。
   ========================================================= */
'use strict';

const FX102 = {
  diag: { buffFixed:0, wraps:0, errors:0 },
  diagnostics(){ return Object.assign({}, this.diag); },
  contract(){
    return { layer:'fx102', versionless:true, wrappers:1, noEconomy:true,
      buffShape:true, migrateSanitize:true };
  },
  W(){ try { return (typeof World !== 'undefined' && World && World.w) ? World.w() : null; } catch(e){ return null; } },
  inherit(dst, src){
    try { Object.keys(src).forEach(k => { if (k.indexOf('_fx') === 0) dst[k] = src[k]; }); } catch(e){}
    return dst;
  },
  install(dst, name, wrapped, marker){
    wrapped[marker] = true;
    wrapped._fx102Prev = dst[name];
    this.inherit(wrapped, dst[name]);
    dst[name] = wrapped;
    this.diag.wraps++;
  },
  /* buff 元素必须是结构完整的增益对象：
       kind 非空字符串、val 有限数、until 有限数（时间戳）。
     脏元素删除（等同没有该增益）；合法元素（含 val 为负的减益、已过期的）原样保留。
     数字串数值归一为 number，避免 val 参与 reduce 时拼接。 */
  cleanBuffs(w){
    try {
      if (!w || typeof w !== 'object') return;
      if (!Array.isArray(w.buffs)){ w.buffs = []; this.diag.buffFixed++; return; }
      w.buffs = w.buffs.filter(b => {
        if (!b || typeof b !== 'object' || Array.isArray(b)){ this.diag.buffFixed++; return false; }
        if (typeof b.kind !== 'string' || !b.kind){ this.diag.buffFixed++; return false; }
        const val = Number(b.val), until = Number(b.until);
        if (b.val === null || b.val === '' || b.val === undefined || !isFinite(val)){
          this.diag.buffFixed++; return false;
        }
        if (b.until === null || b.until === '' || b.until === undefined || !isFinite(until)){
          this.diag.buffFixed++; return false;
        }
        // 数字串归一为 number（玩法侧 reduce 与 until 比较都要求 number）
        if (typeof b.val !== 'number') b.val = val;
        if (typeof b.until !== 'number') b.until = until;
        if (typeof b.name !== 'string') b.name = '';
        return true;
      });
    } catch(e){ this.diag.errors++; }
  },
  clean(w){ if (!w || typeof w !== 'object') return; this.cleanBuffs(w); },
  patchMigrate(){
    try {
      if (typeof World === 'undefined' || typeof World.migrateWorld !== 'function' || World.migrateWorld._fx102Wrapped) return;
      const prev = World.migrateWorld;
      const wrapped = function(){
        const out = prev.apply(this, arguments);
        if (out && typeof out === 'object') FX102.clean(out);
        return out;
      };
      this.install(World, 'migrateWorld', wrapped, '_fx102Wrapped');
    } catch(e){ this.diag.errors++; }
  },
  init(){
    if (this._init) return this._init;
    this._init = true;
    this.patchMigrate();
    return this._init;
  }
};

if (typeof globalThis !== 'undefined') globalThis.FX102 = FX102;
try { FX102.init(); } catch(e){}
