/* =========================================================
   ui31.js —— FX3.3「连刮与持仓」界面层（UI35）
   全部包装 + UI.actions 注册，不改旧 HTML 字符串。
   ========================================================= */
'use strict';

const UI35 = {
  S(){ return (typeof FX35 !== 'undefined') ? FX35 : null; },
  A(){ return (typeof FX33 !== 'undefined') ? FX33 : null; },
  F(){ return (typeof FX29 !== 'undefined') ? FX29 : null; },
  num(v, d){ const n = Number(v); return isFinite(n) ? n : (d === undefined ? 0 : n); },
  esc(s){
    return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({
      '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'
    }[c]));
  },
  txt(k, d){ const S = this.S(); return S ? S.txt(k, d) : (d || ''); },
  fmt(k, v, d){ const S = this.S(); return S ? S.fmt(k, v, d) : (d || ''); },
  coins(){ try { return Math.round(this.num(state.coins, 0)); } catch(e){ return 0; } },

  refresh(){
    let keep = 0;
    try { const b = document.getElementById('sceneBody'); keep = b ? b.scrollTop : 0; } catch(e){ keep = 0; }
    try { if (typeof UI !== 'undefined' && UI) UI.renderWorld(true); } catch(e){}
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

  /* ---------------- 赌场：台面取回 ---------------- */
  cashAllHTML(){
    let chips = 0;
    try { if (typeof Casino !== 'undefined' && Casino && Casino.chips) chips = this.num(Casino.chips(), 0); } catch(e){ chips = 0; }
    if (chips <= 0) return '';
    return '<div class="card fx35-cash" data-extra="fx35-cash">' +
      '<div class="fx35-cash-row"><span class="card-d">台面上压着 ' + chips + ' 🪙</span>' +
      '<button class="btn gold" data-act="fx35CashAll">' + this.esc(this.txt('cash_all', '全部取回')) + '</button></div>' +
      '</div>';
  },

  /* ---------------- 赌场：连刮 ---------------- */
  bulkHTML(){
    const A = this.A(), S = this.S();
    if (!A || !S || typeof A.scratchDefs !== 'function') return '';
    const defs = A.scratchDefs();
    if (!defs.length) return '';
    const n = S.bulkCount();
    const coins = this.coins();
    let h = '<div class="card fx35-bulk" data-extra="fx35-bulk">';
    h += '<div class="card-t">🎫 ' + this.esc(this.txt('bulk_title', '连刮')) + '</div>';
    h += '<div class="card-d">' + this.esc(this.txt('bulk_desc', '')) + '</div>';
    h += '<div class="fx35-bulk-row">';
    defs.forEach(d => {
      const cost = this.num(d.price, 0) * n;
      const can = coins >= cost;
      h += '<button class="btn' + (can ? '' : ' gray') + '" data-act="fx35Bulk" data-id="' +
        this.esc(d.id) + '"' + (can ? '' : ' disabled') + '>' +
        d.emoji + ' ' + this.esc(d.name) + ' ×' + n + '<i>' + cost + '🪙</i></button>';
    });
    h += '</div>';
    const st = S.ensure() && S.ensure().stats;
    if (st && this.num(st.bulkTickets, 0) > 0){
      const net = this.num(st.bulkNet, 0);
      h += '<div class="card-d">连刮过 ' + this.num(st.bulkRuns, 0) + ' 次 · ' +
        this.num(st.bulkTickets, 0) + ' 张 · 合计 ' + (net >= 0 ? '+' : '') + net + ' 🪙</div>';
    }
    h += '</div>';
    return h;
  },

  /* ---------------- 交易所：持仓概览 ---------------- */
  positionHTML(){
    const S = this.S();
    if (!S) return '';
    const sum = S.positionsSummary();
    const list = S.sortedPositions();
    const A = this.A();
    const shorts = (A && A.shorts) ? A.shorts() : [];
    if (!sum.n && !shorts.length) {
      return '<div class="card fx35-hold" data-extra="fx35-hold">' +
        '<div class="card-t">🧾 ' + this.esc(this.txt('hold_title', '手上的')) + '</div>' +
        '<div class="card-d">' + this.esc(this.txt('hold_none', '')) + '</div></div>';
    }
    let h = '<div class="card fx35-hold" data-extra="fx35-hold">';
    h += '<div class="card-t">🧾 ' + this.esc(this.txt('hold_title', '手上的')) + '</div>';
    if (sum.n){
      const cls = sum.pnl > 0 ? 'up' : sum.pnl < 0 ? 'down' : '';
      h += '<div class="fx35-sum">' +
        '<b class="' + cls + '">' + (sum.pnl > 0 ? '+' : '') + sum.pnl + ' 🪙</b>' +
        '<span class="card-d">市值 ' + Math.round(sum.value) + ' · ' + sum.n + ' 支</span></div>';
      h += '<div class="fx35-rows">';
      list.slice(0, 4).forEach(x => {
        const cls = this.num(x.pnl, 0) > 0 ? 'up' : this.num(x.pnl, 0) < 0 ? 'down' : '';
        h += '<div class="fx35-row"><b>' + this.esc(x.sym) + '</b>' +
          '<span class="card-d">' + this.num(x.avg, 0).toFixed(2) + ' → ' + this.num(x.price, 0).toFixed(2) + '</span>' +
          '<span class="' + cls + '">' + (this.num(x.pnl, 0) > 0 ? '+' : '') + this.num(x.pnl, 0).toFixed(2) + '</span></div>';
      });
      h += '</div>';
    }
    if (shorts.length){
      h += '<div class="fx35-short-note"><span class="card-d">空单 ' + shorts.length + ' 支</span>' +
        '<button class="btn" data-act="fx35CoverAll">' + this.esc(this.txt('cover_all', '平掉所有空单')) + '</button></div>';
    }
    h += '</div>';
    return h;
  },

  /* ---------------- 包装 ---------------- */
  patchCasino(){
    if (typeof UI3 === 'undefined' || !UI3 || typeof UI3.casinoHTML !== 'function') return false;
    if (UI3.casinoHTML._fx35) return false;
    const self = this;
    const prev = UI3.casinoHTML.bind(UI3);
    const wrapped = function(){
      let base = '';
      try { base = String(prev()); } catch(e){ base = ''; }
      /* 台面取回与连刮放在最上面：赢了钱不用滚到底才取得到 */
      try { return self.cashAllHTML() + self.bulkHTML() + base; } catch(e){ return base; }
    };
    wrapped._fx35 = true;
    UI3.casinoHTML = wrapped;
    return true;
  },

  patchExchange(){
    if (typeof UI29 === 'undefined' || !UI29 || typeof UI29.exchangeHTML !== 'function') return false;
    if (UI29.exchangeHTML._fx35) return false;
    const self = this;
    const prev = UI29.exchangeHTML.bind(UI29);
    const wrapped = function(){
      let base = '';
      try { base = String(prev()); } catch(e){ base = ''; }
      try { return base + self.positionHTML(); } catch(e){ return base; }
    };
    wrapped._fx35 = true;
    UI29.exchangeHTML = wrapped;
    return true;
  },

  /* ---------------- actions ---------------- */
  installActions(){
    if (typeof UI === 'undefined' || !UI.actions) return false;
    const A = UI.actions, self = this, S = this.S();
    A.fx35Bulk = (id) => {
      const r = S.scratchBulk(id, S.bulkCount());
      try {
        if (typeof toast === 'function'){
          if (r.ok){
            toast('🎫 ' + self.fmt('bulk_result', {
              n:r.n, spent:r.spent, gained:r.gained,
              sign:(r.net >= 0 ? '+' : ''), net:r.net
            }, ''));
          } else {
            toast('🎫 ' + (r.msg || ''));
          }
        }
      } catch(e){}
      self.refresh();
    };
    A.fx35CoverAll = () => {
      const r = S.coverAll();
      try {
        if (typeof toast === 'function'){
          if (r.ok){
            toast('📉 ' + self.fmt('cover_done', { n:r.n, sign:(r.pnl >= 0 ? '+' : ''), pnl:r.pnl }, ''));
          } else {
            toast('📉 ' + (r.msg || ''));
          }
        }
      } catch(e){}
      self.refresh();
    };
    A.fx35CashAll = () => {
      const F = this && this.F ? null : null;
      let r = null;
      try { r = (typeof FX29 !== 'undefined' && FX29 && FX29.cashAll) ? FX29.cashAll() : null; } catch(e){ r = null; }
      try {
        if (typeof toast === 'function' && r && !r.ok) toast('💰 ' + (r.msg || '台面上没有钱'));
      } catch(e){}
      self.refresh();
    };
    return true;
  },

  init(){
    return {
      casino:this.patchCasino(),
      exchange:this.patchExchange(),
      actions:this.installActions()
    };
  }
};

if (typeof globalThis !== 'undefined') globalThis.UI35 = UI35;

try { UI35.init(); } catch(e){ try { console.error('[ui35 init]', e); } catch(e2){} }
