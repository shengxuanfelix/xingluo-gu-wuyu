/* =========================================================
   ui88.js —— FX8.8 足迹卡渲染去重（纯性能，零行为改动）
   UI83.afterRender 每次 renderWorld 都重写 host.innerHTML，
   内容没变也会丢弃正在交互的节点：展开清单滚动位置、按钮焦点全丢。
   本层包装 UI83.afterRender：用内容签名对比，签名不变则跳过重写，
   保留现有节点；展开/收起、足迹数变化、里程碑解锁都会改变签名，
   因此交互反馈不受影响。继承 prev 的 _fx* 标记，避免老回归红。
   ========================================================= */
'use strict';

const FX88UI = {
  diag: { skipped:0, renders:0, wraps:0, errors:0 },
  diagnostics(){ return Object.assign({}, this.diag); },
  contract(){
    return { layer:'fx88', versionless:true, wrappers:1, renderDedup:true, noEconomy:true };
  },
  inherit(dst, src){
    try { Object.keys(src).forEach(k => { if (k.indexOf('_fx') === 0) dst[k] = src[k]; }); } catch(e){}
    return dst;
  },
  install(dst, name, wrapped, marker){
    wrapped[marker] = true;
    wrapped._fx88Prev = dst[name];
    this.inherit(wrapped, dst[name]);
    dst[name] = wrapped;
    this.diag.wraps++;
  },
  /* 内容签名：足迹数量 + 展开态 + 里程碑数 + 各场景 day（双语：数量和内容都纳入） */
  sig(){
    try {
      const host = (typeof document !== 'undefined') ? document.querySelector('[data-extra="fx83-foot"]') : null;
      const open = host ? !!host._fx83Open : false;
      const seen = (typeof FX83 !== 'undefined' && FX83.seenCount) ? FX83.seenCount() : 0;
      const ms = (typeof FX83 !== 'undefined' && FX83.milestonesGot) ? FX83.milestonesGot().length : 0;
      const f = (typeof FX83 !== 'undefined' && FX83.foot) ? FX83.foot() : {};
      let days = '';
      Object.keys(f).forEach(k => {
        if (typeof FX83 !== 'undefined' && FX83.isScene && FX83.isScene(k)) days += k + ':' + (f[k] && f[k].day) + '|';
      });
      return open + '/' + seen + '/' + ms + '/' + days;
    } catch(e){ return null; }
  },
  patch(){
    try {
      if (typeof UI83 === 'undefined' || typeof UI83.afterRender !== 'function' || UI83.afterRender._fx88Wrapped) return;
      const prev = UI83.afterRender;
      const wrapped = function(){
        const s = FX88UI.sig();
        /* 签名一致且节点还在：内容没变，跳过重写，保留交互中的 DOM */
        if (s !== null && s === FX88UI._last && document.querySelector('[data-extra="fx83-foot"]')){
          FX88UI.diag.skipped++;
          return;
        }
        FX88UI.diag.renders++;
        const out = prev.apply(this, arguments);
        FX88UI._last = s;
        return out;
      };
      this.install(UI83, 'afterRender', wrapped, '_fx88Wrapped');
    } catch(e){ this.diag.errors++; }
  },
  init(){
    if (this._init) return this._init;
    this._init = true;
    this.patch();
    return this._init;
  }
};

if (typeof globalThis !== 'undefined') globalThis.FX88UI = FX88UI;
try { FX88UI.init(); } catch(e){}
