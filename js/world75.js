/* =========================================================
   world75.js —— FX7.5 渲染去重诊断（纯计数，零规则改动）
   统计被签名去重拦下的无效渲染次数，供回归与体检观测。
   ========================================================= */
'use strict';

const FX75 = {
  diag: { skipped72:0, renders72:0, errors:0 },
  diagnostics(){ return Object.assign({}, this.diag); },
  reset(){ this.diag.skipped72=0; this.diag.renders72=0; this.diag.errors=0; },
  init(){ if (this._init) return this._init; this._init = true; return this._init; }
};

if (typeof globalThis !== 'undefined') globalThis.FX75 = FX75;
try { FX75.init(); } catch(e){}
