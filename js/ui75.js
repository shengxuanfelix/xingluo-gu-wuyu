/* =========================================================
   ui75.js —— FX7.5 渲染签名去重（纯性能，不改任何业务逻辑）
   真热点：UI72.render 挂在 Hooks tick（每秒）+ afterRender，
   内容仅分钟级变化，却每秒全量 innerHTML 重建。
   本层包装 render：签名相同则跳过 prev（不写 DOM、计数 skipped）。
   ========================================================= */
'use strict';

const UI75 = {
  diag: { wraps:0, errors:0 },
  diagnostics(){ return Object.assign({}, this.diag); },

  inherit(dst, src){
    try { Object.keys(src).forEach(k => { if (k.indexOf('_fx') === 0) dst[k] = src[k]; }); } catch(e){}
    return dst;
  },

  /* 计算 UI72 面板的内容签名。倒计时按分钟取整，与 fmtMin 显示精度一致。 */
  sig(host){
    try {
      const items = (typeof FX72 !== 'undefined' && FX72.scan) ? FX72.scan() : [];
      let s = 'n' + items.length;
      for (let i = 0; i < items.length; i++){
        const it = items[i];
        s += '|' + it.key + ':' + (it.ready ? 'r' + (it.n||1) : 'w' + Math.ceil(it.left||0));
      }
      if (host) s += '|open' + (host.classList.contains('open') ? 1 : 0) + '|hot' + (host.classList.contains('hot') ? 1 : 0);
      return s;
    } catch(e){ if (typeof FX75 !== 'undefined') FX75.diag.errors++; return ''; }
  },

  patch72(){
    try {
      if (typeof UI72 === 'undefined' || typeof UI72.render !== 'function' || UI72.render._fx75Wrapped) return;
      const prev = UI72.render;
      const self = this;
      const wrapped = function(){
        try {
          const host = this.host ? this.host() : null;
          const sig = self.sig(host);
          if (sig && host && host.getAttribute('data-fx75sig') === sig){
            if (typeof FX75 !== 'undefined') FX75.diag.skipped72++;
            return; // 内容未变，跳过整次渲染（含 innerHTML 写入）
          }
          if (host && sig) host.setAttribute('data-fx75sig', sig);
          if (typeof FX75 !== 'undefined') FX75.diag.renders72++;
        } catch(e){ if (typeof FX75 !== 'undefined') FX75.diag.errors++; }
        return prev.apply(this, arguments);
      };
      wrapped._fx75Wrapped = true;
      this.inherit(wrapped, prev);
      UI72.render = wrapped;
      this.diag.wraps++;
    } catch(e){ this.diag.errors++; }
  },

  init(){
    if (this._init) return this._init;
    this._init = true;
    this.patch72();
    return this._init;
  }
};

if (typeof globalThis !== 'undefined') globalThis.UI75 = UI75;
try { UI75.init(); } catch(e){}
