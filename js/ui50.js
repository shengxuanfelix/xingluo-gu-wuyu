/* =========================================================
   ui50.js —— FX5.0 界面层
   两处只读卡片 + 一个回响浮层，按钮一律 z: 前缀避开摆放系统。
   ========================================================= */
'use strict';

const UI50 = {
  F(){ return (typeof FX50 !== 'undefined') ? FX50 : null; },
  D(){ return (typeof DATA !== 'undefined' && DATA) ? DATA : null; },
  U(){ return (typeof UI !== 'undefined' && UI) ? UI : null; },
  txt(k, d){ const F = this.F(); return F ? F.txt(k, d) : (d || ''); },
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

  noticesHTML(){
    const F = this.F(); if (!F) return '';
    const s = F.ensure(); if (!s || !s.notices.length) return '';
    const list = s.notices.slice(-2).map(x => '<div class="fx50-notice">' + this.esc(x) + '</div>').join('');
    s.notices = [];
    return list;
  },

  noteCard(){
    const F = this.F(); if (!F) return '';
    let line = '';
    try { line = F.noteText(); } catch(e){ line = ''; }
    if (!line) return '';
    return '<div class="card fx50-card fx50-note">' +
      '<div class="card-t">🗒️ ' + this.esc(this.txt('noteTitle','')) + '</div>' +
      '<div class="fx50-note-line">' + this.esc(line) + '</div>' +
      '<div class="fx50-foot">' + this.esc(this.txt('noteFoot','')) + '</div>' +
      this.noticesHTML() + '</div>';
  },

  ledgerCard(){
    const F = this.F(); if (!F) return '';
    const s = F.ensure(); if (!s) return '';
    let hold = 0; try { hold = F.holdDays(); } catch(e){}
    const items = [
      [this.txt('ledgerHold',''), hold + this.txt('ledgerDays','')],
      [this.txt('ledgerDeep',''), Math.max(0, Number(s.echo.bestDeep) || 0) + this.txt('ledgerFloor','')],
      [this.txt('ledgerKinds',''), F.kindsSeen() + this.txt('ledgerKindUnit','')],
      [this.txt('ledgerEcho',''), (Number(s.echo.count) || 0) + this.txt('ledgerTimes','')]
    ];
    return '<div class="card fx50-card fx50-ledger">' +
      '<div class="card-t">📖 ' + this.esc(this.txt('ledgerTitle','')) + '</div>' +
      '<div class="fx50-grid">' + items.map(x =>
        '<div><span>' + this.esc(x[0]) + '</span><b>' + this.esc(x[1]) + '</b></div>').join('') +
      '</div></div>';
  },

  bestiaryCard(){
    const F = this.F(); if (!F) return '';
    const s = F.ensure(); if (!s) return '';
    const rows = [
      ['normal', this.txt('bestiaryNormal','')],
      ['elite', this.txt('bestiaryElite','')],
      ['boss', this.txt('bestiaryBoss','')]
    ];
    const body = rows.map(x =>
      '<span class="fx50-kind">' + this.esc(x[1]) + ' <b>' +
      (Number(s.kinds[x[0]]) || 0) + '</b></span>').join('');
    const gain = Number(s.crystalTotal) || 0;
    return '<div class="card fx50-card fx50-bestiary">' +
      '<div class="card-t">💠 ' + this.esc(this.txt('bestiaryTitle','')) + '</div>' +
      '<div class="fx50-kinds">' + body + '</div>' +
      '<div class="fx50-foot">' + this.esc(this.txt('crystalLine','')) + ' ' + gain +
      ' ' + this.esc(this.txt('crystalUnit','')) + '</div></div>';
  },

  routeHints(){
    const D = this.D(); if (!D) return '';
    const t = D.FX50_ROUTE_HINTS || {};
    const body = Object.keys(t).map(k =>
      '<div class="fx50-route"><b>' + this.esc(t[k].name) + '</b>' +
      '<span>' + this.esc(t[k].text) + '</span></div>').join('');
    return '<div class="card fx50-card fx50-routes">' +
      '<div class="card-t">🧭 ' + this.esc(this.txt('routeTitle','')) + '</div>' + body + '</div>';
  },

  echoCard(){
    const F = this.F(); if (!F) return '';
    const s = F.ensure(); if (!s) return '';
    const cleared = Number(s.echo.clearedDay) || 0;
    const head = cleared
      ? '<div class="fx50-echo-line">' + this.esc(this.txt('echoCleared','')) + ' 第 ' + cleared + ' 天。</div>'
      : '<div class="fx50-echo-line">' + this.esc(this.txt('echoEmpty','')) + '</div>';
    return '<div class="card fx50-card fx50-echo">' +
      '<div class="card-t">🕳️ ' + this.esc(this.txt('echoTitle','')) + '</div>' + head +
      '<div class="fx50-btns">' + this.btn('fx50Echo', this.txt('echoOpen',''), 'echo') + '</div></div>';
  },

  echoSheetHTML(){
    const F = this.F(); if (!F) return '';
    const s = F.ensure(); if (!s) return '';
    const rows = [
      [this.txt('echoDeep',''), (Number(s.echo.bestDeep) || 0) + this.txt('ledgerFloor','')],
      [this.txt('echoKinds',''), F.kindsSeen() + this.txt('ledgerKindUnit','')],
      [this.txt('echoRuns',''), (Number(s.echo.count) || 0) + this.txt('ledgerTimes','')]
    ];
    return '<div id="fx50Sheet" class="fx50-sheet"><div class="fx50-panel">' +
      '<div class="card-t">🕳️ ' + this.esc(this.txt('echoTitle','')) + '</div>' +
      rows.map(x => '<div class="fx50-echo-row"><span>' + this.esc(x[0]) +
        '</span><b>' + this.esc(x[1]) + '</b></div>').join('') +
      '<div class="fx50-btns">' + this.btn('fx50Fold', this.txt('echoFold',''), 'fold') + '</div>' +
      '</div></div>';
  },

  openEcho(){
    const old = document.getElementById('fx50Sheet');
    if (old) old.parentNode.removeChild(old);
    const box = document.createElement('div');
    box.innerHTML = this.echoSheetHTML();
    const node = box.firstChild;
    if (node) document.body.appendChild(node);
  },
  fold(){
    const old = document.getElementById('fx50Sheet');
    if (old && old.parentNode) old.parentNode.removeChild(old);
  },

  patchExchange(){
    const A = (typeof UI29 !== 'undefined') ? UI29 : null;
    if (!A || typeof A.exchangeHTML !== 'function' || A.exchangeHTML._fx50Wrapped) return false;
    const self = this, prev = A.exchangeHTML;
    const wrapped = function(){
      let base = '';
      try { base = String(prev.call(this)); } catch(e){ base = ''; }
      try { return base + self.noteCard() + self.ledgerCard(); } catch(e){ return base; }
    };
    this.keep(wrapped, prev);
    wrapped._fx50Wrapped = true;
    A.exchangeHTML = wrapped;
    return true;
  },

  patchPrepare(){
    const A = (typeof UI22 !== 'undefined') ? UI22 : null;
    if (!A || typeof A.prepCard !== 'function' || A.prepCard._fx50Wrapped) return false;
    const self = this, prev = A.prepCard;
    const wrapped = function(){
      let base = '';
      try { base = String(prev.call(this)); } catch(e){ base = ''; }
      try { return base + self.echoCard() + self.bestiaryCard() + self.routeHints(); } catch(e){ return base; }
    };
    this.keep(wrapped, prev);
    wrapped._fx50Wrapped = true;
    A.prepCard = wrapped;
    return true;
  },

  patchActions(){
    const U = this.U(); if (!U || !U.actions) return false;
    const self = this;
    U.actions.fx50Echo = function(){ self.openEcho(); };
    U.actions.fx50Fold = function(){ self.fold(); };
    return true;
  },

  init(){
    const r = {};
    ['patchExchange','patchPrepare','patchActions'].forEach(k => {
      try { r[k] = !!this[k](); } catch(e){ r[k] = false; }
    });
    this._init = r;
    return r;
  }
};

if (typeof globalThis !== 'undefined') globalThis.UI50 = UI50;
try { UI50.init(); } catch(e){}
