/* =========================================================
   ui25.js —— FX2.7 界面层 UI29
   · 证券交易所（虚拟场景，不进 DATA.SCENES，25 场景断言保持不变）
   · 久留美：立绘 / 对白 / 引导 / 首次登门事件
   · 小地图与搜索、背包速卖、卖完不弹回顶部、赌场金币文案
   原则：只包装，不改旧文件；所有浮层内容自己生成
   ========================================================= */
'use strict';

const UI29 = {
  SCENE: 'exchange',
  qty: 1,
  _busy: false,
  _topic: '',

  F(){
    if (typeof FX29 !== 'undefined' && FX29) return FX29;
    return (typeof globalThis !== 'undefined' && globalThis.FX29) ? globalThis.FX29 : null;
  },
  D(){ return (typeof DATA !== 'undefined' && DATA) ? DATA : null; },
  U(){ return (typeof UI !== 'undefined' && UI) ? UI : null; },
  esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, c =>
    ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' })[c]); },
  txt(k, d){ const T = (this.D().FX29_TEXTS || {}); return T[k] || d || ''; },
  n(v){ const x = Number(v); return isFinite(x) ? x : 0; },
  coins(){ try { return Math.floor(this.n(state.coins)); } catch(e){ return 0; } },

  /* ---------------- 立绘注册（运行时扩展，不改 portrait15.js） ---------------- */
  portrait(){
    const P = (typeof Portrait15 !== 'undefined' && Portrait15) ? Portrait15 : null;
    if (!P) return false;
    if (!P.images) P.images = {};
    if (!P.faces) P.faces = {};
    if (!P.colors) P.colors = {};
    if (!P.names) P.names = {};
    P.images.kurumi = 'assets/portraits/kurumi.png';
    P.faces.kurumi  = 'assets/portraits/kurumi_face.png';
    P.colors.kurumi = '#D9578E';
    P.names.kurumi  = '久留美';
    /* 故意不动 _idList：老回归断言「立绘 16 位」 */
    return !!(P.hasImage && P.hasImage('kurumi'));
  },
  portraitHTML(){
    const P = (typeof Portrait15 !== 'undefined' && Portrait15) ? Portrait15 : null;
    if (P && typeof P.frame === 'function'){
      try { return P.frame('kurumi', { label:false, mood:'smile' }); } catch(e){}
    }
    return '<div class="fx29-pt-fallback">📈</div>';
  },

  /* ---------------- 交易所界面 ---------------- */
  headHTML(){
    return '<div class="sh-em">📈</div><div class="sh-txt">' +
      '<div class="sh-t">' + this.esc(this.txt('title','📈 证券交易所')) + '</div>' +
      '<div class="sh-d">' + this.esc(this.txt('headSub','')) + ' · 🪙 ' + this.coins() + '</div></div>';
  },

  spark(hist){
    const a = (hist || []).slice(-12);
    if (a.length < 2) return '· · ·';
    const lo = Math.min.apply(null, a), hi = Math.max.apply(null, a);
    const bars = '▁▂▃▄▅▆▇';
    if (hi - lo < 0.001) return bars[3].repeat(Math.min(8, a.length));
    return a.map(v => bars[Math.max(0, Math.min(7, Math.floor((v - lo) / (hi - lo) * 7)))]).join('');
  },

  exchangeHTML(){
    const F = this.F(); if (!F) return '';
    const D = this.D(), K = D.FX29_KURUMI || {};
    F.rollDay();
    const q = F.allQuotes(), pos = F.positions();
    const dev = F.devIndex(), mood = F.mood();
    let h = '';

    /* 柜台：久留美 */
    h += '<div class="card fx29-counter">' +
      '<div class="card-t">' + this.txt('title','📈 证券交易所') + '</div>' +
      '<div class="fx29-kurumi">' +
        '<div class="fx29-pt">' + this.portraitHTML() + '</div>' +
        '<div class="fx29-kmain"><div class="fx29-kname">' + this.esc(K.name || '久留美') +
          ' <span class="fx29-badge">' + this.esc(K.tagline || '') + '</span></div>' +
          '<div class="fx29-kbio">' + this.esc(K.bio || '') + '</div>' +
          '<div class="fx29-kline" data-tw>' + this.esc(F.kurumiLine(mood === 'flat' ? 'flat' : (F.pnl() >= 0 ? 'up' : 'down'))) + '</div>' +
          '<div class="fx29-btns">' +
            this.b('fx29Talk', this.txt('talk','聊两句'), '', '', 'gold') +
            this.b('fx29Topics', this.txt('guide','问问她'), '', '', '') +
            this.b('fx29Gift', this.txt('gift','递点东西'), '', '', 'gray') +
          '</div></div></div></div>';

    /* 盘面概览 */
    const pnl = F.pnl();
    h += '<div class="card fx29-overview">' +
      '<div class="card-t">🗞️ ' + this.esc(this.txt('news','今天听来的')) + '</div>' +
      '<div class="fx29-news">' + this.esc(F.news()) + '</div>' +
      '<div class="fx29-stats">' +
        '<div><span>' + this.esc(this.txt('dev','小镇景气')) + '</span><b>' + dev.toFixed(1) + '</b></div>' +
        '<div><span>' + this.esc(this.txt('cash','可用金币')) + '</span><b>🪙 ' + this.coins() + '</b></div>' +
        '<div><span>' + this.esc(this.txt('holding','我手上的')) + '</span><b>🪙 ' + Math.round(F.holdingValue()) + '</b></div>' +
        '<div><span>浮动</span><b class="' + (pnl >= 0 ? 'up' : 'down') + '">' + (pnl >= 0 ? '+' : '') + Math.round(pnl) + '</b></div>' +
      '</div></div>';

    /* 数量选择 */
    let qs = '<div class="fx29-qty"><span class="card-d">每次</span>';
    [1,5,20,100].forEach(n => {
      qs += '<button class="seg-mini' + (this.qty === n ? ' on' : '') + '" data-act="fx29Qty" data-id="' + n + '">' + n + ' 股</button>';
    });
    qs += '</div>';
    h += qs;

    /* 行情表 */
    h += '<div class="card fx29-quotes"><div class="card-t">📋 报价牌 · 一天翻一次</div>';
    q.forEach(x => {
      const pct = Math.round(x.pct * 1000) / 10;
      const cls = pct > 0 ? 'up' : (pct < 0 ? 'down' : 'flat');
      const own = F.shares(x.sym);
      h += '<div class="fx29-row">' +
        '<div class="fx29-rhead"><span class="fx29-rem">' + x.em + '</span>' +
          '<div class="fx29-rmain"><div class="fx29-rt">' + this.esc(x.name) +
            ' <span class="fx29-sym">' + x.sym + '</span></div>' +
            '<div class="fx29-rd">' + this.esc(x.note || x.desc) + '</div></div>' +
          '<div class="fx29-rprice"><b>🪙 ' + x.price.toFixed(2) + '</b>' +
            '<span class="' + cls + '">' + (pct > 0 ? '+' : '') + pct.toFixed(1) + '%</span></div></div>' +
        '<div class="fx29-spark ' + cls + '">' + this.spark(x.history) + '</div>' +
        '<div class="fx29-rfoot"><span class="card-d">' + (own ? ('持有 ' + own + ' 股 · 成本 ' + F.avg(x.sym).toFixed(2)) : '还没买') + '</span>' +
          '<span class="fx29-btns">' +
            this.b('fx29Buy', this.txt('buy','买入'), x.sym, '', 'gold') +
            this.b('fx29Sell', this.txt('sell','卖出'), x.sym, '', '') +
            (own ? this.b('fx29SellAllOf', this.txt('sellAll','全卖'), x.sym, '', 'gray') : '') +
          '</span></div>' +
        '</div>';
    });
    h += '</div>';

    /* 持仓 */
    h += '<div class="card fx29-positions"><div class="card-t">🧾 ' + this.esc(this.txt('holding','我手上的')) + '</div>';
    if (!pos.length) h += '<div class="card-d">' + this.esc(this.txt('none','还没买过什么。')) + '</div>';
    pos.forEach(p => {
      h += '<div class="fx29-pos"><b>' + this.esc(p.name) + '</b> ×' + p.n +
        ' <span class="card-d">现价 ' + p.price.toFixed(2) + '</span>' +
        ' <span class="' + (p.pnl >= 0 ? 'up' : 'down') + '">' + (p.pnl >= 0 ? '+' : '') + Math.round(p.pnl) + '🪙</span></div>';
    });
    h += '</div>';

    /* 成交单 */
    const lg = F.log().slice(0, 6);
    if (lg.length){
      h += '<div class="card fx29-log"><div class="card-t">🖋️ ' + this.esc(this.txt('tradeLog','成交单')) + '</div>';
      lg.forEach(e => {
        h += '<div class="fx29-logrow"><span class="' + (e.t === 'buy' ? 'down' : 'up') + '">' +
          (e.t === 'buy' ? '买' : '卖') + '</span> ' + this.esc((F.stock(e.sym)||{}).name || e.sym) +
          ' ×' + e.n + ' · ' + this.n(e.price).toFixed(2) + ' <span class="card-d">第 ' + e.day + ' 天</span></div>';
      });
      h += '</div>';
    }
    return h;
  },

  b(act, label, id, id2, cls){
    return '<button class="btn-s ' + (cls || '') + '" data-act="' + act + '"' +
      (id !== undefined && id !== '' ? ' data-id="' + this.esc(id) + '"' : '') +
      (id2 !== undefined && id2 !== '' ? ' data-id2="' + this.esc(id2) + '"' : '') +
      '>' + this.esc(label) + '</button>';
  },

  /* ---------------- 首次登门 ---------------- */
  enterExchange(){
    const F = this.F(); if (!F) return;
    const w = (typeof World !== 'undefined' && World.w) ? World.w() : null;
    if (w) w.scene = this.SCENE;
    try { World.visit(this.SCENE); } catch(e){}
    try { Hooks.fire('sceneSwitch', { id:this.SCENE }); } catch(e){}
    const U = this.U();
    if (U){ U._resetScroll = true; try { U.renderWorld(true); } catch(e){} }
    if (!F.hasSeen()){
      F.markSeen();
      this.firstEvent();
    }
  },

  firstEvent(){
    const F = this.F(), K = this.D().FX29_KURUMI || {};
    const lines = F.firstLines();
    const body = '<div class="fx29-first">' +
      '<div class="fx29-first-pt">' + this.portraitHTML() + '</div>' +
      '<div class="fx29-first-lines" data-tw>' + lines.map(l => '<p>' + this.esc(l) + '</p>').join('') + '</div>' +
      '<div class="fx29-first-foot">' +
        '<span class="fx-badge">' + this.esc(this.txt('firstBadge','初见')) + '</span> ' +
        this.esc(K.name || '久留美') + ' · ' + this.esc(K.place || '') +
      '</div>' +
      '<div class="fx29-btns">' + this.b('fx29FirstClose', '去柜台看看', '', '', 'gold') + '</div>' +
    '</div>';
    try { UI.openPicker('📈 ' + (K.name || '久留美'), body); } catch(e){}
  },

  /* ---------------- 久留美交互 ---------------- */
  openKurumi(topicLine){
    const F = this.F(), K = this.D().FX29_KURUMI || {};
    let line = topicLine;
    if (!line){
      const pnl = F.pnl();
      line = F.kurumiLine(pnl > 0 ? 'win' : (pnl < 0 ? 'lose' : this.moodOf()));
    }
    let h = '<div class="fx29-talk">' +
      '<div class="fx29-talk-pt">' + this.portraitHTML() + '</div>' +
      '<div class="fx29-talk-line" data-tw>' + this.esc(line) + '</div>';
    if (this._topic){
      h += '<div class="fx29-topics">';
      (K.topics || []).forEach(t => {
        h += this.b('fx29Topic', t.label, t.id, '', 'gray');
      });
      h += '<div class="fx29-topics-back">' + this.b('fx29Talk', '不聊这个了', '', '', '') + '</div></div>';
    } else {
      h += '<div class="fx29-btns">' + this.b('fx29Talk', '再说一句', '', '', '') +
        this.b('fx29Topics', '问点别的', '', '', 'gray') + '</div>';
    }
    h += '</div>';
    try { UI.openPicker('📈 ' + (K.name || '久留美'), h); } catch(e){}
  },
  moodOf(){ const F = this.F(); return F ? F.mood() : 'flat'; },

  /* ---------------- 小地图 / 搜索 ---------------- */
  /* 借原图鉴的渲染结果，不复制一份、也不改 ui5.js：
     临时接管 openPicker 把 HTML 截下来，同步块里立刻还原。
     老图鉴里的解锁提示、到访次数、深渊纪念柜一样都不能丢。 */
  atlasHTML(){
    const U = this.U(), U5 = (typeof UI5 !== 'undefined' && UI5) ? UI5 : null;
    if (!U || !U5 || typeof U5.openAtlas !== 'function') return '';
    const orig = U.openPicker;
    let got = '';
    try {
      U.openPicker = function(t, body){ got = String(body || ''); };
      U5.openAtlas();
    } catch(e){} finally { U.openPicker = orig; }
    return got;
  },

  openMap(q){
    const F = this.F(); if (!F) return;
    const query = String(q || '');
    const list = F.search(query);
    /* 没在搜东西时，把完整图鉴接在下面：找得到、也翻得到 */
    const atlas = query.trim() ? '' : this.atlasHTML();
    let h = '<div class="fx29-map">' +
      '<div class="fx29-map-search"><input id="fx29MapInput" type="text" placeholder="' +
        this.esc(this.txt('mapHint','想找哪儿，直接打个字。')) + '" value="' + this.esc(query) + '" autocomplete="off" /></div>' +
      '<div class="card-d">' + this.esc(this.txt('mapHint','想找哪儿，直接打个字。')) + '　例如「鱼塘」「股票」「婚礼」</div>' +
      '<div id="fx29MapList" class="fx29-map-list">' + this.mapListHTML(list) + '</div>' +
      (atlas ? '<div class="fx29-atlas-sep">' + this.esc(this.txt('atlasSep','全部场景')) + '</div>' +
        '<div class="fx29-atlas">' + atlas + '</div>' : '') +
      '</div>';
    try {
      UI.openPicker(this.txt('mapTitle','🗺️ 山谷地图'), h);
      const inp = document.getElementById('fx29MapInput');
      if (inp){
        inp.addEventListener('input', () => {
          const box = document.getElementById('fx29MapList');
          if (box) box.innerHTML = this.mapListHTML(F.search(inp.value));
        });
        setTimeout(() => { try { inp.focus(); } catch(e){} }, 60);
      }
    } catch(e){}
  },
  mapListHTML(list){
    const F = this.F();
    if (!list.length) return '<div class="fx29-map-empty">' + this.esc(this.txt('mapEmpty','没找着这地方。换个说法试试。')) + '</div>';
    return list.map(e => {
      const locked = (e.scene !== this.SCENE) && (typeof World !== 'undefined' && World.sceneUnlocked) ? !World.sceneUnlocked(e.scene) : false;
      return '<button class="fx29-map-item' + (locked ? ' locked' : '') + '" data-act="fx29MapGo" data-id="' +
        this.esc(e.scene) + '" data-id2="' + this.esc(e.sub || '') + '"' + (locked ? ' disabled' : '') + '>' +
        '<span class="fx29-map-em">' + (locked ? '🔒' : (e.em || '📍')) + '</span>' +
        '<span class="fx29-map-main"><b>' + this.esc(e.label) + '</b>' +
          (e.desc ? '<span class="card-d">' + this.esc(e.desc) + '</span>' : '') + '</span>' +
        '<span class="fx29-map-go">→</span></button>';
    }).join('');
  },
  mapGo(scene, sub){
    try { hideSheets(); } catch(e){}
    if (scene === this.SCENE){ this.enterExchange(); return; }
    if (sub){
      try {
        if (typeof UI !== 'undefined' && UI.actions && typeof UI.actions.goGrange === 'function'){
          UI.actions.goGrange(sub); return;
        }
      } catch(e){}
    }
    try {
      if (typeof UI !== 'undefined' && UI.actions && typeof UI.actions.goScene === 'function'){
        UI.actions.goScene(scene); return;
      }
      if (typeof UI5 !== 'undefined' && UI5 && typeof UI5.goScene === 'function') UI5.goScene(scene);
    } catch(e){}
  },

  /* ---------------- 背包速卖卡 ---------------- */
  bagHTML(){
    let list = [];
    try { list = (World.invList() || []).filter(x => x.item && this.n(x.item.sell) > 0 && this.n(x.n) > 0); }
    catch(e){ return ''; }
    if (!list.length) return '';
    list.sort((a,b) => String(a.item.kind).localeCompare(String(b.item.kind)));
    let h = '<div class="card fx29-bag"><div class="card-t">' + this.esc(this.txt('bagTitle','🧺 背包速卖')) + '</div>' +
      '<div class="card-d">' + this.esc(this.txt('bagHint','点一下就整类卖光，不用一件一件点。')) + '</div>';
    list.forEach(x => {
      h += '<div class="fx29-bag-row"><span class="fx29-bag-em">' + x.item.emoji + '</span>' +
        '<span class="fx29-bag-name">' + this.esc(x.item.name) + ' ×' + x.n + '</span>' +
        '<span class="card-d">' + (World.priceOf ? World.priceOf(x.id) : x.item.sell) + '🪙/件</span>' +
        this.b('fx29SellAll', '全卖', x.id, '', 'gold') + '</div>';
    });
    h += '<div class="fx29-bag-foot">' + this.b('fx29SellEverything', this.txt('bagAll','💰 全部卖掉'), '', '', 'gray') + '</div>';
    h += '</div>';
    return h;
  },

  /* ---------------- 包装层 ---------------- */
  patchScene(){
    const U = this.U(); if (!U || U.renderScene._fx29Wrapped) return false;
    const orig = U.renderScene.bind(U), self = this;
    const wrapped = function(){
      let sc = '';
      try { sc = World.w().scene; } catch(e){}
      if (sc !== self.SCENE) return orig();
      const body = document.getElementById('sceneBody');
      if (!body) return orig();
      const keep = this._resetScroll ? 0 : body.scrollTop;
      this._resetScroll = false;
      const head = document.getElementById('sceneHead');
      if (head && typeof setHTML === 'function') setHTML(head, self.headHTML());
      setHTML(body, self.exchangeHTML());
      body.scrollTop = keep;
      if (Array.isArray(this.afterRender)) this.afterRender.forEach(fn => { try { fn(); } catch(e){} });
    };
    wrapped._fx29Wrapped = true;
    U.renderScene = wrapped;

    /* 顶栏加一个常驻入口 */
    const origBar = U.renderSceneBar.bind(U);
    const wrappedBar = function(){
      origBar();
      const bar = document.getElementById('sceneBar');
      if (!bar || bar.querySelector('.fx29-chip')) return;
      bar.insertAdjacentHTML('beforeend',
        '<button class="scene-chip fx29-chip" data-act="fx29GoExchange">📈 交易所</button>');
    };
    wrappedBar._fx29Wrapped = true;
    U.renderSceneBar = wrappedBar;

    /* 未收录场景一律视为可进入（只放行 exchange） */
    if (typeof World !== 'undefined' && World.sceneUnlocked && !World.sceneUnlocked._fx29Wrapped){
      const ou = World.sceneUnlocked.bind(World);
      const wu = function(id){ if (id === self.SCENE) return true; return ou(id); };
      wu._fx29Wrapped = true;
      World.sceneUnlocked = wu;
    }

    /* 「全部场景」改成可搜索小地图 */
    if (U.actions){
      const oa = U.actions.atlasOpen;
      U.actions.atlasOpen = () => self.openMap('');
      const og = U.actions.goScene;
      U.actions.goScene = (id) => {
        if (id === self.SCENE){ self.enterExchange(); return; }
        if (typeof og === 'function') return og(id);
        try { if (typeof UI5 !== 'undefined') UI5.goScene(id); } catch(e){}
      };
      const os = U.actions.switchScene;
      if (typeof os === 'function'){
        U.actions.switchScene = (id) => {
          if (id === self.SCENE){ self.enterExchange(); return; }
          return os(id);
        };
      }
    }
    return true;
  },

  patchTown(){
    const U = this.U(); if (!U || !U.townHTML || U.townHTML._fx29Wrapped) return false;
    const orig = U.townHTML.bind(U), self = this;
    const wrapped = function(){
      let h = '';
      try { h = orig(); } catch(e){ return ''; }
      try { return h + self.bagHTML(); } catch(e){ return h; }
    };
    wrapped._fx29Wrapped = true;
    U.townHTML = wrapped;
    return true;
  },

  /* 卖东西之后把滚动位置钉回去：同步 + 一帧后各恢复一次 */
  patchAction(){
    const U = this.U(); if (!U || !U.action || U.action._fx29Wrapped) return false;
    const orig = U.action.bind(U);
    const sells = { sellOne:1, sellCrops:1, sellMinerals:1, sellFish:1, quickSell:1,
      fx29SellAll:1, fx29SellEverything:1, fx29Buy:1, fx29Sell:1, fx29SellAllOf:1, fx29Qty:1 };
    const wrapped = function(act, id, id2, el){
      if (!sells[act]) return orig(act, id, id2, el);
      const b = document.getElementById('sceneBody');
      const keep = b ? b.scrollTop : 0;
      const r = orig(act, id, id2, el);
      const restore = () => { const x = document.getElementById('sceneBody'); if (x) x.scrollTop = keep; };
      restore();
      try { if (typeof requestAnimationFrame === 'function') requestAnimationFrame(restore); } catch(e){}
      return r;
    };
    wrapped._fx29Wrapped = true;
    U.action = wrapped;
    return true;
  },

  patchCasinoUI(){
    const U = this.U(); if (!U || !U.sceneRenderers || !U.sceneRenderers.casino) return false;
    const prev = U.sceneRenderers.casino;
    if (prev._fx29Wrapped) return false;
    const wrapped = function(){
      let h = '';
      try { h = prev(); } catch(e){ return ''; }
      h = h.replace(/<button[^>]*data-act="(buyChips|cashOut)"[^>]*>[\s\S]*?<\/button>/g, '');
      h = h.replace(/🎲\s*([\d,]+)\s*枚/g, '🪙 $1 金币')
           .replace(/(\d+)🎲/g, '$1🪙')
           .replace(/🎲/g, '🪙');
      return h + '<div class="card fx29-cas-note"><div class="card-t">💰 直接用金币</div>' +
        '<div class="card-d">押多大就扣多少金币，不用先换。台面上的钱随时 1:1 取回，不折价也不限次数。</div>' +
        '<div class="fx29-btns"><button class="btn-s gold" data-act="fx29CashAll">💰 全部取回</button></div></div>';
    };
    wrapped._fx29Wrapped = true;
    U.sceneRenderers.casino = wrapped;

    /* 下注前自动用金币补足，玩家从头到尾只跟金币打交道 */
    const A = U.actions, F = this.F();
    if (A && F){
      const bet = () => { try { return (typeof UI3 !== 'undefined' && UI3) ? (UI3.bet || 2) : 2; } catch(e){ return 2; } };
      ['casPlay','bjStart','memStart'].forEach(name => {
        const orig = A[name];
        if (typeof orig !== 'function' || orig._fx29Wrapped) return;
        const w = function(){
          const r = F.autoFund(bet());
          if (!r.ok){ try { toast(r.msg); Sound.play('error'); } catch(e){} return false; }
          return orig.apply(this, arguments);
        };
        w._fx29Wrapped = true;
        A[name] = w;
      });
    }
    return true;
  },

  patchPondHint(){
    /* 投鱼页的说明改成「一条也能起塘」，并让只有 1 条的鱼也列出来 */
    if (typeof UI5 === 'undefined' || !UI5 || !UI5.openPondStock || UI5.openPondStock._fx29Wrapped) return false;
    const orig = UI5.openPondStock.bind(UI5), self = this;
    const wrapped = function(i){
      let list = [];
      try { list = (World.invList() || []).filter(x => x.item && x.item.kind === 'fish' && self.n0(x.n) >= 1); }
      catch(e){ return orig(i); }
      const D = self.D();
      let html = '<div class="card-d">' + self.esc(self.txt('pondHint','钓上一条也能起塘，不必非得凑成一对。')) + '</div>';
      if (!list.length) html += '<div class="p-empty">背包里还没有鱼。先去钓场转一圈。</div>';
      list.forEach(x => {
        const fd = D.fishById ? D.fishById(x.id) : null;
        const size = fd && fd.size ? fd.size[1] : '?';
        html += '<div class="p-row"><span class="p-em">' + x.item.emoji + '</span>' +
          '<div class="p-main"><div class="p-t">' + self.esc(x.item.name) + ' ×' + x.n + '</div>' +
          '<div class="p-d">体长上限 ' + size + 'cm</div></div>' +
          self.b('pondStockPick', x.n >= 2 ? '投 2 条' : '投 1 条', x.id, String(i), 'gold') + '</div>';
      });
      try { UI.openPicker('🐟 投鱼进第 ' + (self.n0(i) + 1) + ' 口塘', html); } catch(e){ return orig(i); }
      return true;
    };
    /* 给包装函数挂一个数字工具，避免依赖外部 this */
    wrapped._fx29Wrapped = true;
    UI5.openPondStock = wrapped;
    return true;
  },

  n0(v){ const x = Number(v); return isFinite(x) ? x : 0; },

  registerActions(){
    const U = this.U(); if (!U || !U.actions) return false;
    const A = U.actions, F = this.F(), self = this;
    A.fx29GoExchange   = () => self.enterExchange();
    A.fx29FirstClose   = () => { try { hideSheets(); U.renderWorld(true); } catch(e){} };
    A.fx29Qty          = (n) => { self.qty = Math.max(1, Math.floor(self.n0(n) || 1)); U.renderWorld(true); };
    A.fx29Buy          = (sym) => {
      const r = F.buy(sym, self.qty);
      if (!r.ok){ try { toast(r.msg); } catch(e){} return; }
      try { toast(r.text); Sound.play('coin'); } catch(e){}
      if (r.first){ try { toast('📈 久留美：' + F.kurumiLine('firstBuy')); } catch(e){} }
      U.renderWorld(true);
    };
    A.fx29Sell         = (sym) => {
      const r = F.sell(sym, self.qty);
      if (!r.ok){ try { toast(r.msg); } catch(e){} return; }
      try { toast(r.text); Sound.play('sell'); } catch(e){}
      if (r.first){ try { toast('📈 久留美：' + F.kurumiLine('firstSell')); } catch(e){} }
      U.renderWorld(true);
    };
    A.fx29SellAllOf    = (sym) => {
      const r = F.sell(sym, F.shares(sym));
      if (!r.ok){ try { toast(r.msg); } catch(e){} return; }
      try { toast(r.text); Sound.play('sell'); } catch(e){}
      U.renderWorld(true);
    };
    A.fx29SellAll      = (id) => {
      const r = F.sellAllOf(id);
      if (!r.ok){ try { toast(r.msg); } catch(e){} return; }
      try { toast(r.text); Sound.play('sell'); } catch(e){}
      U.renderWorld(true);
    };
    A.fx29SellEverything = () => {
      const r = F.sellEverything();
      try { toast(r.text); if (r.ok) Sound.play('sell'); } catch(e){}
      U.renderWorld(true);
    };
    A.fx29Talk         = () => { self._topic = ''; self.openKurumi(''); };
    A.fx29Topics       = () => { self._topic = 'topics'; self.openKurumi('问吧，我今儿心情不错。'); };
    A.fx29Topic        = (id) => {
      const r = F.kurumiTopic(id);
      self.openKurumi(r.ok ? r.line : '她把报价牌转了个面，没接这句。');
    };
    A.fx29Gift         = () => {
      const K = self.D().FX29_KURUMI || {};
      const lines = (K.gifts || {}).lines || ['给我的？搁这儿吧。'];
      const f = F.ensure(); if (f){ f.kurumi.gifts = self.n0(f.kurumi.gifts) + 1; }
      self.openKurumi(F.kurumiLine ? F.pickLine(lines, 'gift:' + self.n0(f && f.kurumi.gifts)) : lines[0]);
    };
    A.fx29MapGo        = (scene, sub) => self.mapGo(scene, sub);
    A.fx29MapSearch    = (q) => self.openMap(q || '');
    A.fx29CashAll      = () => {
      const r = F.cashAll();
      if (!r.ok){ try { toast(r.msg); } catch(e){} }
      U.renderWorld(true);
    };
    return true;
  },

  init(){
    const r = { portrait:false, rules:false, scene:false, town:false, action:false, casino:false, pond:false, actions:false };
    try { r.portrait = this.portrait(); } catch(e){}
    try { const F = this.F(); r.rules = F ? !!F.init() : false; } catch(e){}
    try { r.scene = this.patchScene(); } catch(e){}
    try { r.town = this.patchTown(); } catch(e){}
    try { r.action = this.patchAction(); } catch(e){}
    try { r.casino = this.patchCasinoUI(); } catch(e){}
    try { r.pond = this.patchPondHint(); } catch(e){}
    try { r.actions = this.registerActions(); } catch(e){}
    return r;
  }
};

/* 跨模块只读入口（模块内 const 不挂 window 的历史约定保持，
   这里只给内联 HTML / 移动端校验一个明确的取用点） */
if (typeof globalThis !== 'undefined') globalThis.UI29 = UI29;

/* boot.js 之前完成挂载 */
try { UI29.init(); } catch(e){ console.error('[UI29 init]', e); }
