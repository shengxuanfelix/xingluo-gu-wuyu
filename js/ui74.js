/* =========================================================
   ui74.js —— FX7.4 交互修复与重心呈现
   1) 修 FX72「去收」：仅对来自 fx72-panel 的 switchScene 补切 world tab + force 重绘
   2) 修伴侣模式下方 UI 消失：打开时给 #page-focus 加滚动标记（样式在 style74）
   3) 重心呈现：彩蛋恋人用七海立绘，剧院歌姬用 SVG 头像，山谷恋人用 emoji
   ========================================================= */
'use strict';

const UI74 = {
  diag: { goFixes:0, avatarDraws:0, scrollFixes:0, errors:0 },
  diagnostics(){ return Object.assign({}, this.diag); },

  /* 包装必须继承 prev 的 _fx* 标记，否则破坏历史层的包装断言 */
  inherit(dst, src){
    try {
      Object.keys(src).forEach(k => { if (k.indexOf('_fx') === 0) dst[k] = src[k]; });
    } catch(e){}
    return dst;
  },

  esc(s){
    try { if (typeof UI !== 'undefined' && typeof UI.esc === 'function') return UI.esc(s); } catch(e){}
    return String(s == null ? '' : s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  },

  /* 1) 修去收：包装 UI.action。只处理从 FX72 面板发出的 switchScene */
  patchGo(){
    try {
      if (typeof UI === 'undefined' || typeof UI.action !== 'function' || UI.action._fx74GoWrapped) return;
      const prev = UI.action;
      const wrapped = function(act, id, id2, el){
        const fromFx72 = !!(el && el.closest && el.closest('[data-extra="fx72-panel"]'));
        const r = prev.apply(this, arguments);
        if (act === 'switchScene' && fromFx72){
          try {
            const tab = document.querySelector('.tab[data-tab="world"]');
            if (tab && !tab.classList.contains('active')) tab.click();
            this._resetScroll = true;
            this.renderWorld(true);
            UI74.diag.goFixes++;
          } catch(e){ UI74.diag.errors++; }
        }
        return r;
      };
      wrapped._fx74GoWrapped = true;
      wrapped._fx74GoPrev = prev;
      this.inherit(wrapped, prev);
      UI.action = wrapped;
    } catch(e){ this.diag.errors++; }
  },

  /* 2) 重心呈现：包装 UI73.avatarHTML，彩蛋用七海立绘 */
  patchAvatar(){
    try {
      if (typeof UI73 === 'undefined' || typeof UI73.avatarHTML !== 'function' || UI73.avatarHTML._fx74AvatarWrapped) return;
      const prev = UI73.avatarHTML;
      const wrapped = function(p){
        if (p && p.kind === 'egg'){
          UI74.diag.avatarDraws++;
          const shy = (p.hearts >= 4) ? '_shy' : '';
          const src = 'assets/portraits/chiaki' + shy + '_face.png';
          return '<span class="fx73-emoji fx74-egg" style="--c:' + UI74.esc(p.color || '#E7A6B8') + '">' +
            '<img class="fx74-egg-img" src="' + src + '" alt="' + UI74.esc(p.name || '七海千秋') + '" /></span>';
        }
        return prev.apply(this, arguments);
      };
      wrapped._fx74AvatarWrapped = true;
      wrapped._fx74AvatarPrev = prev;
      this.inherit(wrapped, prev);
      UI73.avatarHTML = wrapped;
    } catch(e){ this.diag.errors++; }
  },

  /* 3) 修下方 UI 消失：伴侣舞台打开时给 #page-focus 加可滚动标记 */
  patchScroll(){
    try {
      if (typeof UI73 === 'undefined' || typeof UI73.render !== 'function' || UI73.render._fx74ScrollWrapped) return;
      const prev = UI73.render;
      const wrapped = function(){
        const r = prev.apply(this, arguments);
        try {
          const page = document.getElementById('page-focus');
          if (page && typeof FX73 !== 'undefined'){
            const on = FX73.isOn();
            if (on && !page.classList.contains('fx74-mate-open')){
              page.classList.add('fx74-mate-open');
              UI74.diag.scrollFixes++;
            } else if (!on && page.classList.contains('fx74-mate-open')){
              page.classList.remove('fx74-mate-open');
            }
          }
        } catch(e){ UI74.diag.errors++; }
        return r;
      };
      wrapped._fx74ScrollWrapped = true;
      wrapped._fx74ScrollPrev = prev;
      this.inherit(wrapped, prev);
      UI73.render = wrapped;
    } catch(e){ this.diag.errors++; }
  },

  init(){
    if (this._init) return this._init;
    this._init = true;
    this.patchGo();
    this.patchAvatar();
    this.patchScroll();
    /* UI73 自身已在 tab/tick/loaded 里调 render，包装会在每次调用后同步滚动标记 */
    return this._init;
  }
};

if (typeof globalThis !== 'undefined') globalThis.UI74 = UI74;
try { UI74.init(); } catch(e){}
