/* =========================================================
   ui76.js —— FX7.6 展示层修复
   1) 心情签：按真实节日名补节日句、补齐六种天气句（FX7.1 两处取不到值）
   2) 归来面板：空档时清掉 open/hot，避免下一次可收项被旧展开态直接摊开
   3) 农场页睡觉：newDay 时直接刷新牵引 UI，绕开 renderWorld 的非世界页早退
   ========================================================= */
'use strict';

const UI76 = {
  diag: { flavorFixes:0, panelResets:0, dayRefreshes:0, errors:0 },
  diagnostics(){ return Object.assign({}, this.diag); },
  inherit(dst, src){
    try { Object.keys(src).forEach(k => { if (k.indexOf('_fx') === 0) dst[k] = src[k]; }); } catch(e){}
    return dst;
  },

  /* 优先节日，其次天气；旧表能取到的句子继续沿用，取不到则保留 prev 的时段句 */
  flavor(){
    try {
      const F = (typeof DATA !== 'undefined' && DATA.FX76_FLAVOR) || {};
      const day = (typeof state !== 'undefined') ? (Number(state.day) || 1) : 1;
      if (typeof DATA !== 'undefined' && typeof DATA.festival === 'function'){
        const fest = DATA.festival(day);
        if (fest && (F.festival || {})[fest.name]) return F.festival[fest.name];
      }
      const wx = (typeof state !== 'undefined') ? state.weather : '';
      if ((F.weather || {})[wx]) return F.weather[wx];
      const old = (typeof DATA !== 'undefined' && DATA.FX71_FLAVOR && DATA.FX71_FLAVOR.weather) || {};
      if (old[wx]) return old[wx];
    } catch(e){ this.diag.errors++; }
    return '';
  },

  patchMood(){
    try {
      if (typeof UI71 === 'undefined' || typeof UI71.renderMood !== 'function' || UI71.renderMood._fx76Wrapped) return;
      const prev = UI71.renderMood;
      const wrapped = function(){
        const r = prev.apply(this, arguments);
        try {
          const host = document.querySelector('[data-extra="fx71-mood"]');
          if (!host) return r;
          const text = UI76.flavor();
          if (!text) return r;
          let span = host.querySelector('.fx71-flavor');
          if (!span){
            span = document.createElement('span');
            span.className = 'fx71-flavor';
            host.appendChild(span);
          }
          if (span.textContent !== text){
            span.textContent = text;
            UI76.diag.flavorFixes++;
          }
        } catch(e){ UI76.diag.errors++; }
        return r;
      };
      wrapped._fx76MoodWrapped = true;
      wrapped._fx76Prev = prev;
      this.inherit(wrapped, prev);
      UI71.renderMood = wrapped;
    } catch(e){ this.diag.errors++; }
  },

  patchPanel(){
    try {
      if (typeof UI72 === 'undefined' || typeof UI72.render !== 'function' || UI72.render._fx76Wrapped) return;
      const prev = UI72.render;
      const wrapped = function(){
        try {
          const host = (typeof UI72 !== 'undefined' && UI72.host) ? UI72.host() : null;
          const items = (typeof FX72 !== 'undefined' && FX72.scan) ? FX72.scan() : [];
          if (host && !items.length && (host.classList.contains('open') || host.classList.contains('hot') || host.innerHTML)){
            host.classList.remove('open');
            host.classList.remove('hot');
            // 让 ui75 的签名去重看到状态变化，必要时重写一次空态
            host.removeAttribute('data-fx75sig');
            UI76.diag.panelResets++;
          }
        } catch(e){ UI76.diag.errors++; }
        return prev.apply(this, arguments);
      };
      wrapped._fx76PanelWrapped = true;
      wrapped._fx76Prev = prev;
      this.inherit(wrapped, prev);
      UI72.render = wrapped;
    } catch(e){ this.diag.errors++; }
  },

  patchNewDay(){
    try {
      if (typeof Hooks === 'undefined' || !Hooks.on) return;
      Hooks.on('newDay', () => {
        try {
          // 世界页本来就会渲染；其它页的 renderWorld 会早退，需直接刷新牵引 UI
          if (typeof activeTab === 'function' && activeTab() === 'world') return;
          if (typeof UI71 === 'undefined' || typeof UI71.afterRender !== 'function') return;
          UI71.afterRender();
          this.diag.dayRefreshes++;
        } catch(e){ this.diag.errors++; }
      });
    } catch(e){ this.diag.errors++; }
  },

  init(){
    if (this._init) return this._init;
    this._init = true;
    this.patchMood();
    this.patchPanel();
    this.patchNewDay();
    return this._init;
  }
};

if (typeof globalThis !== 'undefined') globalThis.UI76 = UI76;
try { UI76.init(); } catch(e){}
