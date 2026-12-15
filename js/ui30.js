/* =========================================================
   ui30.js —— FX3.1「盘面账本」界面层（UI34）
   全部包装 + UI.actions 注册，不改旧 HTML 字符串。
   ========================================================= */
'use strict';

const UI34 = {
  S(){ return (typeof FX34 !== 'undefined') ? FX34 : null; },
  num(v, d){ const n = Number(v); return isFinite(n) ? n : (d === undefined ? 0 : n); },
  esc(s){
    return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({
      '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'
    }[c]));
  },
  txt(k, d){ const S = this.S(); return S ? S.txt(k, d) : (d || ''); },
  fmt(k, v, d){ const S = this.S(); return S ? S.fmt(k, v, d) : (d || ''); },

  refresh(){
    let keep = 0;
    try { const b = document.getElementById('sceneBody'); keep = b ? b.scrollTop : 0; } catch(e){ keep = 0; }
    try {
      if (typeof UI !== 'undefined' && UI) UI.renderWorld(true);
    } catch(e){}
    try {
      const b2 = document.getElementById('sceneBody');
      if (b2){
        b2.scrollTop = keep;
        if (typeof requestAnimationFrame === 'function')
          requestAnimationFrame(() => {
            const b3 = document.getElementById('sceneBody');
            if (b3) b3.scrollTop = keep;
          });
      }
    } catch(e){}
  },

  /* ---------------- 涨跌榜 ---------------- */
  boardHTML(){
    const S = this.S(); if (!S) return '';
    const b = S.board();
    const br = S.breadth();
    let h = '<div class="card fx34-board" data-extra="fx34-board">';
    h += '<div class="card-t">📊 ' + this.esc(this.txt('board_title', '今日涨跌')) + '</div>';
    if (!b.has){
      h += '<div class="card-d">' + this.esc(this.txt('board_none', '')) + '</div></div>';
      return h;
    }
    h += '<div class="card-d">' + this.esc(this.fmt('breadth', { u:br.up, f:br.flat, d:br.down }, '')) + '</div>';
    h += '<div class="fx34-rows">';
    b.up.forEach(x => {
      h += '<div class="fx34-row"><span class="em">' + x.em + '</span>' +
        '<span class="nm">' + this.esc(x.name) + '</span>' +
        '<span class="px">' + x.price.toFixed(2) + '</span>' +
        '<span class="up">+' + (x.pct * 100).toFixed(2) + '%</span></div>';
    });
    b.down.forEach(x => {
      h += '<div class="fx34-row"><span class="em">' + x.em + '</span>' +
        '<span class="nm">' + this.esc(x.name) + '</span>' +
        '<span class="px">' + x.price.toFixed(2) + '</span>' +
        '<span class="down">' + (x.pct * 100).toFixed(2) + '%</span></div>';
    });
    h += '</div>';
    const hold = (typeof FX29 !== 'undefined' && FX29 && FX29.positions) ? FX29.positions() : [];
    if (hold.length){
      h += '<div class="fx34-sellall"><span class="card-d">手上有 ' + hold.length + ' 支</span>' +
        '<button class="btn" data-act="fx34SellAll">' + this.esc(this.txt('sell_all', '')) + '</button></div>';
    }
    h += '</div>';
    return h;
  },

  /* ---------------- 账本 ---------------- */
  bookHTML(){
    const S = this.S(); if (!S) return '';
    const b = S.book(); if (!b) return '';
    const total = S.bookTotal();
    const K = (DATA.FX34_BOOK_KINDS) || {};
    const rows = ['stock','casino','scratch'].map(k => {
      const meta = K[k] || { name:k, em:'·' };
      const v = this.num(b[k], 0);
      const cls = v > 0 ? 'up' : v < 0 ? 'down' : '';
      const sign = v > 0 ? '+' : '';
      return { k:k, meta:meta, v:v, cls:cls, sign:sign };
    });
    if (rows.every(r => r.v === 0)){
      return '<div class="card fx34-book" data-extra="fx34-book">' +
        '<div class="card-t">🧾 ' + this.esc(this.txt('book_title', '')) + '</div>' +
        '<div class="card-d">' + this.esc(this.txt('book_none', '')) + '</div></div>';
    }
    let h = '<div class="card fx34-book" data-extra="fx34-book">';
    h += '<div class="card-t">🧾 ' + this.esc(this.txt('book_title', '')) + '</div>';
    h += '<div class="fx34-rows">';
    rows.forEach(r => {
      h += '<div class="fx34-row"><span class="em">' + r.meta.em + '</span>' +
        '<span class="nm">' + this.esc(r.meta.name) + '</span>' +
        '<span class="' + r.cls + '">' + r.sign + r.v + ' 🪙</span></div>';
    });
    h += '</div>';
    const cls = total > 0 ? 'up' : total < 0 ? 'down' : '';
    h += '<div class="fx34-total"><span>' + this.esc(this.txt('book_net', '')) + '</span>' +
      '<b class="' + cls + '">' + (total > 0 ? '+' : '') + total + ' 🪙</b></div>';
    const hist = S.bookHistory();
    if (hist.length){
      h += '<div class="fx34-hist">' + hist.slice(0, 5).map(x => {
        const t = Math.round((this.num(x.stock,0) + this.num(x.casino,0) + this.num(x.scratch,0)) * 100) / 100;
        return '<span class="fx34-hchip ' + (t > 0 ? 'up' : t < 0 ? 'down' : '') + '">第 ' + x.day + ' 天 ' +
          (t > 0 ? '+' : '') + t + '</span>';
      }).join('') + '</div>';
    }
    h += '</div>';
    return h;
  },

  /* ---------------- 包装 ---------------- */
  patchExchange(){
    if (typeof UI29 === 'undefined' || !UI29 || typeof UI29.exchangeHTML !== 'function') return false;
    if (UI29.exchangeHTML._fx34) return false;
    const self = this;
    const prev = UI29.exchangeHTML.bind(UI29);
    const wrapped = function(){
      let base = '';
      try { base = String(prev()); } catch(e){ base = ''; }
      try { return self.boardHTML() + base + self.bookHTML(); } catch(e){ return base; }
    };
    wrapped._fx34 = true;
    UI29.exchangeHTML = wrapped;
    return true;
  },

  patchCasino(){
    if (typeof UI3 === 'undefined' || !UI3 || typeof UI3.casinoHTML !== 'function') return false;
    if (UI3.casinoHTML._fx34) return false;
    const self = this;
    const prev = UI3.casinoHTML.bind(UI3);
    const wrapped = function(){
      let base = '';
      try { base = String(prev()); } catch(e){ base = ''; }
      /* 台面的「筹码」旧叫法一并换掉；和局显示也在这里收口 */
      try {
        base = base.replace(/筹码/g, '金币');
        base = base.replace('金币台', '赌桌');
        base = base.replace(/🎉 赢了 \+0 金币/g, '🤝 ' + self.txt('tie', '和局'));
      } catch(e){}
      try { return base + self.bookHTML(); } catch(e){ return base; }
    };
    wrapped._fx34 = true;
    UI3.casinoHTML = wrapped;
    return true;
  },

  installActions(){
    if (typeof UI === 'undefined' || !UI.actions) return false;
    const A = UI.actions, self = this;
    const S = this.S();
    A.fx34SellAll = () => {
      const r = S.sellAll();
      try {
        if (typeof toast === 'function'){
          if (r.ok){
            const sign = r.gain >= 0 ? '+' : '';
            const msg = r.left
              ? self.fmt('sell_all_part', { n:r.n, left:r.left }, '')
              : self.fmt('sell_all_done', { n:r.n, sign:sign, gain:r.gain }, '');
            toast('📤 ' + msg);
          } else {
            toast('📤 ' + (r.msg || ''));
          }
        }
      } catch(e){}
      self.refresh();
    };
    return true;
  },

  init(){
    return {
      exchange:this.patchExchange(),
      casino:this.patchCasino(),
      actions:this.installActions()
    };
  }
};

if (typeof globalThis !== 'undefined') globalThis.UI34 = UI34;

try { UI34.init(); } catch(e){ try { console.error('[ui34 init]', e); } catch(e2){} }
