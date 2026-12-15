/* =========================================================
   ui55.js —— FX5.5 界面层
   准备页「常客来信」独立卡片，与 FX5.4 回响手账卡并排、不合并。
   只展示 FX55.letter()；点开在卡内展开，不弹窗。
   走 UI22.prepCard 尾部追加，keep() 继承 _fx* 标记；按钮 data-id 一律 z: 前缀。
   ========================================================= */
'use strict';

const UI55 = {
  F(){ return (typeof FX55 !== 'undefined') ? FX55 : null; },
  U(){ return (typeof UI !== 'undefined' && UI) ? UI : null; },
  txt(k, vars){ const F = this.F(); return F ? F.txt(k, vars) : ''; },
  esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, c =>
    ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c])); },
  keep(dst, src){
    if (!dst || !src) return dst;
    try { Object.keys(src).forEach(k => { if (k.indexOf('_fx') === 0) dst[k] = src[k]; }); } catch(e){}
    return dst;
  },
  btn(act, label, id){
    return '<button class="btn-s" data-act="' + this.esc(act) + '" data-id="z:' +
      this.esc(id) + '">' + this.esc(label) + '</button>';
  },

  letterCard(){
    const F = this.F(); if (!F) return '';
    const L = F.letter(); if (!L) return '';
    return '<div class="card fx55-card" id="fx55Card">' +
      '<div class="card-t">✉️ ' + this.esc(this.txt('cardTitle')) + '</div>' +
      '<div class="fx55-tease">' + this.esc(this.txt('cardTease')) + '</div>' +
      '<div class="fx55-detail">' +
        '<div class="fx55-day">' + this.esc(this.txt('dayLine', { n:L.day })) + '</div>' +
        '<div class="fx55-title">' + this.esc(L.title) + '</div>' +
        '<div class="fx55-body">' + this.esc(L.body) + '</div>' +
      '</div>' +
      '<div class="fx55-btns fx55-act-open">' + this.btn('fx55Open', this.txt('open'), 'open') + '</div>' +
      '<div class="fx55-btns fx55-act-fold">' + this.btn('fx55Fold', this.txt('fold'), 'fold') + '</div>' +
      '</div>';
  },

  open(){
    const card = (typeof document !== 'undefined') ? document.getElementById('fx55Card') : null;
    if (card) card.classList.add('fx55-open');
    try { const F = this.F(); if (F) F.markRead(); } catch(e){}
    return true;
  },
  fold(){
    const card = (typeof document !== 'undefined') ? document.getElementById('fx55Card') : null;
    if (card) card.classList.remove('fx55-open');
    return true;
  },

  /* 独立追加在 FX54 手账卡之后，两张卡各自成立，互不读写。 */
  patchPrepare(){
    const A = (typeof UI22 !== 'undefined') ? UI22 : null;
    if (!A || typeof A.prepCard !== 'function' || A.prepCard._fx55Wrapped) return false;
    const self = this, prev = A.prepCard;
    const wrapped = function(){
      let base = '';
      try { base = String(prev.call(this)); } catch(e){ base = ''; }
      try { return base + self.letterCard(); } catch(e){ return base; }
    };
    this.keep(wrapped, prev);
    wrapped._fx55Wrapped = true;
    A.prepCard = wrapped;
    return true;
  },

  patchActions(){
    const U = this.U(); if (!U) return false;
    if (!U.actions || typeof U.actions !== 'object') U.actions = {};
    if (U.actions.fx55Open && U.actions.fx55Open._fx55Wrapped) return false;
    const self = this;
    U.actions.fx55Open = function(id){
      if (String(id || '').replace(/^z:/, '') !== 'open') return;
      try { self.open(); } catch(e){}
    };
    U.actions.fx55Fold = function(id){
      if (String(id || '').replace(/^z:/, '') !== 'fold') return;
      try { self.fold(); } catch(e){}
    };
    ['fx55Open','fx55Fold'].forEach(k => { if (U.actions[k]) U.actions[k]._fx55Wrapped = true; });
    return true;
  },

  init(){
    if (this._init) return this._init;
    const r = {};
    try { r.prepare = !!this.patchPrepare(); } catch(e){ r.prepare = false; }
    try { r.actions = !!this.patchActions(); } catch(e){ r.actions = false; }
    this._init = r;
    return r;
  }
};

if (typeof globalThis !== 'undefined') globalThis.UI55 = UI55;
try {
  if (typeof document !== 'undefined'){
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => { try { UI55.init(); } catch(e){} });
    else UI55.init();
  } else UI55.init();
} catch(e){}
