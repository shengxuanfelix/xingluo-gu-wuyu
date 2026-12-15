/* =========================================================
   ui53.js —— FX5.3 界面层
   准备页回响卡 + 赌注浮层 + 结算提示；设置页「找回坏档」按钮。
   按钮一律 z: 前缀避开摆放系统；包装继承所有 _fx* 标记。
   ========================================================= */
'use strict';

const UI53 = {
  F(){ return (typeof FX53 !== 'undefined') ? FX53 : null; },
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

  noticeHTML(){
    const F = this.F(); if (!F) return '';
    const f = F.ensure(); if (!f || !f.notices.length) return '';
    const list = f.notices.slice(-2).map(x => '<div class="fx53-notice">' + this.esc(x) + '</div>').join('');
    f.notices = [];
    return list;
  },

  /* 准备页卡片：未解锁只说条件以外的状态，不剧透 */
  echoCard(){
    const F = this.F(); if (!F) return '';
    const f = F.ensure(); if (!f) return '';
    const open = F.unlocked();
    const ring = Math.max(0, Math.floor(f.ring));
    let head, body, btn;
    if (!open){
      head = this.txt('title');
      body = this.txt('locked');
      btn = '';
    } else {
      head = this.txt('title') + ' · ' + this.txt('ringLine', { n:ring });
      const relics = f.relics.length
        ? f.relics.map(id => { const d = F.relicDef(id); return d ? d.name : ''; }).filter(Boolean).join('、')
        : this.txt('relicNone');
      body = '<div class="fx53-line">' + this.txt('bestLine', { n:Math.max(ring, Math.floor(f.best)) }) + '</div>' +
             '<div class="fx53-line">' + this.txt('relicTitle') + '：' + this.esc(relics) + '</div>';
      btn = this.btn('fx53Open', this.txt('start'), 'open');
    }
    return '<div class="card fx53-card">' +
      '<div class="card-t">🕳️ ' + this.esc(head) + '</div>' +
      '<div class="fx53-body">' + body + '</div>' +
      (btn ? '<div class="fx53-btns">' + btn + '</div>' : '') +
      '</div>';
  },

  /* 赌注浮层：三条性质不同的路，选完直接开一局 */
  betSheetHTML(){
    const F = this.F(); if (!F) return '';
    const D = (typeof DATA !== 'undefined' && DATA) ? DATA : null;
    const bets = (D && D.FX53_BETS) || [];
    const rows = bets.map(b =>
      '<button class="fx53-bet" data-act="fx53Bet" data-id="z:' + this.esc(b.id) + '">' +
        '<div class="fx53-bet-n">' + this.esc(b.name) + '</div>' +
        '<div class="fx53-bet-d">' + this.esc(b.desc) + '</div>' +
      '</button>').join('');
    return '<div class="fx53-sheet" id="fx53Sheet">' +
      '<div class="fx53-panel">' +
        '<div class="fx53-ph">' + this.esc(this.txt('betTitle')) + '</div>' +
        '<div class="fx53-bets">' + rows + '</div>' +
        '<div class="fx53-btns">' + this.btn('fx53Fold', this.txt('betBack'), 'back') + '</div>' +
      '</div></div>';
  },

  openSheet(){
    this.fold();
    const U = this.U(); if (!U) return;
    try { document.body.appendChild(this._node(this.betSheetHTML())); } catch(e){}
  },
  _node(html){
    const wrap = document.createElement('div');
    wrap.innerHTML = String(html || '').trim();
    return wrap.firstChild;
  },
  fold(){
    try { const old = document.getElementById('fx53Sheet'); if (old && old.parentNode) old.parentNode.removeChild(old); } catch(e){}
  },

  /* 找回坏档按钮：运行时插在导入按钮之后，不改 index.html */
  patchRestore(){
    const F = this.F(); if (!F) return false;
    if (typeof document === 'undefined' || document.getElementById('fx53RestoreBtn')) return false;
    try {
      const anchor = document.getElementById('btnImport');
      if (!anchor || !anchor.parentNode) return false;
      const b = document.createElement('button');
      b.className = 'set-btn';
      b.id = 'fx53RestoreBtn';
      b.textContent = '🩹 ' + this.txt('restoreTitle');
      b.setAttribute('data-act', 'fx53Restore');
      b.setAttribute('data-id', 'z:restore');
      anchor.parentNode.insertBefore(b, anchor.nextSibling);
      return true;
    } catch(e){ return false; }
  },

  patchPrepare(){
    const A = (typeof UI22 !== 'undefined') ? UI22 : null;
    if (!A || typeof A.prepCard !== 'function' || A.prepCard._fx53Wrapped) return false;
    const self = this, prev = A.prepCard;
    const wrapped = function(){
      let base = '';
      try { base = String(prev.call(this)); } catch(e){ base = ''; }
      try { return base + self.echoCard() + self.noticeHTML(); } catch(e){ return base; }
    };
    this.keep(wrapped, prev);
    wrapped._fx53Wrapped = true;
    A.prepCard = wrapped;
    return true;
  },

  patchActions(){
    const U = this.U(); if (!U || !U.actions) return false;
    if (U.actions.fx53Open && U.actions.fx53Open._fx53Wrapped) return false;
    const self = this;
    U.actions.fx53Open = function(){ try { self.openSheet(); } catch(e){} };
    U.actions.fx53Bet = function(id){
      try {
        const bet = String(id || '').replace(/^z:/, '');
        const F = self.F();
        const r = F ? F.start(bet) : null;
        self.fold();
        if (r && r.ok){
          if (typeof FX14 !== 'undefined' && FX14.startRun) FX14.startRun();
          const UU = self.U(); if (UU && UU.renderWorld) UU.renderWorld(true);
        } else if (r && r.msg && F){ F.notice(r.msg); }
      } catch(e){}
    };
    U.actions.fx53Fold = function(){ self.fold(); };
    U.actions.fx53Restore = function(){
      try {
        const F = self.F(); if (!F) return;
        if (!F.brokenRaw()){ F.notice(self.txt('restoreNone')); return; }
        if (typeof window !== 'undefined' && window.confirm && !window.confirm(self.txt('restoreHint'))) return;
        const r = F.restoreBroken();
        if (F) F.notice(r.msg || '');
        if (r.ok && typeof location !== 'undefined' && location.reload) location.reload();
      } catch(e){}
    };
    ['fx53Open','fx53Bet','fx53Fold','fx53Restore'].forEach(k => { if (U.actions[k]) U.actions[k]._fx53Wrapped = true; });
    return true;
  },

  init(){
    const r = {};
    ['patchPrepare','patchActions','patchRestore'].forEach(k => { try { r[k] = !!this[k](); } catch(e){ r[k] = false; } });
    this._init = r;
    return r;
  }
};

if (typeof globalThis !== 'undefined') globalThis.UI53 = UI53;
try {
  if (typeof document !== 'undefined'){
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => { try { UI53.init(); } catch(e){} });
    else UI53.init();
  } else { UI53.init(); }
} catch(e){}
