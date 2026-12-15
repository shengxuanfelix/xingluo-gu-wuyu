/* =========================================================
   world64.js —— FX6.4 边界状态与异常数据修复（规则层）
   1. 便签脏字段归一（NaN 显示）
   2. 待办反复勾选刷经验漏洞（每 id 只奖一次）
   3. 跨现实日专注统计不重置
   只包装全局函数与 Hooks 冷路径；不改旧文件、硬断言表。
   ========================================================= */
'use strict';

const FX64 = {
  D(){ return (typeof DATA !== 'undefined' && DATA) ? DATA : null; },
  num(v, d){ const n = Number(v); return isFinite(n) ? n : (d === undefined ? 0 : d); },
  keep(dst, src){
    if (!dst || !src) return dst;
    try { Object.keys(src).forEach(k => { if (k.indexOf('_fx') === 0) dst[k] = src[k]; }); } catch(e){}
    return dst;
  },
  wrapGlobal(name, fn){
    let prev = null;
    try { prev = (typeof globalThis !== 'undefined') ? globalThis[name] : null; } catch(e){}
    if (typeof prev !== 'function' || prev._fx64Wrapped) return false;
    const w = fn(prev);
    if (typeof w !== 'function') return false;
    this.keep(w, prev);
    w._fx64Wrapped = true;
    try { if (typeof globalThis !== 'undefined') globalThis[name] = w; return true; } catch(e){}
    try { eval(name + ' = w;'); return true; } catch(e){ return false; }
  },

  /* ---- 1. 便签字段归一：读档/导入后清洗，避免 NaN 显示 ---- */
  cleanNote(n){
    if (!n || typeof n !== 'object' || Array.isArray(n)) return null;
    const at = this.num(n.at, 0);
    n.at = (at > 0 && isFinite(at)) ? Math.floor(at) : Date.now();
    if (typeof n.title !== 'string') n.title = '';
    if (typeof n.body !== 'string') n.body = '';
    n.title = n.title.slice(0, 30);
    n.body = n.body.slice(0, 600);
    n.pinned = !!n.pinned;
    return n;
  },
  patchSanitize(){
    return this.wrapGlobal('sanitizeLoadedState', function(prev){
      return function(s){
        const out = prev.apply(this, arguments);
        try {
          if (state && Array.isArray(state.notes)){
            state.notes = state.notes.map(function(n){ return FX64.cleanNote(n); })
              .filter(function(n){ return !!n; });
          }
        } catch(e){}
        return out;
      };
    });
  },

  /* ---- 2. 待办奖励只发一次 ----
     旧函数：勾选 +8 金币 +3 经验；取消 -8 金币但不退经验 → 反复勾选刷经验。
     包装：todo 上记 rewarded，取消时回滚经验；已领过的再次勾选只补金币不重复给经验。 */
  patchToggleTodo(){
    return this.wrapGlobal('toggleTodo', function(prev){
      return function(id){
        let t = null;
        try { t = state && Array.isArray(state.todos) ? state.todos.find(x => x && x.id === id) : null; } catch(e){}
        if (!t) return prev.apply(this, arguments);
        const wasDone = !!t.done;
        const rewarded = !!t.rewarded;
        if (!wasDone && rewarded){
          /* 已领过奖的重新勾选：手动补金币与记录，跳过会重复给经验的原函数。 */
          try {
            t.done = true;
            state.coins = Math.max(0, (state.coins | 0) + 8);
            if (!Array.isArray(state.doneLog)) state.doneLog = [];
            if (!state.doneLog.some(x => x && x.id === t.id)){
              state.doneLog.unshift({ id:t.id, text:t.text, at:Date.now(),
                dayKey:(typeof dayKeyNow === 'function') ? dayKeyNow() : '' });
              state.doneLog = state.doneLog.slice(0, 80);
            }
            if (typeof Sound !== 'undefined' && Sound.play) Sound.play('coin');
            if (typeof toast === 'function') toast('✅ 完成一件 · +8 金币');
            if (typeof renderTodos === 'function') renderTodos();
            if (typeof renderHUD === 'function') renderHUD();
            if (typeof saveSoon === 'function') saveSoon();
          } catch(e){ return prev.apply(this, arguments); }
          return true;
        }
        const r = prev.apply(this, arguments);
        try {
          if (!wasDone && t.done && !rewarded){ t.rewarded = true; }
          else if (wasDone && !t.done && rewarded){
            /* 取消勾选：原函数已退金币，这里回滚经验，保留 rewarded 作为已领凭据。 */
            if (typeof addExp === 'function'){
              /* addExp 只加不减，直接改 exp 并校验等级下限由 renderHUD 处理。 */
              state.exp = Math.max(0, (state.exp | 0) - 3);
            }
          }
        } catch(e){}
        return r;
      };
    });
  },

  /* ---- 3. 跨现实日统计重置 ---- */
  patchDayStats(){
    try {
      if (typeof Hooks === 'undefined' || !Hooks || typeof Hooks.on !== 'function') return false;
      const self = this;
      Hooks.on('newDay', function(){
        try {
          if (typeof state === 'undefined' || !state) return;
          const ts = (typeof todayStr === 'function') ? todayStr() : '';
          if (!ts) return;
          if (state.statDate !== ts){
            state.statDate = ts;
            state.pomoToday = 0;
            state.focusMinToday = 0;
          }
        } catch(e){}
      });
      return true;
    } catch(e){ return false; }
  },

  init(){
    if (this._init) return this._init;
    const r = {};
    try { r.sanitize = !!this.patchSanitize(); } catch(e){ r.sanitize = false; }
    try { r.todo = !!this.patchToggleTodo(); } catch(e){ r.todo = false; }
    try { r.stats = !!this.patchDayStats(); } catch(e){ r.stats = false; }
    this._init = r;
    return r;
  }
};

if (typeof globalThis !== 'undefined') globalThis.FX64 = FX64;
try { FX64.init(); } catch(e){}
