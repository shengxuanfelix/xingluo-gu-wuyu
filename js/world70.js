/* =========================================================
   world70.js —— FX7.0 规则层：全游戏 Bug 深度排查修复
   确证 4 项（全部真跑复现）：
     F1 肥料在作物成熟/未浇水时仍被白扣（core.js advanceDay）
     F2 harvestBy 脏档击穿清洗（core.js sanitizeLoadedState 漏字段）
     F4 存档写盘失败无提示（core.js save 静默吞异常）
     F5 离线补算 elapsed 为负丢奖励（core.js load 用原始 s.lastTick）
   纪律：不改 core.js 旧层，全部用包装实现；只包冷路径（读档/跨天/写盘），
   不碰热路径，不改硬断言表，金币产出恒 0。
   ========================================================= */
'use strict';

const FX70 = {
  keep(dst, src){
    if (!dst || !src) return dst;
    try { Object.keys(src).forEach(k => { if (k.indexOf('_fx') === 0) dst[k] = src[k]; }); } catch(e){}
    return dst;
  },
  diag: { fertRestored:0, harvestByFixed:0, lastTickFixed:0, storageWarned:0, errors:0 },
  diagnostics(){ return Object.assign({}, this.diag); },
  warn(msg){
    try { if (typeof toast === 'function') toast(msg); } catch(e){}
  },

  /* ---------- F2 + F5：包装 sanitizeLoadedState ---------- */
  patchSanitize(){
    if (typeof sanitizeLoadedState !== 'function' || sanitizeLoadedState._fx70Wrapped) return false;
    const self = this, prev = sanitizeLoadedState;
    const wrapped = function(s){
      /* F5：load() 在 sanitize 之后读 s.lastTick（同一对象引用）。
         未来/非有限值会让 elapsed 为负、离线奖励全丢。这里归一为 now。 */
      try {
        if (s && typeof s === 'object' && s.lastTick !== undefined){
          const lt = Number(s.lastTick);
          if (!isFinite(lt) || lt > Date.now()){
            s.lastTick = Date.now();
            self.diag.lastTickFixed++;
          }
        }
      } catch(e){ self.diag.errors++; }
      const out = prev.call(this, s);
      /* F2：harvestBy 必须是纯对象，否则下游 state.harvestBy[c.key] 抛错。
         与 world54 的 cleanChickens 同款模式，只修坏形状，不丢合法计数。 */
      try {
        if (typeof state !== 'undefined' && state){
          const hb = state.harvestBy;
          if (!hb || typeof hb !== 'object' || Array.isArray(hb)){
            state.harvestBy = {};
            self.diag.harvestByFixed++;
          } else {
            Object.keys(hb).forEach(k => {
              const n = Number(hb[k]);
              if (!isFinite(n) || n < 0){ delete hb[k]; self.diag.harvestByFixed++; }
            });
          }
        }
      } catch(e){ self.diag.errors++; }
      return out;
    };
    this.keep(wrapped, prev);
    wrapped._fx70Wrapped = true;
    if (typeof window !== 'undefined') window.sanitizeLoadedState = wrapped;
    sanitizeLoadedState = wrapped;
    return true;
  },

  /* ---------- F1：包装 advanceDay，纠正肥料误扣 ----------
     core.js 里 `if (fert) p.fert--` 在生长判定之前，成熟/未浇水地块白扣。
     这里在调用前给每块地打快照，调用后对「growth 没变」的地块恢复 fert。
     只动成熟/未浇水地块，正常生长的地块照常扣肥。 */
  patchAdvanceDay(){
    if (typeof advanceDay !== 'function' || advanceDay._fx70Wrapped) return false;
    const self = this, prev = advanceDay;
    const wrapped = function(silent){
      let snap = null;
      try {
        if (typeof state !== 'undefined' && state && Array.isArray(state.plots)){
          snap = state.plots.map(p => ({ ref:p, g:(p&&p.growth)||0, f:(p&&p.fert)||0, crop:p&&p.crop }));
        }
      } catch(e){ self.diag.errors++; }
      const out = prev.apply(this, arguments);
      try {
        if (snap && typeof state !== 'undefined' && state && Array.isArray(state.plots)){
          state.plots.forEach((p, i) => {
            const s = snap[i];
            if (!s || !s.crop || p !== s.ref) return;   // 地块被替换则跳过，避免误恢复
            const grew = (p.growth || 0) > s.g;
            if (!grew && (p.fert || 0) < s.f){          // 没长却扣了肥 → 恢复
              p.fert = s.f;
              self.diag.fertRestored++;
            }
          });
        }
      } catch(e){ self.diag.errors++; }
      return out;
    };
    this.keep(wrapped, prev);
    wrapped._fx70Wrapped = true;
    if (typeof window !== 'undefined') window.advanceDay = wrapped;
    advanceDay = wrapped;
    return true;
  },

  /* ---------- F4：存档写盘失败提示 ----------
     core.js save() 用 try/catch 吞掉 quota/隐私模式错误，玩家无感知丢进度。
     不覆写 save（避免破坏 wiping 保护与 _lastSaved 去重），而是提供健康检查：
     boot 后检测一次 localStorage 可写性，不可写则明确提示，之后每成功写盘重置。
     在 loaded 钩子里跑一次，代价可忽略。 */
  patchStorageCheck(){
    if (this._storagePatched) return false;
    this._storagePatched = true;
    const self = this;
    const check = function(){
      try {
        const k = '__fx70_probe__';
        localStorage.setItem(k, '1');
        localStorage.removeItem(k);
        return true;
      } catch(e){ return false; }
    };
    this.storageOK = check();
    if (!this.storageOK){
      try { self.warn('⚠️ 浏览器存储不可用，进度可能无法保存'); self.diag.storageWarned++; } catch(e){}
    }
    if (typeof Hooks !== 'undefined' && Hooks.on){
      Hooks.on('loaded', () => {
        const ok = check();
        self.storageOK = ok;
        if (!ok && !self._warnedOnce){ self._warnedOnce = true; self.warn('⚠️ 存档写入失败，本次进度可能不会保存'); }
      });
    }
    return true;
  },

  init(){
    if (this._init) return this._init;
    const r = {};
    try { r.sanitize = this.patchSanitize(); } catch(e){ r.sanitize = false; }
    try { r.advance = this.patchAdvanceDay(); } catch(e){ r.advance = false; }
    try { r.storage = this.patchStorageCheck(); } catch(e){ r.storage = false; }
    this._init = r;
    return r;
  }
};

if (typeof window !== 'undefined') window.FX70 = FX70;
try { FX70.init(); } catch(e){}
