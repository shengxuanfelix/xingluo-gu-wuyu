/* =========================================================
   world84.js —— FX8.4 诊断聚合门面（可维护性，纯只读）
   35 个模块各自有 diagnostics()，体检/排障要逐个调用。
   本层只新增一个只读门面 FXDiag.all()，反射收集所有挂在全局的
   diagnostics()，一次得到全体错误计数与异常模块清单。
   不包装任何旧函数、不改状态、不发货币、不动硬断言表。
   ========================================================= */
'use strict';

const FXDiag = {
  diag: { calls:0, modules:0, errors:0 },
  diagnostics(){ return Object.assign({}, this.diag); },
  contract(){
    return { layer:'fx84', versionless:true, wrappers:0, readOnly:true, aggregate:true };
  },
  /* 收集 globalThis 上所有对象名 -> diagnostics() 结果 */
  all(){
    const out = { modules:{}, totalErrors:0, failed:[], count:0 };
    try {
      this.diag.calls++;
      const names = Object.getOwnPropertyNames(typeof globalThis !== 'undefined' ? globalThis : {});
      names.forEach(name => {
        let obj;
        try { obj = globalThis[name]; } catch(e){ return; }
        if (!obj || (typeof obj !== 'object' && typeof obj !== 'function')) return;
        let fn;
        try { fn = obj.diagnostics; } catch(e){ return; }
        if (typeof fn !== 'function') return;
        try {
          const d = fn.call(obj);
          out.modules[name] = d;
          out.count++;
          const err = (d && typeof d === 'object' && typeof d.errors === 'number') ? d.errors : 0;
          out.totalErrors += err;
        } catch(e){
          out.failed.push(name + ':' + String(e).slice(0,60));
        }
      });
      this.diag.modules = out.count;
      this.diag.errors = out.failed.length;
    } catch(e){ this.diag.errors++; out.failed.push('FXDiag:' + String(e).slice(0,60)); }
    return out;
  },
  /* 只要错误总数，体检脚本用 */
  errorCount(){
    const a = this.all();
    return a.totalErrors + a.failed.length;
  },
  init(){
    if (this._init) return this._init;
    this._init = true;
    return this._init;
  }
};

if (typeof globalThis !== 'undefined') globalThis.FXDiag = FXDiag;
try { FXDiag.init(); } catch(e){}
