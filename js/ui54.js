/* =========================================================
   ui54.js —— FX5.4 界面层
   回响手账卡片（只读展示 FX54.lines）+ 打开/合上动作。
   按钮 z: 前缀，包装继承 _fx* 标记。
   ========================================================= */
'use strict';

const UI54 = {
  F(){ return (typeof FX54 !== 'undefined') ? FX54 : null; },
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
      this.esc(id == null ? '' : id) + '">' + this.esc(label) + '</button>';
  },

  journalCard(){
    const F = this.F(); if (!F) return '';
    const f = F.ensure(); if (!f) return '';
    /* 未解锁时不显示，避免剧透谷底之后的东西 */
    let unlocked = false;
    try { const w = World.w(); unlocked = !!(w && w.fx53 && w.fx53.ring > 0); } catch(e){}
    if (!unlocked && !f.lines.length) return '';
    const last = f.lines.length ? f.lines[f.lines.length - 1] : null;
    const body = last
      ? '<div class="fx54-line">' + this.esc(this.txt('journalLine', { n:last.ring })) + '</div>' +
        '<div class="fx54-note">' + this.esc(last.note) + '</div>'
      : this.txt('journalEmpty');
    return '<div class="card fx54-card">' +
      '<div class="card-t">📖 ' + this.esc(this.txt('journalTitle')) + '</div>' +
      '<div class="fx54-body">' + body + '</div>' +
      '<div class="fx54-btns">' + this.btn('fx54Open', this.txt('journalOpen'), 'open') + '</div>' +
      '</div>';
  },

  sheetHTML(){
    const F = this.F(); if (!F) return '';
    const f = F.ensure(); if (!f) return '';
    const per = F.cfg('journalPerPage', 12);
    const lines = f.lines.slice().reverse();
    let html = '';
    if (!lines.length) html = '<div class="fx54-note">' + this.esc(this.txt('journalEmpty')) + '</div>';
    else lines.forEach((ln, i) => {
      const page = Math.floor((f.lines.length - 1 - i) / per) + 1;
      html += '<div class="fx54-entry">' +
        '<div class="fx54-entry-h">' + this.esc(this.txt('journalPage', { p:page })) + ' · ' +
          this.esc(this.txt('journalLine', { n:ln.ring })) + '</div>' +
        '<div class="fx54-note">' + this.esc(ln.note) + '</div></div>';
    });
    const full = f.lines.length >= per * F.cfg('journalPages', 5)
      ? '<div class="fx54-note">' + this.esc(this.txt('journalFull')) + '</div>' : '';
    return '<div class="fx54-sheet" id="fx54Sheet"><div class="fx54-panel">' +
      '<div class="fx54-ph">' + this.esc(this.txt('journalTitle')) + '</div>' +
      '<div class="fx54-scroll">' + full + html + '</div>' +
      '<div class="fx54-btns">' + this.btn('fx54Fold', this.txt('journalFold'), 'fold') + '</div>' +
      '</div></div>';
  },

  openSheet(){
    this.fold();
    try { const wrap = document.createElement('div'); wrap.innerHTML = this.sheetHTML().trim();
      if (wrap.firstChild) document.body.appendChild(wrap.firstChild); } catch(e){}
  },
  fold(){
    try { const old = document.getElementById('fx54Sheet'); if (old && old.parentNode) old.parentNode.removeChild(old); } catch(e){}
  },

  patchPrepare(){
    const A = (typeof UI22 !== 'undefined') ? UI22 : null;
    if (!A || typeof A.prepCard !== 'function' || A.prepCard._fx54Wrapped) return false;
    const self = this, prev = A.prepCard;
    const wrapped = function(){
      let base = '';
      try { base = String(prev.call(this)); } catch(e){ base = ''; }
      try { return base + self.journalCard(); } catch(e){ return base; }
    };
    this.keep(wrapped, prev);
    wrapped._fx54Wrapped = true;
    A.prepCard = wrapped;
    return true;
  },

  patchActions(){
    const U = this.U(); if (!U || !U.actions) return false;
    if (U.actions.fx54Open && U.actions.fx54Open._fx54Wrapped) return false;
    const self = this;
    U.actions.fx54Open = function(){ try { self.openSheet(); } catch(e){} };
    U.actions.fx54Fold = function(){ try { self.fold(); } catch(e){} };
    ['fx54Open','fx54Fold'].forEach(k => { if (U.actions[k]) U.actions[k]._fx54Wrapped = true; });
    return true;
  },

  init(){
    const r = {};
    ['patchPrepare','patchActions'].forEach(k => { try { r[k] = !!this[k](); } catch(e){ r[k] = false; } });
    this._init = r;
    return r;
  }
};

if (typeof globalThis !== 'undefined') globalThis.UI54 = UI54;
try {
  if (typeof document !== 'undefined'){
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => { try { UI54.init(); } catch(e){} });
    else UI54.init();
  } else { UI54.init(); }
} catch(e){}
