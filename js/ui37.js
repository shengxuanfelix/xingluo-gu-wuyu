/* =========================================================
   ui33.js → ui37.js —— FX3.4「盘口之外」界面层（UI37）
   两张卡，都挂在交易所页面 .fx31-tape 之后：
   · 走势：日K / 折线 二选一
   · 久留美的借条：倍率下单、持仓、借钱还钱

   注意：UI32 已被 js/ui28.js 占用，本层叫 UI37。
   ========================================================= */
'use strict';

const UI37 = {
  _busy: false,
  _timer: null,
  _beat: 0,
  side: 'long',
  qty: 10,
  lev: 2,

  S(){
    if (typeof FX37 !== 'undefined' && FX37) return FX37;
    return (typeof globalThis !== 'undefined' && globalThis.FX37) ? globalThis.FX37 : null;
  },
  U(){ return (typeof UI !== 'undefined' && UI) ? UI : null; },
  num(v, d){ const n = Number(v); return isFinite(n) ? n : (d === undefined ? 0 : n); },
  esc(s){
    return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({
      '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'
    }[c]));
  },
  txt(k, d){ const S = this.S(); return S ? S.txt(k, d) : (d || ''); },
  fmt(k, v, d){ const S = this.S(); return S ? S.fmt(k, v, d) : (d || ''); },
  money(v){ const n = this.num(v, 0); return (Math.round(n * 100) / 100).toFixed(2); },
  pct(v){ const x = this.num(v, 0) * 100; return (x > 0 ? '+' : '') + x.toFixed(2) + '%'; },
  cls(v){ const x = this.num(v, 0); return x > 0.0005 ? 'up' : (x < -0.0005 ? 'down' : 'flat'); },
  scene(){ try { return String(World.w().scene || ''); } catch(e){ return ''; } },

  mode(){
    const S = this.S();
    const f = S ? S.ensure() : null;
    return (f && f.mode === 'line') ? 'line' : 'k';
  },
  setMode(m){
    const S = this.S(); if (!S) return;
    const f = S.ensure(); if (f) f.mode = (m === 'line') ? 'line' : 'k';
  },
  focusSym(){
    let sym = '';
    try {
      if (typeof UI31 !== 'undefined' && UI31 && typeof UI31.focusSym === 'function')
        sym = String(UI31.focusSym() || '');
    } catch(e){ sym = ''; }
    const S = this.S();
    if (!sym && S){ const list = S.stocks(); sym = list.length ? list[0].sym : ''; }
    return sym;
  },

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
    this.mount();
  },

  /* ---------------- 走势 ---------------- */
  svgCandles(ser){
    const W = 420, H = 150, padT = 8, padB = 18, padL = 4, padR = 38;
    const plotW = W - padL - padR, plotH = H - padT - padB;
    let hi = this.num(ser.hi, 0), lo = this.num(ser.lo, 0);
    if (!(hi > 0) || !(lo > 0) || hi <= lo){ hi = lo + 1; lo = Math.max(0, lo - 1); }
    const gap = (hi - lo) * 0.08;
    hi += gap; lo = Math.max(0, lo - gap);
    const y = v => padT + (hi - v) / (hi - lo) * plotH;
    const bars = ser.bars || [];
    const n = bars.length || 1;
    const step = plotW / n;
    const bodyW = Math.max(1.4, Math.min(9, step * 0.62));

    let s = '<svg class="fx37-svg" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none">';
    /* 三条参考线 */
    [0.25, 0.5, 0.75].forEach(t => {
      const yy = (padT + plotH * t).toFixed(1);
      s += '<line x1="' + padL + '" y1="' + yy + '" x2="' + (padL + plotW) + '" y2="' + yy +
           '" class="fx37-grid"/>';
    });
    bars.forEach((b, i) => {
      const cx = padL + step * (i + 0.5);
      const o = this.num(b.o, 0), c = this.num(b.c, 0);
      const h = this.num(b.h, Math.max(o, c)), l = this.num(b.l, Math.min(o, c));
      const up = c >= o;
      const k = up ? 'up' : 'dn';
      s += '<line x1="' + cx.toFixed(1) + '" y1="' + y(h).toFixed(1) + '" x2="' + cx.toFixed(1) +
           '" y2="' + y(l).toFixed(1) + '" class="fx37-wick ' + k + '"/>';
      const top = y(Math.max(o, c));
      const bh = Math.max(1, Math.abs(y(o) - y(c)));
      s += '<rect x="' + (cx - bodyW / 2).toFixed(1) + '" y="' + top.toFixed(1) + '" width="' +
           bodyW.toFixed(1) + '" height="' + bh.toFixed(1) + '" class="fx37-bar ' + k + '"/>';
    });
    /* 右侧刻度 */
    s += '<text x="' + (W - padR + 4) + '" y="' + (padT + 8) + '" class="fx37-axis">' + this.money(hi) + '</text>';
    s += '<text x="' + (W - padR + 4) + '" y="' + (padT + plotH * 0.5 + 4) + '" class="fx37-axis">' +
         this.money((hi + lo) / 2) + '</text>';
    s += '<text x="' + (W - padR + 4) + '" y="' + (padT + plotH - 2) + '" class="fx37-axis">' + this.money(lo) + '</text>';
    s += '</svg>';
    return s;
  },

  svgLine(ser){
    const W = 420, H = 150, padT = 8, padB = 18, padL = 4, padR = 38;
    const plotW = W - padL - padR, plotH = H - padT - padB;
    let hi = this.num(ser.hi, 0), lo = this.num(ser.lo, 0);
    if (!(hi > 0) || !(lo > 0) || hi <= lo){ hi = lo + 1; lo = Math.max(0, lo - 1); }
    const gap = (hi - lo) * 0.08;
    hi += gap; lo = Math.max(0, lo - gap);
    const y = v => padT + (hi - v) / (hi - lo) * plotH;
    const bars = ser.bars || [];
    const n = bars.length;
    const step = plotW / Math.max(1, n);
    let pts = '', first = 0, last = 0;
    bars.forEach((b, i) => {
      const cx = padL + step * (i + 0.5);
      const cy = y(this.num(b.c, 0));
      pts += (i ? ' ' : '') + cx.toFixed(1) + ',' + cy.toFixed(1);
      if (!i) first = cy;
      last = cy;
    });
    const tone = this.num(ser.chg, 0) >= 0 ? 'up' : 'dn';
    let s = '<svg class="fx37-svg" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none">';
    [0.25, 0.5, 0.75].forEach(t => {
      const yy = (padT + plotH * t).toFixed(1);
      s += '<line x1="' + padL + '" y1="' + yy + '" x2="' + (padL + plotW) + '" y2="' + yy + '" class="fx37-grid"/>';
    });
    if (n > 1){
      s += '<polyline points="' + pts + '" fill="none" class="fx37-line ' + tone + '"/>';
      const lx = (padL + step * (n - 0.5)).toFixed(1);
      s += '<circle cx="' + lx + '" cy="' + last.toFixed(1) + '" r="2.6" class="fx37-dot ' + tone + '"/>';
    }
    s += '<text x="' + (W - padR + 4) + '" y="' + (padT + 8) + '" class="fx37-axis">' + this.money(hi) + '</text>';
    s += '<text x="' + (W - padR + 4) + '" y="' + (padT + plotH * 0.5 + 4) + '" class="fx37-axis">' +
         this.money((hi + lo) / 2) + '</text>';
    s += '<text x="' + (W - padR + 4) + '" y="' + (padT + plotH - 2) + '" class="fx37-axis">' + this.money(lo) + '</text>';
    return s + '</svg>';
  },

  chartHTML(ser){
    const mode = this.mode();
    const st = this.S() ? this.S().stock(ser.sym) : null;
    const name = (st && st.name) || ser.sym;
    let h = '<div class="fx37-head"><b>📊 ' + this.esc(this.txt('chart_title', '走势')) +
      ' · ' + this.esc(name) + '</b><i>' + this.esc(ser.sym) + '</i>' +
      '<span class="fx37-chg ' + this.cls(ser.chg) + '">' + this.pct(ser.chg) + '</span>';
    h += '<span class="fx37-modes">' +
      '<button class="btn-s' + (mode === 'k' ? ' on' : '') + '" data-act="fx37Mode" data-id="k">' +
        this.esc(this.txt('mode_k', '日K')) + '</button>' +
      '<button class="btn-s' + (mode === 'line' ? ' on' : '') + '" data-act="fx37Mode" data-id="line">' +
        this.esc(this.txt('mode_line', '折线')) + '</button></span></div>';
    h += '<div class="fx37-note">' + this.esc(this.txt(mode === 'k' ? 'note_k' : 'note_line', '')) + '</div>';
    if (!ser.bars || !ser.bars.length){
      h += '<div class="fx37-empty">' + this.esc(this.txt('no_bars', '')) + '</div>';
      return h;
    }
    h += mode === 'k' ? this.svgCandles(ser) : this.svgLine(ser);
    h += '<div class="fx37-stats">' +
      '<span>' + this.esc(this.fmt('range', { n:ser.days }, '')) + '</span>' +
      '<span>' + this.esc(this.txt('hi', '最高')) + ' <b>' + this.money(ser.hi) + '</b></span>' +
      '<span>' + this.esc(this.txt('lo', '最低')) + ' <b>' + this.money(ser.lo) + '</b></span>' +
      '</div>';
    return h;
  },

  /* ---------------- 借条 ---------------- */
  deskHTML(){
    const S = this.S(); if (!S) return '';
    const f = S.ensure();
    const pos = S.posList();
    const sc = this.num((typeof state !== 'undefined' ? state.coins : 0), 0);
    const sym = this.focusSym();
    const st = sym ? S.stock(sym) : null;
    const name = (st && st.name) || sym || '—';
    const cur = sym ? S.markPrice(sym, false) : 0;

    /* 倍率自动落到最大可用 */
    if (!S.levUnlocked(this.lev)) this.lev = S.bestLev();
    const row = S.levRow(this.lev) || { x:1, mmr:0.1, rate:0 };
    const lev = this.num(row.x, 1);
    const notional = cur * this.qty;
    const margin = Math.max(1, Math.round(notional / lev));
    const probe = { n:this.qty, open:cur, margin:margin, lev:lev, mmr:this.num(row.mmr, 0.08), side:this.side };
    const liq = S.liqPrice(probe);
    const dist = (liq > 0 && cur > 0) ? (this.side === 'short' ? (liq - cur) / cur : (cur - liq) / cur) : 0;

    let h = '<div class="fx37-dhead"><b>🧾 ' + this.esc(this.txt('desk_title', '')) + '</b></div>';
    h += '<div class="fx37-note">' + this.esc(this.txt('desk_sub', '')) + '</div>';

    /* 标的 */
    h += '<div class="fx37-sym"><span>' + this.esc(name) + '</span><i>' + this.esc(sym) + '</i>' +
      '<b class="' + this.cls(0) + '">' + this.money(cur) + ' 🪙</b></div>';

    /* 方向 */
    h += '<div class="fx37-btns">' +
      '<button class="btn-s' + (this.side === 'long' ? ' on' : '') + '" data-act="fx37Side" data-id="long">' +
        this.esc(this.txt('side_long', '做多')) + '</button>' +
      '<button class="btn-s' + (this.side === 'short' ? ' on' : '') + '" data-act="fx37Side" data-id="short">' +
        this.esc(this.txt('side_short', '做空')) + '</button></div>';

    /* 倍率 */
    h += '<div class="fx37-btns fx37-levs">';
    S.levTable().forEach(L => {
      const x = this.num(L.x, 1);
      const open = S.levUnlocked(x);
      const on = x === lev;
      h += '<button class="btn-s' + (on ? ' on' : '') + (open ? '' : ' off') + '"' +
        (open ? ' data-act="fx37Lev" data-id="' + x + '"' : ' data-act="fx37LevLocked" data-id="' + x + '"') +
        '>' + x + '×</button>';
    });
    h += '</div>';
    h += '<div class="fx37-quote">' + this.esc(row.line || '') + '</div>';

    /* 数量 */
    h += '<div class="fx37-btns">';
    [5, 10, 20, 50].forEach(n => {
      h += '<button class="btn-s' + (n === this.qty ? ' on' : '') + '" data-act="fx37Qty" data-id="' + n + '">' + n + '</button>';
    });
    h += '</div>';

    /* 预览 */
    h += '<div class="fx37-preview">' +
      '<div><span>' + this.esc(this.txt('margin', '保证金')) + '</span><b class="' +
        (sc < margin ? 'down' : '') + '">' + margin + ' 🪙</b></div>' +
      '<div><span>' + this.esc(this.txt('notional', '仓位')) + '</span><b>' + this.money(notional) + ' 🪙</b></div>' +
      '<div><span>' + this.esc(this.txt('liq_at', '强平')) + '</span><b>' + this.money(liq) + '</b></div>' +
      '<div><span>' + this.esc(this.txt('dist', '离强平')) + '</span><b class="' +
        (dist < 0.06 ? 'down' : '') + '">' + (Math.abs(dist) * 100).toFixed(2) + '%</b></div>' +
      '</div>';
    h += '<div class="fx37-foot"><button class="btn gold" data-act="fx37Open">' +
      this.esc(this.txt('btn_open', '开这一单')) + '</button>' +
      (pos.length ? '<button class="btn-s" data-act="fx37CloseAll">' +
        this.esc(this.txt('close_all', '全平')) + '</button>' : '') + '</div>';

    /* 持仓 */
    h += '<div class="fx37-post">' + this.esc(this.txt('holds', '手上的仓')) + ' · ' + pos.length + '</div>';
    if (!pos.length){
      h += '<div class="fx37-empty">' + this.esc(this.txt('empty', '手上没有仓。')) + '</div>';
    } else {
      pos.forEach(p => {
        const bad = p.dist > 0 && p.dist < 0.06;
        h += '<div class="fx37-pos' + (bad ? ' danger' : '') + '">' +
          '<div class="fx37-pos-l"><b>' + this.esc(p.name) + '</b>' +
            '<i>' + (p.side === 'short' ? this.esc(this.txt('side_short', '做空')) : this.esc(this.txt('side_long', '做多'))) +
            ' · ' + p.lev + '× · ' + p.n + '</i></div>' +
          '<div class="fx37-pos-m"><span>' + this.money(p.open) + ' → ' + this.money(p.cur) + '</span>' +
            '<b class="' + this.cls(p.pnl) + '">' + (p.pnl >= 0 ? '+' : '') + this.money(p.pnl) +
            ' (' + this.pct(p.pnlPct) + ')</b></div>' +
          '<div class="fx37-pos-r"><span>' + this.esc(this.txt('liq_at', '强平')) + ' ' + this.money(p.liq) + '</span>' +
            '<button class="btn-s" data-act="fx37Close" data-id="' + this.esc(p.id) + '">' +
            this.esc(this.txt('btn_close', '平')) + '</button></div>' +
          '</div>';
      });
    }

    /* 借条 */
    const L = S.loanInfo();
    h += '<div class="fx37-loan">';
    h += '<div class="fx37-loan-t">🪙 ' + this.esc(this.txt('loan_title', '借钱')) +
      '<span>' + this.esc(this.fmt('loan_credit', { c:L.credit }, '')) + '</span></div>';
    if (L.owed > 0){
      h += '<div class="fx37-loan-lines">' +
        '<span>' + this.esc(this.fmt('loan_owed', { n:L.owed }, '')) + '</span>' +
        '<span>' + this.esc(this.fmt('loan_rate', { r:(L.rate * 100).toFixed(1) }, '')) + '</span>' +
        '<span' + (L.late > 0 ? ' class="down"' : '') + '>' +
          (L.late > 0 ? this.esc(this.fmt('loan_late', { d:L.late }, ''))
                      : this.esc(this.fmt('loan_due', { d:L.daysLeft }, ''))) + '</span></div>';
    } else {
      h += '<div class="fx37-loan-lines"><span>' + this.esc(this.txt('loan_none', '')) + '</span>' +
        '<span>' + this.esc(this.fmt('loan_limit', { n:L.left }, '')) + '</span></div>';
    }
    h += '<div class="fx37-btns">';
    [200, 500, 1000].forEach(n => {
      h += '<button class="btn-s' + (L.left < n ? ' off' : '') + '" data-act="fx37Borrow" data-id="' + n + '">' +
        this.esc(this.fmt('loan_borrow', { n:n }, '')) + '</button>';
    });
    h += '</div>';
    if (L.owed > 0){
      h += '<div class="fx37-btns">' +
        '<button class="btn-s" data-act="fx37Repay" data-id="200">' +
          this.esc(this.fmt('loan_repay', { n:200 }, '')) + '</button>' +
        '<button class="btn-s" data-act="fx37Repay" data-id="all">' +
          this.esc(this.txt('loan_repay_all', '还清')) + '</button></div>';
    }
    h += '</div>';
    return h;
  },

  /* ---------------- 挂载 ---------------- */
  paintChart(el){
    const S = this.S(); if (!S || !el) return;
    const sym = this.focusSym();
    if (!sym) return;
    const ser = S.series(sym, S.cfg('chartDays', 40));
    const sig = [this.mode(), sym, ser.bars.length, ser.last, ser.chg.toFixed(4)].join('|');
    if (el.getAttribute('data-sig') === sig) return;
    el.setAttribute('data-sig', sig);
    el.innerHTML = this.chartHTML(ser);
  },

  paintDesk(el){
    const S = this.S(); if (!S || !el) return;
    el.innerHTML = this.deskHTML();
  },

  mount(){
    if (this._busy) return false;
    if (typeof document === 'undefined') return false;
    if (this.scene() !== 'exchange') return false;
    const body = document.getElementById('sceneBody');
    if (!body) return false;
    const tape = body.querySelector('.fx31-tape');
    if (!tape) return false;
    this._busy = true;
    try {
      let chart = body.querySelector('.fx37-chart');
      if (!chart){
        chart = document.createElement('div');
        chart.className = 'card fx37-chart';
        tape.insertAdjacentElement('afterend', chart);
      }
      let desk = body.querySelector('.fx37-desk');
      if (!desk){
        desk = document.createElement('div');
        desk.className = 'card fx37-desk';
        chart.insertAdjacentElement('afterend', desk);
      }
      this.paintChart(chart);
      this.paintDesk(desk);
      return true;
    } finally { this._busy = false; }
  },

  /* 盘中爆仓：人在交易所时才盯，别的地方不打断玩家 */
  watch(){
    const S = this.S(); if (!S) return;
    if (this.scene() !== 'exchange') return;
    const f = S.ensure();
    if (!f || !f.pos.length) return;
    S.checkLiq(true);
  },

  startTimer(){
    if (this._timer) return false;
    this._timer = setInterval(() => {
      try {
        this._beat++;
        if (this.scene() !== 'exchange') return;
        this.mount();
        if (this._beat % 2 === 0) this.watch();
      } catch(e){}
    }, 1200);
    return true;
  },

  /* ---------------- actions ---------------- */
  installActions(){
    if (typeof UI === 'undefined' || !UI.actions) return false;
    const A = UI.actions, self = this, S = this.S();
    const talk = (r) => {
      try {
        if (typeof toast === 'function'){
          const base = (r && r.msg) || '';
          const line = (r && r.talk) || '';
          toast(base + (line ? '　' + line : ''));
        }
      } catch(e){}
    };
    A.fx37Mode = (m) => { self.setMode(m); self.refresh(); };
    A.fx37Side = (s) => { self.side = (s === 'short') ? 'short' : 'long'; self.refresh(); };
    A.fx37Lev = (x) => { self.lev = S.normLev(x); self.refresh(); };
    A.fx37LevLocked = (x) => {
      const row = S.levRow(x) || {};
      try { if (typeof toast === 'function') toast('🤝 ' + self.fmt('lev_locked', { lv:S.num(row.lv, 1) }, '')); } catch(e){}
    };
    A.fx37Qty = (n) => { self.qty = Math.max(1, Math.min(999, Math.floor(S.num(n, 10)))); self.refresh(); };
    A.fx37Open = () => {
      const sym = self.focusSym();
      const r = S.open(sym, self.side, self.qty, self.lev);
      if (!r.ok){ try { if (typeof toast === 'function') toast(r.msg || '开不了'); } catch(e){} return; }
      talk(r);
      try { Sound.play('coin'); } catch(e){}
      self.refresh();
    };
    A.fx37Close = (id) => {
      const r = S.close(id);
      if (!r.ok){ try { if (typeof toast === 'function') toast(r.msg || ''); } catch(e){} return; }
      talk(r);
      self.refresh();
    };
    A.fx37CloseAll = () => {
      const r = S.closeAll();
      if (!r.ok){ try { if (typeof toast === 'function') toast(self.txt('empty', '')); } catch(e){} return; }
      try { if (typeof toast === 'function') toast('平掉 ' + r.n + ' 张 · ' + (r.pnl >= 0 ? '+' : '') + r.pnl + ' 🪙'); } catch(e){}
      self.refresh();
    };
    A.fx37Borrow = (n) => { const r = S.borrow(n); talk(r); self.refresh(); };
    A.fx37Repay = (n) => { const r = S.repay(n); talk(r); self.refresh(); };
    return true;
  },

  init(){
    const r = { actions:false, timer:false, hook:false };
    try { r.actions = this.installActions(); } catch(e){ console.error('[ui37 actions]', e); }
    try { r.timer = this.startTimer(); } catch(e){ console.error('[ui37 timer]', e); }
    const self = this, tick = () => { try { self.mount(); } catch(e){} };
    try {
      if (typeof Hooks !== 'undefined' && Hooks && typeof Hooks.on === 'function'){
        Hooks.on('render', tick);
        Hooks.on('loaded', () => setTimeout(tick, 360));
        Hooks.on('sceneSwitch', () => setTimeout(tick, 140));
        r.hook = true;
      }
    } catch(e){}
    try {
      if (typeof UI !== 'undefined' && UI && Array.isArray(UI.afterRender)) UI.afterRender.push(tick);
    } catch(e){}
    return r;
  }
};

if (typeof globalThis !== 'undefined') globalThis.UI37 = UI37;

try { UI37.init(); } catch(e){ try { console.error('[ui37 init]', e); } catch(e2){} }
