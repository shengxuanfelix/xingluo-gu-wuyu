/* =========================================================
   world97.js —— FX9.7 农场体检门面（只读，零经济改动）
   FX84 的 FXDiag.all() 只给开发者用；玩家看不到"存档被整理过没有、
   现在状态好不好"。本层提供一个只读门面 FXHealth.summary()，
   聚合清洗层(FX82/FX96 等)的整理计数与各层错误数，
   给 ui97 的玩家可见体检卡供数。不改状态、不包装旧函数、不发货币。
   注意：不调 FXDiag.all()——它反射调用所有 diagnostics()，其中 FX29 会
   ensure()→rollDay() 推进行情，只读卡不能带这个副作用。
   ========================================================= */
'use strict';

const FXHealth = {
  diag: { calls:0, errors:0 },
  diagnostics(){ return Object.assign({}, this.diag); },
  contract(){
    return { layer:'fx97', versionless:true, wrappers:0, readOnly:true, noEconomy:true, noSpoiler:true };
  },
  /* 安全读取某模块的 diagnostics() */
  _d(name){
    try {
      if (typeof globalThis === 'undefined') return null;
      const o = globalThis[name];
      if (!o || typeof o.diagnostics !== 'function') return null;
      const d = o.diagnostics.call(o);
      return (d && typeof d === 'object') ? d : null;
    } catch(e){ return null; }
  },
  _sum(d, keys){
    let n = 0;
    if (!d) return 0;
    keys.forEach(k => { const v = Number(d[k]); if (isFinite(v) && v > 0) n += v; });
    return n;
  },
  /* 汇总：修复了几处 + 当前错误数 + 状态 */
  summary(){
    const out = { fixed:0, errors:0, status:'ok', modules:0 };
    try {
      this.diag.calls++;
      // 各清洗层的累计整理数
      out.fixed += this._sum(this._d('FX82'), ['skillsFixed','invFixed','numFixed','ecoFixed']);
      out.fixed += this._sum(this._d('FX96'), ['countersFixed','mapFixed','lvFixed']);
      out.fixed += this._sum(this._d('FX83'), ['cleaned']);
      out.fixed += this._sum(this._d('FX94'), ['cleaned']);
      out.fixed += this._sum(this._d('FX79'), ['doubleKeeps','conflictSkips']);
      /* 错误数只统计本卡涉及的清洗层（纯计数 diagnostics，无副作用）。
         不能调 FXDiag.all()/errorCount()：它反射调用所有模块的 diagnostics()，
         其中 FX29.diagnostics() 会 ensure() 进而 rollDay() 推进行情——
         ui97 每次渲染都调会把"只读卡"变成行情副作用，撑破 reg29 价格契约。 */
      ['FX82','FX96','FX83','FX94','FX79','FX97'].forEach(name => {
        const d = this._d(name);
        if (!d) return;
        out.modules++;
        const err = Number(d.errors);
        if (isFinite(err) && err > 0) out.errors += err;
      });
      const selfErr = Number((this.diag && this.diag.errors) || 0);
      out.status = (out.errors === 0 && selfErr === 0) ? 'ok' : 'attention';
    } catch(e){ this.diag.errors++; out.status = 'attention'; }
    return out;
  },
  init(){
    if (this._init) return this._init;
    this._init = true;
    return this._init;
  }
};

if (typeof globalThis !== 'undefined') globalThis.FXHealth = FXHealth;
try { FXHealth.init(); } catch(e){}
