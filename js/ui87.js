/* =========================================================
   ui87.js —— FX8.7 伴侣舞台关态渲染去重（纯性能，零行为改动）
   ui73.render 挂在每秒 tick 上；伴侣模式关闭时它每次都写
   classList.add('hidden') + innerHTML='' + data-sig=''，
   全是无效写入。本层包装 UI73.render：关态且已收起时跳过 prev。
   必须继承 prev 的 _fx* 标记，避免老回归红。
   ========================================================= */
'use strict';

const FX87UI = {
  diag: { skipped:0, calls:0, wraps:0, errors:0 },
  diagnostics(){ return Object.assign({}, this.diag); },
  contract(){
    return { layer:'fx87', versionless:true, wrappers:1, renderDedup:true, noEconomy:true };
  },
  inherit(dst, src){
    try { Object.keys(src).forEach(k => { if (k.indexOf('_fx') === 0) dst[k] = src[k]; }); } catch(e){}
    return dst;
  },
  install(dst, name, wrapped, marker){
    wrapped[marker] = true;
    wrapped._fx87Prev = dst[name];
    this.inherit(wrapped, dst[name]);
    dst[name] = wrapped;
    this.diag.wraps++;
  },
  /* 关态判定：伴侣模式未开，且舞台已经是 hidden + 空 + data-sig 空 */
  isIdleCollapsed(){
    try {
      if (typeof FX73 === 'undefined' || typeof FX73.isOn !== 'function' || FX73.isOn()) return false;
      if (typeof document === 'undefined') return false;
      const stage = document.querySelector('[data-extra="fx73-stage"]');
      if (!stage) return false;
      return stage.classList.contains('hidden') &&
        stage.innerHTML === '' &&
        (stage.getAttribute('data-sig') === '' || stage.getAttribute('data-sig') === null);
    } catch(e){ return false; }
  },
  patchRender(){
    try {
      if (typeof UI73 === 'undefined' || typeof UI73.render !== 'function' || UI73.render._fx87Wrapped) return;
      const prev = UI73.render;
      const wrapped = function(){
        FX87UI.diag.calls++;
        if (FX87UI.isIdleCollapsed()){
          FX87UI.diag.skipped++;
          return;                       // 关态且已收起，无需重复写 DOM
        }
        return prev.apply(this, arguments);
      };
      this.install(UI73, 'render', wrapped, '_fx87Wrapped');
    } catch(e){ this.diag.errors++; }
  },
  init(){
    if (this._init) return this._init;
    this._init = true;
    this.patchRender();
    return this._init;
  }
};

if (typeof globalThis !== 'undefined') globalThis.FX87UI = FX87UI;
try { FX87UI.init(); } catch(e){}
