/* =========================================================
   ui29.js —— FX3.0「盘面与骰子」界面层（UI33）
   全部走包装 + UI.actions 注册，不改任何旧 HTML 字符串。
   ========================================================= */
'use strict';

const UI33 = {
  S(){ return (typeof FX33 !== 'undefined') ? FX33 : null; },
  F(){ return (typeof FX29 !== 'undefined') ? FX29 : null; },
  num(v, d){ const n = Number(v); return isFinite(n) ? n : (d === undefined ? 0 : d); },
  esc(s){
    return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({
      '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'
    }[c]));
  },
  txt(k, d){ const S = this.S(); return S ? S.txt(k, d) : (d || ''); },
  coins(){
    try { return Math.round(this.num(state.coins, 0)); } catch(e){ return 0; }
  },

  /* =========================================================
     一、赌场：刮刮乐
     ========================================================= */
  scratchHTML(){
    const S = this.S(); if (!S) return '';
    const f = S.ensure(); if (!f) return '';
    const s = f.scratch;
    const td = S.day();
    const boughtToday = (s.day === td) ? this.num(s.boughtToday, 0) : 0;
    const open = s.open;

    let h = '<div class="card fx33-scratch" data-extra="fx33-scratch">';
    h += '<div class="card-t">🎫 ' + this.esc(this.txt('scratch_title', '刮刮乐')) + '</div>';
    h += '<div class="card-d">' + this.esc(this.txt('scratch_desc', '')) + '</div>';

    /* 票种 */
    h += '<div class="fx33-tickets">';
    S.scratchDefs().forEach(d => {
      const left = Math.max(0, this.num(d.dailyLimit, 0) - boughtToday);
      const afford = this.coins() >= this.num(d.price, 0);
      const can = afford && left > 0 && !(open && !open.done);
      h += '<div class="fx33-ticket' + (can ? '' : ' off') + '">' +
        '<div class="fx33-tk-h"><span>' + d.emoji + '</span><b>' + this.esc(d.name) + '</b></div>' +
        '<div class="card-d">' + this.esc(d.desc) + '</div>' +
        '<div class="fx33-tk-f"><span>' + d.price + '🪙</span>' +
        '<span class="card-d">今天还剩 ' + left + ' 张</span>' +
        '<button class="btn' + (can ? ' gold' : ' gray') + '" data-act="fx33ScratchBuy" data-id="' +
          this.esc(d.id) + '"' + (can ? '' : ' disabled') + '>买一张</button></div>' +
        '</div>';
    });
    h += '</div>';

    /* 手上的票 */
    if (open){
      const opened = open.opened || [];
      const grid = open.grid || [];
      h += '<div class="fx33-open">';
      h += '<div class="fx33-grid">';
      for (let i = 0; i < grid.length; i++){
        const on = !!opened[i];
        h += '<button class="fx33-cell' + (on ? ' on' : '') + '" data-act="fx33ScratchOpen" data-id="' + i + '"' +
          (open.done ? ' disabled' : '') + '>' + (on ? grid[i] : '·') + '</button>';
      }
      h += '</div>';
      if (!open.done){
        h += '<div class="fx33-open-f"><span class="card-d">点格子刮开，也可以一次刮完</span>' +
          '<button class="btn gold" data-act="fx33ScratchAll">全刮开</button></div>';
      } else {
        const L = s.last;
        if (L){
          const net = this.num(L.net, 0);
          const cls = net > 0 ? 'win' : net < 0 ? 'lose' : 'even';
          const word = net > 0 ? S.fmt('scratch_net_win', { n: net }, '')
            : net < 0 ? S.fmt('scratch_net_lose', { n: Math.abs(net) }, '')
            : this.txt('scratch_net_even', '');
          h += '<div class="fx33-result ' + cls + '">' +
            (L.em || '') + ' ' + this.esc(L.label || '') + ' · ' + this.esc(word) + '</div>';
        }
      }
      h += '</div>';
    } else {
      h += '<div class="card-d">' + this.esc(this.txt('scratch_empty', '')) + '</div>';
    }

    /* 战绩 */
    const st = s.stats || {};
    h += '<div class="pill-row">' +
      '<span class="pill">刮了 ' + this.num(st.bought, 0) + ' 张</span>' +
      '<span class="pill">中奖 ' + this.num(st.won, 0) + ' 张</span>' +
      '<span class="pill">花掉 ' + this.num(st.spent, 0) + '🪙</span>' +
      '<span class="pill">拿回 ' + this.num(st.gained, 0) + '🪙</span></div>';

    /* 台面上的钱要有出口：赢了取回，不想玩了也能全额拿回 */
    let onTable = 0;
    try { onTable = (typeof Casino !== 'undefined' && Casino && Casino.chips) ? this.num(Casino.chips(), 0) : 0; } catch(e){ onTable = 0; }
    if (onTable > 0){
      h += '<div class="fx33-cashall"><span class="card-d">台面上还压着 ' + onTable + ' 🪙</span>' +
        '<button class="btn gold" data-act="fx33CashAll">全部取回</button></div>';
    }
    h += '</div>';
    return h;
  },

  /* =========================================================
     二、交易所：指数 / 挂单 / 做空 / 券商任务
     ========================================================= */
  exchangeExtraHTML(){
    const S = this.S(); if (!S) return '';
    const f = S.ensure(); if (!f) return '';
    const ix = S.indexDef() || { sym:'IDX', name:'山谷指数', em:'📊' };
    const st = S.stocks();
    let h = '';

    /* 指数 */
    const idxNow = S.indexPrice();
    const idxPrev = this.num(f.idxPrev, 0);
    const idxDelta = idxPrev > 0 ? (idxNow - idxPrev) : 0;
    h += '<div class="card fx33-index" data-extra="fx33-index">';
    h += '<div class="card-t">' + (ix.em || '📊') + ' ' + this.esc(ix.name) + '</div>';
    h += '<div class="fx33-idx-line"><b>' + idxNow.toFixed(2) + '</b>' +
      '<span class="' + (idxDelta > 0 ? 'up' : idxDelta < 0 ? 'down' : '') + '">' +
      (idxDelta > 0 ? '+' : '') + (idxPrev > 0 ? idxDelta.toFixed(2) : '—') + '</span></div>';
    h += '<div class="card-d">' + this.esc(ix.desc || '') + '</div>';
    h += '</div>';

    /* 券商任务 */
    const m = S.mission();
    if (m){
      h += '<div class="card fx33-mission" data-extra="fx33-mission">';
      h += '<div class="card-t">📋 ' + this.esc(this.txt('mission_title', '')) + '</div>';
      h += '<div class="fx33-ms-line">' + this.esc(m.text) + ' · ' +
        this.num(m.got, 0) + '/' + this.num(m.need, 1) + '</div>';
      h += '<div class="card-d">' + (m.done
        ? this.esc(this.txt('mission_done', ''))
        : '干完给 ' + this.num((m.reward || {}).coins, 0) + '🪙，明天换一件。') + '</div>';
      h += '</div>';
    }

    /* 挂单 */
    h += '<div class="card fx33-order" data-extra="fx33-order">';
    h += '<div class="card-t">📝 ' + this.esc(this.txt('order_title', '')) + '</div>';
    h += '<div class="card-d">' + this.esc(this.txt('order_desc', '')) + '</div>';
    h += '<div class="fx33-form">';
    h += '<select id="fx33Sym">' + st.map(x =>
      '<option value="' + this.esc(x.sym) + '">' + x.em + ' ' + this.esc(x.name) + '（' + S.price(x.sym).toFixed(2) + '）</option>'
    ).join('') + '</select>';
    h += '<input id="fx33Qty" type="number" min="1" max="9999" value="10" inputmode="numeric">';
    h += '<input id="fx33Price" type="number" min="1" step="0.01" value="' +
      (st.length ? Math.max(1, Math.round(S.price(st[0].sym) * 0.95)) : 1) + '" inputmode="decimal">';
    h += '<button class="btn" data-act="fx33Order" data-id="buy">挂买</button>';
    h += '<button class="btn" data-act="fx33Order" data-id="sell">挂卖</button>';
    h += '</div>';

    const os = S.orders();
    if (!os.length){
      h += '<div class="card-d">' + this.esc(this.txt('order_none', '')) + '</div>';
    } else {
      h += '<div class="fx33-list">';
      os.forEach(o => {
        h += '<div class="fx33-row"><span class="tag">' + (o.side === 'buy' ? '买' : '卖') + '</span>' +
          '<b>' + this.esc(o.sym) + '</b><span>' + this.num(o.n, 0) + ' 股</span>' +
          '<span>@' + this.num(o.price, 0).toFixed(2) + '</span>' +
          '<button class="btn gray" data-act="fx33OrderCancel" data-id="' + this.esc(o.id) + '">撤</button></div>';
      });
      h += '</div>';
    }
    h += '</div>';

    /* 做空 */
    h += '<div class="card fx33-short" data-extra="fx33-short">';
    h += '<div class="card-t">📉 ' + this.esc(this.txt('short_title', '')) + '</div>';
    h += '<div class="card-d">' + this.esc(this.txt('short_desc', '')) + '</div>';
    const sh = S.shorts();
    if (!sh.length){
      h += '<div class="card-d">' + this.esc(this.txt('short_none', '')) + '</div>';
    } else {
      h += '<div class="fx33-list">';
      sh.forEach(x => {
        const cur = S.price(x.sym);
        const pnl = Math.round((this.num(x.avg, 0) - cur) * this.num(x.n, 0) * 100) / 100;
        h += '<div class="fx33-row"><b>' + this.esc(x.sym) + '</b><span>' + x.n + ' 股</span>' +
          '<span class="card-d">建仓 ' + this.num(x.avg, 0).toFixed(2) + '</span>' +
          '<span class="' + (pnl >= 0 ? 'up' : 'down') + '">' + (pnl >= 0 ? '+' : '') + pnl.toFixed(2) + '</span>' +
          '<button class="btn" data-act="fx33Cover" data-id="' + this.esc(x.sym) + '">买回</button></div>';
      });
      h += '</div>';
    }
    h += '<div class="fx33-form">';
    h += '<select id="fx33ShortSym">' + st.map(x =>
      '<option value="' + this.esc(x.sym) + '">' + x.em + ' ' + this.esc(x.name) + '</option>'
    ).join('') + '</select>';
    h += '<input id="fx33ShortQty" type="number" min="1" max="60" value="10" inputmode="numeric">';
    h += '<button class="btn" data-act="fx33ShortOpen">借来卖</button>';
    h += '</div>';
    h += '</div>';

    return h;
  },

  /* =========================================================
     三、深渊：结晶与图鉴
     ========================================================= */
  abyssExtraHTML(){
    const S = this.S(); if (!S) return '';
    const b = S.bestiary(); if (!b) return '';
    const cr = S.crystals();
    let h = '<div class="card fx33-abyss" data-extra="fx33-abyss">';
    h += '<div class="card-t">💠 ' + this.esc(this.txt('abyss_shop', '')) + '</div>';
    h += '<div class="fx33-cr"><b>' + cr + '</b> 枚' + this.esc(this.txt('abyss_crystal', '深渊结晶')) + '</div>';
    h += '<div class="card-d">最深处 ' + this.num(b.bestFloor, 0) + ' 层 · 下去 ' +
      this.num(b.runs, 0) + ' 趟 · 走通 ' + this.num(b.clears, 0) + ' 趟</div>';
    if (Array.isArray(b.miles) && b.miles.length){
      h += '<div class="card-d">走到过 ' + b.miles.map(n => n + ' 层').join('、') + '</div>';
    }
    h += '<div class="fx33-shop">';
    S.crystalShop().forEach(x => {
      const can = cr >= this.num(x.cost, 0);
      h += '<div class="fx33-shop-row"><span class="em">' + x.em + '</span>' +
        '<span class="nm">' + this.esc(x.name) + '<i class="card-d">' + this.esc(x.desc || '') + '</i></span>' +
        '<button class="btn' + (can ? ' gold' : ' gray') + '" data-act="fx33CrystalBuy" data-id="' +
        this.esc(x.id) + '"' + (can ? '' : ' disabled') + '>' + this.num(x.cost, 0) + '💠</button></div>';
    });
    h += '</div></div>';
    return h;
  },

  /* =========================================================
     四、包装
     ========================================================= */
  patchCasino(){
    if (typeof UI3 === 'undefined' || !UI3 || typeof UI3.casinoHTML !== 'function' || UI3.casinoHTML._fx33) return false;
    const self = this;
    const orig = UI3.casinoHTML.bind(UI3);
    const wrapped = function(){
      let base = '';
      try { base = String(orig()); } catch(e){ base = ''; }
      /* 台面已经是金币了，旧文案里的「换筹码」口径要跟着换 */
      try {
        base = base.replace(/1 枚 = \d+🪙，每天最多换 \d+ 枚。/, '下注直接用金币，赢了当场进钱袋。');
        base = base.replace('筹码换纪念品，也能少量换回零钱。', '赢了当场进钱袋，随时能全额取回。');
      } catch(e){}
      try { return base + self.scratchHTML(); } catch(e){ return base; }
    };
    wrapped._fx33 = true;
    UI3.casinoHTML = wrapped;
    return true;
  },

  patchExchange(){
    if (typeof UI29 === 'undefined' || !UI29 || typeof UI29.exchangeHTML !== 'function' || UI29.exchangeHTML._fx33) return false;
    const self = this;
    const orig = UI29.exchangeHTML.bind(UI29);
    const wrapped = function(){
      let base = '';
      try { base = String(orig()); } catch(e){ base = ''; }
      try { return base + self.exchangeExtraHTML(); } catch(e){ return base; }
    };
    wrapped._fx33 = true;
    UI29.exchangeHTML = wrapped;
    return true;
  },

  patchAbyssScene(){
    if (typeof UI === 'undefined' || !UI.sceneRenderers || typeof UI.sceneRenderers.abyss !== 'function') return false;
    if (UI.sceneRenderers.abyss._fx33) return false;
    const self = this;
    const orig = UI.sceneRenderers.abyss;
    const wrapped = function(){
      let base = '';
      try { base = String(orig.apply(this, arguments)); } catch(e){ base = ''; }
      try { return base + self.abyssExtraHTML(); } catch(e){ return base; }
    };
    wrapped._fx33 = true;
    UI.sceneRenderers.abyss = wrapped;
    return true;
  },

  /* =========================================================
     五、actions
     ========================================================= */
  installActions(){
    if (typeof UI === 'undefined' || !UI.actions) return false;
    const A = UI.actions, self = this;
    const S = this.S();
    /* 重绘会整块重建场景，赌场/证券的面板很长，不能每点一下就跳回顶部 */
    const refresh = () => {
      let keep = 0, body = null;
      try { body = document.getElementById('sceneBody'); keep = body ? body.scrollTop : 0; } catch(e){ keep = 0; }
      try { UI.renderWorld(true); } catch(e){ try { UI.renderWorld(); } catch(e2){} }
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
    };

    A.fx33ScratchBuy = (id) => {
      const r = S.scratchBuy(id);
      if (!r.ok){ try { if (typeof toast === 'function') toast('🎫 ' + (r.msg || '')); } catch(e){} }
      refresh();
    };
    A.fx33ScratchOpen = (i) => {
      S.scratchReveal(parseInt(i, 10));
      refresh();
    };
    A.fx33ScratchAll = () => {
      const r = S.scratchOpenAll();
      if (r && r.last){
        const net = self.num(r.last.net, 0);
        try {
          if (typeof toast === 'function'){
            toast(net > 0 ? '🎫 中奖 +' + net + '🪙' : net < 0 ? '🎫 净亏 ' + Math.abs(net) + '🪙' : '🎫 刚好回本');
          }
        } catch(e){}
      }
      refresh();
    };
    A.fx33Order = (side) => {
      const sym = (document.getElementById('fx33Sym') || {}).value || '';
      const qty = parseInt((document.getElementById('fx33Qty') || {}).value, 10) || 1;
      const px = parseFloat((document.getElementById('fx33Price') || {}).value) || 0;
      const r = S.order(sym, side === 'sell' ? 'sell' : 'buy', qty, px);
      if (!r.ok){ try { if (typeof toast === 'function') toast('📝 ' + (r.msg || '')); } catch(e){} }
      refresh();
    };
    A.fx33OrderCancel = (id) => {
      S.cancelOrder(id);
      refresh();
    };
    A.fx33ShortOpen = () => {
      const sym = (document.getElementById('fx33ShortSym') || {}).value || '';
      const qty = parseInt((document.getElementById('fx33ShortQty') || {}).value, 10) || 1;
      const r = S.short(sym, qty);
      if (!r.ok){ try { if (typeof toast === 'function') toast('📉 ' + (r.msg || '')); } catch(e){} }
      refresh();
    };
    A.fx33Cover = (sym) => {
      const r = S.cover(sym, 9999);
      if (r && r.ok){
        try { if (typeof toast === 'function') toast('📉 平仓 · ' + (r.pnl >= 0 ? '+' : '') + r.pnl + '🪙'); } catch(e){}
      } else if (r && r.msg){
        try { if (typeof toast === 'function') toast('📉 ' + r.msg); } catch(e){}
      }
      refresh();
    };
    A.fx33CrystalBuy = (id) => {
      S.buyCrystal(id);
      refresh();
    };
    A.fx33CashAll = () => {
      const r = S.F() ? S.F().cashAll() : { ok:false, msg:'' };
      if (!r || !r.ok){
        try { if (typeof toast === 'function') toast('💰 ' + ((r && r.msg) || '台面上没有钱')); } catch(e){}
      }
      refresh();
    };
    return true;
  },

  init(){
    const r = {
      casino:this.patchCasino(),
      exchange:this.patchExchange(),
      abyss:this.patchAbyssScene(),
      actions:this.installActions()
    };
    return r;
  }
};

if (typeof globalThis !== 'undefined') globalThis.UI33 = UI33;

try { UI33.init(); } catch(e){ try { console.error('[ui33 init]', e); } catch(e2){} }
