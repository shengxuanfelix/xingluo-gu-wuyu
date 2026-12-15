/* =========================================================
   ui27.js —— FX2.8「余波」· 界面层 UI31
   ---------------------------------------------------------
   加载位置：js/ui26.js 之后、js/boot.js 之前。
   只拼 HTML 与注册动作，规则全问 world27.js（FX31）。

   注入方式：和 UI28 一样按「生成串签名」比对整块替换。
   core.js 的 setHTML 有缓存，场景 html 没变时不会重建 sceneBody，
   若只在卡不存在时插入，玩家点完按钮界面会停在旧内容上。

   同时补一个老坑：深渊那颗「撤退」写的是 fx18Flee，
   而历史上只注册过 fx14Flee，点了没反应 —— 在这里补上转接。
   ========================================================= */
'use strict';

const UI31 = {
  _busy: false,
  _ticker: null,
  focus: '',
  sort: 'pct',
  SCENE: 'exchange',

  F(){ if (typeof FX31 !== 'undefined' && FX31) return FX31;
       return (typeof globalThis !== 'undefined' && globalThis.FX31) ? globalThis.FX31 : null; },
  Q(){ if (typeof FX29 !== 'undefined' && FX29) return FX29;
       return (typeof globalThis !== 'undefined' && globalThis.FX29) ? globalThis.FX29 : null; },
  U(){ return (typeof UI !== 'undefined' && UI) ? UI : null; },
  esc(s){
    return String(s == null ? '' : s).replace(/[&<>"']/g, c =>
      ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
  },
  t(k, d){ const F = this.F(); return F ? F.txt(k, d) : (d || ''); },
  body(){ return (typeof document !== 'undefined') ? document.getElementById('sceneBody') : null; },
  scene(){ try { return String(World.w().scene || ''); } catch(e){ return ''; } },
  coins(){ try { return Math.floor(Number(state.coins || 0)); } catch(e){ return 0; } },
  refresh(){ const U = this.U(); if (U && typeof U.renderWorld === 'function'){ try { U.renderWorld(true); } catch(e){} } },
  toast(s){ try { toast(s); } catch(e){} },
  b(act, label, id, id2, cls){
    return '<button class="btn-s ' + (cls || '') + '" data-act="' + this.esc(act) + '"' +
      ' data-id="' + this.esc(id == null ? '' : id) + '"' +
      ' data-id2="' + this.esc(id2 == null ? '' : id2) + '">' + this.esc(label) + '</button>';
  },

  /* ---------------- 一、交易所：消息 / 股息 / 批量 ---------------- */
  eventHTML(){
    const F = this.F(), Q = this.Q(); if (!F || !Q) return '';
    const e = F.marketEvent(F.day()); if (!e) return '';
    const div = (Q.log() || []).filter(x => x && x.t === 'div' && x.day === F.day())[0];
    let h = '<div class="card fx31-event">' +
      '<div class="card-t">' + this.esc(this.t('eventCard', '📰 镇上今天在传')) + '</div>' +
      '<div class="fx31-ev-title"><span>' + this.esc(e.em || '📰') + '</span><b>' +
        this.esc(e.title) + '</b></div>' +
      '<div class="fx31-ev-text">' + this.esc(e.text) + '</div>' +
      '<div class="fx31-kuru"><i>柜台</i>' + this.esc(e.kurumi || '') + '</div>' +
      '<div class="fx31-hint">' + this.esc(this.t('eventHint', '这些话会传到盘面上')) + '</div>';
    h += '<div class="fx31-div">' + this.esc(this.t('dividend', '过夜股息')) + '：' +
      (div ? ('<b class="up">+' + Math.round(Number(div.amount || 0)) + '🪙</b>')
           : '<span class="card-d">' + this.esc(this.t('divNone', '空仓过夜，没有股息。')) + '</span>') +
      '</div>';
    h += '<div class="fx31-btns">' +
      this.b('fx31SellWinners', this.t('batchWinners', '卖掉赚钱的'), '', '', 'gold') +
      this.b('fx31Clear', this.t('batchClear', '清仓'), '', '', '') +
      '</div></div>';
    return h;
  },

  /* ---------------- 二、交易所：久留美的连载 ---------------- */
  arcHTML(){
    const F = this.F(); if (!F) return '';
    const c = F.arcChapter(); if (!c) return '';
    const f = F.ensure() || {}, last = f.arc && f.arc.last;
    let h = '<div class="card fx31-arc">' +
      '<div class="card-t">' + this.esc(this.t('arcCard', '🕯️ 柜台上的话')) + '</div>';
    if (c.done){
      h += '<div class="fx31-arc-line">「你慢慢来。这地方天天开门。」</div>' +
        '<div class="fx31-hint">她把报价牌翻到新的一面，木头轻轻响了一声。</div>';
    } else {
      h += '<div class="fx31-arc-t">' + this.esc(c.em || '📒') + ' <b>' + this.esc(c.title) + '</b></div>';
      (c.lines || []).forEach(s => { h += '<div class="fx31-arc-line">' + this.esc(s) + '</div>'; });
      if (last && last.day === F.day()){
        h += '<div class="fx31-arc-answer"><span>↳</span>你' + this.esc(last.reply) + '。' +
          this.esc(last.answer) + '</div>';
      }
      h += '<div class="fx31-btns">';
      if (F.arcCanAdvance()) h += this.b('fx31Arc', this.t('arcNext', '再听一段'), '', '', 'gold');
      else h += '<button class="btn-s quiet" disabled>' + this.esc(this.t('arcToday', '今天先到这儿')) + '</button>';
      h += '</div>';
    }
    return h + '</div>';
  },

  /* ---------------- 三、余波 ---------------- */
  afterHTML(){
    const F = this.F(); if (!F) return '';
    const a = F.afterglowFor(); if (!a) return '';
    let h = '<div class="card fx31-after">' +
      '<div class="card-t">' + this.esc(this.t('afterCard', '🍂 后来听说的')) + '</div>' +
      '<div class="fx31-af-t">' + this.esc(a.em || '🍂') + ' <b>' + this.esc(a.title) + '</b>' +
        '<i>第 ' + this.esc(a.fromDay) + ' 天那回</i></div>';
    (a.lines || []).forEach(s => { h += '<div class="fx31-af-line">' + this.esc(s) + '</div>'; });
    if (a.choice >= 0){
      h += '<div class="fx31-af-answer"><span>↳</span>' + this.esc(a.answer) + '</div>';
    } else {
      h += '<div class="fx31-btns">';
      (a.opts || []).forEach((o, i) => {
        h += this.b('fx31AfterglowPick', o.label || '', a.key, String(i), i === 0 ? 'gold' : '');
      });
      h += '</div>';
    }
    return h + '</div>';
  },

  /* ---------------- 四、深渊：石阶上的字 + 手记 ---------------- */
  abyssHTML(){
    const F = this.F(); if (!F) return '';
    const n = F.abyssNote(); if (!n) return '';
    const j = F.journal() || [];
    let h = '<div class="card fx31-abyss">' +
      '<div class="card-t">' + this.esc(this.t('noteTitle', '石阶上的字')) + '</div>' +
      '<div class="fx31-ab-t">' + this.esc(n.em || '🕯️') + ' <b>' + this.esc(n.title) + '</b></div>';
    (n.lines || []).forEach(s => { h += '<div class="fx31-ab-line">' + this.esc(s) + '</div>'; });
    if (j.length){
      const r = j[0];
      h += '<div class="fx31-ab-last">' + this.esc(r.text || '') + '</div>';
    }
    h += '<div class="fx31-btns">' +
      this.b('fx31Journal', this.t('journalOpen', '翻一翻'), '', '', '') + '</div></div>';
    return h;
  },
  openJournal(){
    const F = this.F(), U = this.U();
    if (!F || !U || typeof U.openPicker !== 'function') return false;
    const list = F.journal();
    let h = '<div class="fx31-book">';
    if (!list.length){
      h += '<div class="fx31-empty">' + this.esc(this.t('journalEmpty', '还没下去过，本子空着。')) + '</div>';
    } else {
      list.forEach(r => {
        const why = r.reason === 'win' ? '走到头了' : (r.reason === 'lose' ? '没能上来' : '自己停下的');
        h += '<div class="fx31-book-row"><div class="fx31-book-t"><i>第 ' + this.esc(r.day) +
          ' 天</i><b>第 ' + this.esc(r.floor) + ' 层 · ' + this.esc(why) + '</b>' +
          '<span>进阶 ' + this.esc(r.asc) + '</span></div>' +
          '<div class="fx31-book-d">' + this.esc(r.text || '') + '</div></div>';
      });
    }
    h += '</div>';
    U.openPicker(this.t('journalCard', '📖 谷底手记'), h);
    const b = document.getElementById('pickerBody');
    if (b){ try { b.classList.add('tw-done'); } catch(e){} }
    return true;
  },

  /* =========================================================
     五、实时行情看板
     结构串刻意不含时间 / 价格，数字全部由 paintTape 填进
     [data-live] 节点 —— core.js 的 setHTML 有缓存，只有这样
     才不会每秒重建整块 DOM、把玩家弹回页面顶端。
     ========================================================= */
  Q29(){ if (typeof UI29 !== 'undefined' && UI29) return UI29;
         return (typeof globalThis !== 'undefined' && globalThis.UI29) ? globalThis.UI29 : null; },
  bt(k, d){ const F = this.F();
    const t = (F && F.D && F.D() && F.D().FX31_BOARD_TEXTS) || {};
    return t[k] || d || ''; },
  fmt(n, digits){
    const x = Number(n);
    return isFinite(x) ? x.toFixed(digits === undefined ? 2 : digits) : '--';
  },
  pctTxt(p){ const x = Number(p) * 100; return (x > 0 ? '+' : '') + x.toFixed(2) + '%'; },
  cls(p){ const x = Number(p); return x > 0.0005 ? 'up' : (x < -0.0005 ? 'down' : 'flat'); },
  focusSym(){
    const Q = this.Q(); if (!Q) return '';
    const list = Q.stocks();
    if (!list.length) return '';
    const hit = list.filter(s => s.sym === this.focus)[0];
    return hit ? hit.sym : list[0].sym;
  },
  tapeHTML(){
    const F = this.F(), Q = this.Q(); if (!F || !Q) return '';
    const list = Q.stocks(), focus = this.focusSym(), st = Q.stock(focus);
    let h = '<div class="card fx31-tape">' +
      '<div class="fx31-tp-head"><b>📈 ' + this.esc(this.bt('tapeTitle','实时行情')) +
        '</b><span class="fx31-live">' + this.esc(this.bt('live','LIVE')) + '</span>' +
        '<i data-live="clock">--:--:--</i></div>' +
      '<div class="fx31-tp-hint">' + this.esc(this.bt('tickHint','每 3 秒一跳 · 收盘价与日线一致')) + '</div>';

    /* 指数条 */
    h += '<div class="fx31-index"><div class="fx31-idx-main">' +
      '<span>' + this.esc(this.bt('index','山谷综合')) + '</span>' +
      '<b data-live="index">----</b><em data-live="idxChg">--</em><em data-live="idxPct">--</em></div>' +
      '<div class="fx31-idx-sub"><span>' + this.esc(this.bt('adv','涨')) +
        ' <b class="up" data-live="adv">-</b></span><span>' + this.esc(this.bt('dec','跌')) +
        ' <b class="down" data-live="dec">-</b></span><span>' + this.esc(this.bt('flat','平')) +
        ' <b data-live="flat">-</b></span><span>' + this.esc(this.bt('amount','成交额')) +
        ' <b data-live="amount">--</b></span></div>' +
      '<div class="fx31-idx-sub"><span>' + this.esc(this.bt('lead','领涨')) +
        ' <b data-live="lead">--</b></span><span>' + this.esc(this.bt('lag','领跌')) +
        ' <b data-live="lag">--</b></span><span class="fx31-state" data-live="state">--</span></div></div>';

    /* 突发 / 快讯 */
    h += '<div class="fx31-flash" data-live="flash">--</div>';

    /* 分时 */
    h += '<div class="fx31-chart"><div class="fx31-chart-t"><b data-live="focusName">' +
      this.esc((st && st.name) || focus) + '</b><span data-live="focusPrice">--</span>' +
      '<em data-live="focusPct">--</em></div>' +
      '<svg class="fx31-spark" viewBox="0 0 420 96" preserveAspectRatio="none" aria-hidden="true">' +
      '<line x1="0" y1="48" x2="420" y2="48" stroke="#d9cdb8" stroke-dasharray="4 4" stroke-width="1" />' +
      '<polyline data-live="avgLine" points="" fill="none" stroke="#c9a86a" stroke-width="1" />' +
      '<polyline data-live="line" points="" fill="none" stroke="#c0392b" stroke-width="2" />' +
      '</svg><div class="fx31-chart-f">' +
      '<span>' + this.esc(this.bt('open','今开')) + ' <b data-live="open">--</b></span>' +
      '<span>' + this.esc(this.bt('high','最高')) + ' <b data-live="high">--</b></span>' +
      '<span>' + this.esc(this.bt('low','最低')) + ' <b data-live="low">--</b></span>' +
      '<span>' + this.esc(this.bt('prevClose','昨收')) + ' <b data-live="prev">--</b></span>' +
      '</div></div>';

    /* 五档 */
    h += '<div class="fx31-depth"><div class="fx31-depth-t">' +
      this.esc(this.bt('depth','五档盘口')) + ' <span data-live="depthSym">' + this.esc(focus) +
      '</span></div><div class="fx31-depth-grid">';
    for (let i = 5; i >= 1; i--){
      h += '<div class="fx31-depth-row ask"><i>卖' + i + '</i><b data-board="ask:' + i + ':price">--</b>' +
        '<span data-board="ask:' + i + ':vol">--</span></div>';
    }
    for (let i = 1; i <= 5; i++){
      h += '<div class="fx31-depth-row bid"><i>买' + i + '</i><b data-board="bid:' + i + ':price">--</b>' +
        '<span data-board="bid:' + i + ':vol">--</span></div>';
    }
    h += '</div></div>';

    /* 行情表 */
    h += '<div class="fx31-quotes"><div class="fx31-qhead"><span>名称 / 代码</span><span>最新</span>' +
      '<span>幅度</span><span>涨跌</span><span>振幅</span><span>高 / 低</span><span>额</span><span></span></div>' +
      '<div class="fx31-qlist">';
    list.forEach(s => {
      h += '<div class="fx31-qrow" data-sym="' + this.esc(s.sym) + '">' +
        '<div class="fx31-qname"><b>' + this.esc(s.name) + '</b><i>' + this.esc(s.sym) + '</i>' +
        '<em class="fx31-tag" data-live="' + s.sym + ':tag"></em></div>' +
        '<b class="fx31-qprice" data-live="' + s.sym + ':price">--</b>' +
        '<b data-live="' + s.sym + ':pct">--</b>' +
        '<span data-live="' + s.sym + ':chg">--</span>' +
        '<span data-live="' + s.sym + ':amp">--</span>' +
        '<span class="fx31-qhl" data-live="' + s.sym + ':hl">--</span>' +
        '<span data-live="' + s.sym + ':amount">--</span>' +
        '<span class="fx31-qact">' +
          this.b('fx29Buy', this.bt('buy','买'), s.sym, '', 'gold') +
          this.b('fx31Focus', this.bt('focus','看盘口'), s.sym, '', 'quiet') +
        '</span></div>';
    });
    h += '</div></div>';

    /* 排序与操作 */
    h += '<div class="fx31-sort">' +
      this.b('fx31Sort', this.bt('sortPct','按涨幅'), 'pct', '', this.sort === 'pct' ? 'gold' : '') +
      this.b('fx31Sort', this.bt('sortDown','按跌幅'), 'down', '', this.sort === 'down' ? 'gold' : '') +
      this.b('fx31Sort', this.bt('sortVol','按成交额'), 'vol', '', this.sort === 'vol' ? 'gold' : '') +
      '</div><div class="fx31-btns">' +
      this.b('fx31Gossip', this.bt('gossip','和久留美聊聊盘子'), '', '', 'gold') +
      this.b('fx31SellWinners', this.t('batchWinners','卖掉赚钱的'), '', '', '') +
      this.b('fx31Clear', this.t('batchClear','清仓'), '', '', '') +
      '</div></div>';
    return h;
  },
  patchExchange(){
    const U29 = this.Q29();
    if (!U29 || typeof U29.exchangeHTML !== 'function' || U29.exchangeHTML._fx31Wrapped) return false;
    const self = this, orig = U29.exchangeHTML.bind(U29);
    const wrapped = function(){
      const base = String(orig()).split('报价牌 · 一天翻一次').join('报价牌 · 实时跳动');
      return self.tapeHTML() + base;
    };
    wrapped._fx31Wrapped = true;
    U29.exchangeHTML = wrapped;
    return true;
  },
  paintTape(){
    const F = this.F(); if (!F || typeof document === 'undefined') return false;
    const tape = document.querySelector('.fx31-tape');
    if (!tape) return false;
    const b = F.curBucket(), idx = F.indexInfo(b), rows = F.allRows(b), focus = this.focusSym();
    const q = rows.filter(x => x.sym === focus)[0] || rows[0];
    const set = (k, v, cls) => {
      tape.querySelectorAll('[data-live="' + k + '"]').forEach(el => {
        if (el.tagName.toLowerCase() === 'polyline') return;
        if (cls !== undefined){ el.classList.remove('up','down','flat'); el.classList.add(cls); }
        el.textContent = v;
      });
    };
    const d = new Date();
    set('clock', ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2) + ':' + ('0' + d.getSeconds()).slice(-2));
    set('index', this.fmt(idx.index), this.cls(idx.pct));
    set('idxChg', (idx.chg > 0 ? '+' : '') + this.fmt(idx.chg), this.cls(idx.pct));
    set('idxPct', this.pctTxt(idx.pct), this.cls(idx.pct));
    set('adv', String(idx.adv)); set('dec', String(idx.dec)); set('flat', String(idx.flat));
    set('amount', (idx.amount / 10000).toFixed(1) + '万');
    set('lead', idx.lead ? (idx.lead.name + ' ' + this.pctTxt(idx.lead.pct)) : '--', 'up');
    set('lag', idx.lag ? (idx.lag.name + ' ' + this.pctTxt(idx.lag.pct)) : '--', 'down');
    const stateTxt = { surge:this.bt('surge','暴涨'), plunge:this.bt('plunge','暴跌'),
      shock:'⚡ ' + this.bt('flash','突发'), up:'红盘', down:'绿盘', flat:this.bt('quiet','盘整') }[idx.state] || '--';
    set('state', stateTxt, this.cls(idx.pct));

    /* 快讯：突发优先，其次镇上消息 */
    const flash = tape.querySelector('[data-live="flash"]');
    if (flash){
      if (idx.shock){
        flash.className = 'fx31-flash on ' + idx.shock.tone;
        flash.innerHTML = '<b>' + this.esc(this.bt('flash','⚡ 突发')) + ' · ' +
          this.esc(idx.shock.em || '') + ' ' + this.esc(idx.shock.title) + '</b>' +
          '<span>' + this.esc(idx.shock.text) + '</span>' +
          '<i>久留美：' + this.esc(idx.shock.kurumi || '') + '</i>';
      } else {
        const ev = F.marketEvent(F.day());
        flash.className = 'fx31-flash';
        flash.innerHTML = '<b>' + this.esc(this.bt('noFlash','今天没有新消息')) + '</b>' +
          '<span>' + this.esc((ev && ev.em) || '') + ' ' + this.esc((ev && ev.title) || '') + '</span>' +
          '<i>' + this.esc((ev && ev.text) || '') + '</i>';
      }
    }

    /* 分时图 */
    if (q){
      set('focusName', q.name + ' ' + q.sym);
      set('focusPrice', this.fmt(q.price), this.cls(q.pct));
      set('focusPct', this.pctTxt(q.pct), this.cls(q.pct));
      set('open', this.fmt(q.open)); set('high', this.fmt(q.high));
      set('low', this.fmt(q.low)); set('prev', this.fmt(q.prev));
      set('depthSym', q.sym);
      const pts = q.spark.length > 1 ? q.spark : [q.prev, q.price];
      const lo = Math.min.apply(null, pts), hi = Math.max.apply(null, pts);
      const span = Math.max(0.02, hi - lo);
      /* 只画到当前盘中进度，右边留白 —— 开盘第一秒不该拉出一条横线 */
      const endX = Math.max(18, Math.min(420, b / 79 * 420));
      const xy = pts.map((v, i) => (i / (pts.length - 1) * endX).toFixed(1) + ',' +
        (88 - (v - lo) / span * 76).toFixed(1)).join(' ');
      const line = tape.querySelector('[data-live="line"]');
      const avg = tape.querySelector('[data-live="avgLine"]');
      const color = q.pct >= 0 ? '#c0392b' : '#2e8b57';
      if (line){ line.setAttribute('points', xy); line.setAttribute('stroke', color); }
      if (avg){
        const av = pts.reduce((s, v) => s + v, 0) / pts.length;
        const ay = 88 - (av - lo) / span * 76;
        avg.setAttribute('points', '0,' + ay.toFixed(1) + ' ' + endX.toFixed(1) + ',' + ay.toFixed(1));
      }
      const board = F.boardRows(q.sym, b);
      const fill = (side, arr) => tape.querySelectorAll('[data-board^="' + side + ':"]').forEach(el => {
        const parts = (el.getAttribute('data-board') || '').split(':');
        const row = arr.filter(x => x.n === Number(parts[1]))[0];
        if (!row) return;
        if (parts[2] === 'price'){
          el.textContent = this.fmt(row.price);
          el.className = row.price >= q.price ? 'up' : 'down';
        } else el.textContent = String(row.vol);
      });
      fill('ask', board.asks); fill('bid', board.bids);
    }

    /* 每支股票一行 */
    rows.forEach(r => {
      set(r.sym + ':price', this.fmt(r.price), this.cls(r.pct));
      set(r.sym + ':pct', this.pctTxt(r.pct), this.cls(r.pct));
      set(r.sym + ':chg', (r.chg > 0 ? '+' : '') + this.fmt(r.chg), this.cls(r.pct));
      set(r.sym + ':amp', this.pctTxt(r.amp));
      set(r.sym + ':hl', this.fmt(r.high, 1) + ' / ' + this.fmt(r.low, 1));
      set(r.sym + ':amount', (r.amount / 10000).toFixed(1) + '万');
      set(r.sym + ':tag', r.limitUp ? this.bt('limitUp','涨停') :
        (r.limitDown ? this.bt('limitDown','跌停') : (r.shock ? this.bt('flash','⚡') : '')));
    });

    /* 排序只在内存里换顺序，不动 DOM 结构 */
    const qlist = tape.querySelector('.fx31-qlist');
    if (qlist && this.sort){
      const rank = rows.slice().sort((a, c) => {
        if (this.sort === 'vol') return c.amount - a.amount;
        if (this.sort === 'down') return a.pct - c.pct;
        return c.pct - a.pct;
      });
      rank.forEach((r, i) => {
        const el = qlist.querySelector('[data-sym="' + r.sym + '"]');
        if (el) el.style.order = String(i);
      });
    }
    return true;
  },
  startTicker(){
    if (this._ticker) return false;
    const self = this, F = this.F();
    this._ticker = setInterval(() => {
      try {
        if (F) F.setBucket(F.bucket());
        if (self.scene() === self.SCENE) self.paintTape();
      } catch(e){}
    }, 1000);
    return true;
  },
  openGossip(){
    const F = this.F(), U = this.U();
    if (!F || !U || typeof U.openPicker !== 'function') return false;
    const g = F.gossipTopics(); if (!g) return false;
    const idx = F.indexInfo(F.curBucket());
    let h = '<div class="fx31-gossip"><div class="fx31-gos-t">' + this.esc(g.title) + '</div>' +
      '<div class="fx31-gos-sub">山谷综合 ' + this.fmt(idx.index) + '　' + this.pctTxt(idx.pct) +
      '　涨 ' + idx.adv + ' / 跌 ' + idx.dec + '</div>';
    (g.lines || []).forEach(s => { h += '<p class="fx31-gos-line">' + this.esc(s) + '</p>'; });
    if (idx.shock) h += '<p class="fx31-gos-flash">⚡ ' + this.esc(idx.shock.title) + '　' + this.esc(idx.shock.kurumi || '') + '</p>';
    h += '<div class="fx31-gos-topics">';
    (g.topics || []).forEach(t => {
      h += this.b('fx31GossipTopic', t.label, t.id, '', 'gold');
    });
    h += '</div></div>';
    U.openPicker(this.bt('gossipTitle','📈 柜台边的闲话'), h);
    const b = document.getElementById('pickerBody');
    if (b){ try { b.classList.add('tw-done'); } catch(e){} }
    return true;
  },
  openGossipTopic(id){
    const F = this.F(), U = this.U();
    if (!F || !U || typeof U.openPicker !== 'function') return false;
    const a = F.gossipAnswer(id);
    if (!a.ok){ this.toast(a.msg); return false; }
    let h = '<div class="fx31-gossip"><div class="fx31-gos-t">' + this.esc(a.label) + '</div>';
    (a.lines || []).forEach(s => { h += '<p class="fx31-gos-line">' + this.esc(s) + '</p>'; });
    h += '<div class="fx31-gos-answer"><span>↳</span>' + this.esc(a.answer) + '</div>' +
      '<div class="fx31-btns">' + this.b('fx31Gossip', this.bt('back','再聊个别的'), '', '', '') +
      '</div></div>';
    U.openPicker(this.bt('gossipTitle','📈 柜台边的闲话'), h);
    const b = document.getElementById('pickerBody');
    if (b){ try { b.classList.add('tw-done'); } catch(e){} }
    return true;
  },

  /* ---------------- 六、注入 ---------------- */
  syncCard(sel, html){
    const body = this.body();
    if (!body) return false;
    const old = body.querySelector(sel);
    if (!html){
      if (old && old.parentNode){ old.parentNode.removeChild(old); return true; }
      return false;
    }
    if (old && old._fx31HTML === html) return false;
    if (old) old.outerHTML = html;
    else body.insertAdjacentHTML('beforeend', html);
    const fresh = body.querySelector(sel);
    if (fresh) fresh._fx31HTML = html;
    return true;
  },
  tick(){
    if (this._busy || typeof document === 'undefined') return false;
    if (!this.body()) return false;
    this._busy = true;
    try {
      const sc = this.scene();
      const isEx = sc === this.SCENE;
      const isAbyss = sc === 'abyss';
      this.syncCard('.fx31-event', isEx ? this.eventHTML() : '');
      this.syncCard('.fx31-arc', isEx ? this.arcHTML() : '');
      this.syncCard('.fx31-after', (!isEx && !isAbyss) ? this.afterHTML() : '');
      this.syncCard('.fx31-abyss', isAbyss ? this.abyssHTML() : '');
      if (isEx) this.paintTape();
      return true;
    } finally { this._busy = false; }
  },

  /* ---------------- 六、动作 ---------------- */
  registerActions(){
    const U = this.U(); if (!U) return false;
    if (!U.actions || typeof U.actions !== 'object') U.actions = {};
    const A = U.actions, self = this, F = this.F();

    /* 老坑：深渊「撤退」按钮写的是 fx18Flee，历史上只注册了 fx14Flee */
    A.fx18Flee = () => {
      if (typeof A.fx14Flee === 'function'){
        A.fx14Flee();
        self.toast(self.t('fleeDone', '先上来吧，层数给你留着。'));
      } else {
        let r = { ok:false };
        try { r = FX18.flee(); } catch(e){}
        if (r && r.ok === false) self.toast(r.msg || '现在不在下潜');
        try { hideSheets(); } catch(e){}
        self.refresh();
      }
    };

    A.fx31SellWinners = () => {
      const r = F.batchSell('winners');
      self.toast(r.text); if (r.ok){ try { Sound.play('sell'); } catch(e){} }
      self.refresh();
    };
    A.fx31Clear = () => {
      const r = F.batchSell('clear');
      self.toast(r.text); if (r.ok){ try { Sound.play('sell'); } catch(e){} }
      self.refresh();
    };
    A.fx31Arc = () => {
      const r = F.advanceArc();
      if (!r.ok){ self.toast(r.msg || self.t('arcToday', '今天先到这儿')); return; }
      self.refresh();
    };
    A.fx31AfterglowPick = (key, idx) => {
      const r = F.answerAfterglow(key, idx);
      if (!r.ok){ if (r.msg) self.toast(r.msg); return; }
      self.refresh();
    };
    A.fx31Journal = () => self.openJournal();
    A.fx31Sort = (mode) => {
      self.sort = (mode === 'down' || mode === 'vol') ? mode : 'pct';
      self.refresh();
    };
    A.fx31Focus = (sym) => { self.focus = String(sym || ''); self.refresh(); };
    A.fx31Gossip = () => self.openGossip();
    A.fx31GossipTopic = (id) => self.openGossipTopic(id);
    return true;
  },

  init(){
    const r = { actions:false, hook:false, exchange:false, ticker:false };
    try { r.actions = this.registerActions(); } catch(e){ console.error('[fx31 actions]', e); }
    try { r.exchange = this.patchExchange(); } catch(e){ console.error('[fx31 exchange]', e); }
    try { r.ticker = this.startTicker(); } catch(e){ console.error('[fx31 ticker]', e); }
    const self = this, tick = () => { try { self.tick(); } catch(e){} };
    try {
      const U = this.U();
      if (U && Array.isArray(U.afterRender)){ U.afterRender.push(tick); r.hook = true; }
    } catch(e){}
    try { Hooks.on('render', tick); } catch(e){}
    try { Hooks.on('loaded', () => setTimeout(tick, 320)); } catch(e){}
    try { Hooks.on('newDay', () => setTimeout(tick, 160)); } catch(e){}
    try { Hooks.on('sceneSwitch', () => setTimeout(tick, 120)); } catch(e){}
    return r;
  }
};

if (typeof globalThis !== 'undefined') globalThis.UI31 = UI31;
try { UI31.init(); } catch(e){ console.error('[UI31 init]', e); }
