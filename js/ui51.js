/* =========================================================
   ui51.js —— FX5.1 界面层
   一处场景守卫 + 两张只读卡片 + 一个「理一理」动作
   按钮一律 y: 前缀，避开摆放系统。
   ========================================================= */
'use strict';

const UI51 = {
  F(){ return (typeof FX51 !== 'undefined') ? FX51 : null; },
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
    return '<button class="btn-s" data-act="' + this.esc(act) + '" data-id="y:' +
      this.esc(id == null ? '' : id) + '">' + this.esc(label) + '</button>';
  },

  noticesHTML(){
    const F = this.F(); if (!F) return '';
    const f = F.ensure(); if (!f || !f.notices.length) return '';
    const list = f.notices.slice(-2).map(x => '<div class="fx51-notice">' + this.esc(x) + '</div>').join('');
    f.notices = [];
    return list;
  },

  /* 交易所：把挂单、空单、冻结摊开给玩家看，不写钱 */
  deskCard(){
    const F = this.F(); if (!F) return '';
    const s = F.status();
    const rows = [
      [this.txt('tidyOrders',''), s.orders + this.txt('tidyUnitOrder','')],
      [this.txt('tidyShorts',''), s.shortN + this.txt('tidyUnitShort','')],
      [this.txt('tidyFrozen',''), Math.round(s.frozen) + this.txt('tidyCoin','')]
    ];
    const risk = s.shortN > 0
      ? '<div class="fx51-foot">' + this.esc(String(this.txt('riskHeld','')).split('{n}').join(String(s.heldDays))) +
        '</div><div class="fx51-foot">' + this.esc(this.txt('riskLine','')) + '</div>'
      : '<div class="fx51-foot">' + this.esc(this.txt('riskNone','')) + '</div>';
    return '<div class="card fx51-card fx51-desk">' +
      '<div class="card-t">🧾 ' + this.esc(this.txt('tidyTitle','')) + '</div>' +
      '<div class="fx51-grid">' + rows.map(x =>
        '<div><span>' + this.esc(x[0]) + '</span><b>' + this.esc(x[1]) + '</b></div>').join('') +
      '</div>' + risk + this.noticesHTML() +
      '<div class="fx51-btns">' + this.btn('fx51Tidy', '理一理', 'tidy') + '</div></div>';
  },

  /* 准备页：把每日八层与主线十二层分开说清楚 */
  dailyCard(){
    return '<div class="card fx51-card fx51-daily">' +
      '<div class="card-t">📅 ' + this.esc(this.txt('dailyTitle','')) + '</div>' +
      '<div class="fx51-line">' + this.esc(this.txt('dailyLine','')) + '</div>' +
      '<div class="fx51-line">' + this.esc(this.txt('mainLine','')) + '</div></div>';
  },

  patchScene(){
    const U = this.U();
    if (!U || typeof U.renderScene !== 'function' || U.renderScene._fx51Wrapped) return false;
    const self = this, prev = U.renderScene;
    const wrapped = function(){
      try { const F = self.F(); if (F) F.sanitize(); } catch(e){}
      return prev.apply(this, arguments);
    };
    this.keep(wrapped, prev);
    wrapped._fx51Wrapped = true;
    U.renderScene = wrapped;
    return true;
  },

  patchExchange(){
    const A = (typeof UI29 !== 'undefined') ? UI29 : null;
    if (!A || typeof A.exchangeHTML !== 'function' || A.exchangeHTML._fx51Wrapped) return false;
    const self = this, prev = A.exchangeHTML;
    const wrapped = function(){
      let base = '';
      try { base = String(prev.call(this)); } catch(e){ base = ''; }
      try { return base + self.deskCard(); } catch(e){ return base; }
    };
    this.keep(wrapped, prev);
    wrapped._fx51Wrapped = true;
    A.exchangeHTML = wrapped;
    return true;
  },

  patchPrepare(){
    const A = (typeof UI22 !== 'undefined') ? UI22 : null;
    if (!A || typeof A.prepCard !== 'function' || A.prepCard._fx51Wrapped) return false;
    const self = this, prev = A.prepCard;
    const wrapped = function(){
      let base = '';
      try { base = String(prev.call(this)); } catch(e){ base = ''; }
      try { return base + self.dailyCard(); } catch(e){ return base; }
    };
    this.keep(wrapped, prev);
    wrapped._fx51Wrapped = true;
    A.prepCard = wrapped;
    return true;
  },

  patchActions(){
    const U = this.U(); if (!U || !U.actions) return false;
    const self = this;
    U.actions.fx51Tidy = function(){
      try { const F = self.F(); if (F) F.sanitize(); } catch(e){}
      try { U.renderWorld(true); } catch(e){}
    };
    return true;
  },

  init(){
    const r = {};
    ['patchScene','patchExchange','patchPrepare','patchActions'].forEach(k => {
      try { r[k] = !!this[k](); } catch(e){ r[k] = false; }
    });
    this._init = r;
    return r;
  }
};

if (typeof globalThis !== 'undefined') globalThis.UI51 = UI51;
try { UI51.init(); } catch(e){}
