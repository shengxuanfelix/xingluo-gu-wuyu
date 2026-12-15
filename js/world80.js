/* =========================================================
   world80.js —— 导入路径今日统计归零修复
   不改版本号、不发货币、不动硬断言表，只包装全局 applyImport。
   Bug：load() 启动路径会按 statDate 跨日归零 pomoToday/focusMinToday，
        但 applyImport() 导入路径漏了这一步；seasonDay 兜底要等游戏日
        推进（1 游戏日 = 4 分钟真实时间），玩家导入昨天导出的存档后，
        「今日番茄/专注」会一直显示昨天的旧值，直到下一个游戏日。
   ========================================================= */
'use strict';

const FX80 = {
  diag: { importStatsFixed:0, noopSkips:0, wraps:0, errors:0 },
  diagnostics(){ return Object.assign({}, this.diag); },
  contract(){
    return { layer:'fx80', versionless:true, wrappers:1,
      importStatsReset:true, alignWithLoad:true };
  },
  inherit(dst, src){
    try { Object.keys(src).forEach(k => { if (k.indexOf('_fx') === 0) dst[k] = src[k]; }); } catch(e){}
    return dst;
  },
  install(dst, name, wrapped, marker){
    wrapped[marker] = true;
    wrapped._fx80Prev = dst[name];
    this.inherit(wrapped, dst[name]);
    dst[name] = wrapped;
    this.diag.wraps++;
  },
  /* 与 core.js:216-220 的 load() 口径完全一致 */
  resetTodayStats(){
    try {
      if (typeof state === 'undefined' || !state) return;
      const ts = (typeof todayStr === 'function') ? todayStr() : '';
      if (!ts) return;
      if (state.statDate !== ts){
        state.statDate = ts;
        state.pomoToday = 0;
        state.focusMinToday = 0;
        FX80.diag.importStatsFixed++;
        /* 导入内部已 save()，这里只安排一次延迟写盘，避免重入 */
        if (typeof saveSoon === 'function') saveSoon();
      } else {
        FX80.diag.noopSkips++;
      }
    } catch(e){ FX80.diag.errors++; }
  },
  patchImport(){
    try {
      if (typeof applyImport !== 'function' || applyImport._fx80Wrapped) return;
      const prev = applyImport;
      const wrapped = function(){
        const r = prev.apply(this, arguments);
        FX80.resetTodayStats();
        return r;
      };
      this.install(globalThis, 'applyImport', wrapped, '_fx80Wrapped');
    } catch(e){ this.diag.errors++; }
  },
  init(){
    if (this._init) return this._init;
    this._init = true;
    this.patchImport();
    return this._init;
  }
};

if (typeof globalThis !== 'undefined') globalThis.FX80 = FX80;
try { FX80.init(); } catch(e){}
