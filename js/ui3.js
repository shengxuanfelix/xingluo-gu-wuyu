/* =========================================================
   ui3.js —— 第五轮界面
   作坊街 / 饭馆 / 集市 / 娱乐室 + 时令条 + 日历 + 赌场交互
   全部通过 UI.sceneRenderers / UI.actions / UI.afterRender 注册
   ========================================================= */
'use strict';

const UI3 = {
  bet: 2,
  gameId: 'slots',
  roulettePick: 'red',
  dicePick: 'big',
  racePick: 0,
  rouletteNum: 7,
  dishCat: '全部',
  shopCat: '全部',

  /* ---------------- 注册 ---------------- */
  init(){
    UI.headRenderers.workshop = () => this.headHTML('⚗️', '作坊街', '原料进，成品出，比直接卖划算',
      '⚙️ 队列 ' + Workshop.w().workshops.queue.length + ' · 加工 ' + (Workshop.w().stats.craft || 0) + ' 次');
    UI.headRenderers.diner = () => this.headHTML('🍜', '星洛谷餐厅', '香菱掌勺，吃饭回体力，接单升字号',
      '🍽️ ' + Diner.level().name + ' · 已招待 ' + (Diner.w().diner.served || 0));
    UI.headRenderers.market = () => this.headHTML('🏪', '集市', '每日货架、节令限定与收购',
      '🛒 今日 ' + Market.w().shop.stock.length + ' 格');
    UI.headRenderers.casino = () => this.headHTML('🎲', '娱乐室', '六种玩法，筹码换纪念品',
      '🎲 ' + Casino.chips() + ' 枚 · ' + Casino.vip().name);

    UI.sceneRenderers.workshop = () => this.workshopHTML();
    UI.sceneRenderers.diner    = () => this.dinerHTML();
    UI.sceneRenderers.market   = () => this.marketHTML();
    UI.sceneRenderers.casino   = () => this.casinoHTML();

    const A = UI.actions;
    A.prStart      = (id) => Workshop.start(id);
    A.prUpgrade    = (id) => Workshop.upgrade(id);
    A.prCancel     = (id) => this.cancelQueue(parseInt(id, 10));
    A.foodCook     = (id) => Food.cook(id);
    A.foodEat      = (id) => Food.eat(id);
    A.dishCat      = (id) => { this.dishCat = id; UI.renderWorld(); };
    A.dinerServe   = (id) => Diner.serve(parseInt(id, 10));
    A.dinerTip     = () => Diner.tip();
    A.shopBuy      = (id) => Market.buy(parseInt(id, 10));
    A.shopMember   = () => Market.joinMember();
    A.shopSellAll  = () => Market.sellAll();
    A.shopCat      = (id) => { this.shopCat = id; UI.renderWorld(); };
    A.calOpen      = () => this.openCalendar();
    A.buyChips     = (id) => Casino.buyChips(parseInt(id, 10) || 1);
    A.cashOut      = () => Casino.cashOut();
    A.casGame      = (id) => { this.gameId = id; World.w().casino.gameId = id; World.w().casino.game = null; UI.renderWorld(); };
    A.casBet       = (id) => { this.bet = parseInt(id, 10) || 2; UI.renderWorld(); };
    A.casPlay      = () => this.play();
    A.casPick      = (id, id2) => {
      const k = id, v = id2;
      if (k === 'dice') this.dicePick = v;
      else if (k === 'roulette'){ if (v === 'num') this.rouletteNum = parseInt(this.rouletteNum, 10) || 7; else this.roulettePick = v; }
      else if (k === 'racing') this.racePick = parseInt(v, 10) || 0;
      World.w().casino.gameId = this.gameId;
      UI.renderWorld();
    };
    A.casNum       = () => {
      const el = $('casNumInput');
      if (el) this.rouletteNum = Math.max(0, Math.min(36, parseInt(el.value, 10) || 0));
      this.roulettePick = 'num';
      UI.renderWorld();
    };
    A.bjStart      = () => { World.w().casino.gameId = 'blackjack'; Casino.bjStart(this.bet); UI.renderWorld(); };
    A.bjHit        = () => { Casino.bjHit(); UI.renderWorld(); };
    A.bjStand      = () => { Casino.bjStand(); UI.renderWorld(); };
    A.memStart     = () => { World.w().casino.gameId = 'memory'; Casino.memStart(this.bet); UI.renderWorld(); };
    A.memFlip      = (id) => { Casino.memFlip(parseInt(id, 10)); UI.renderWorld(); };
    A.memGiveUp    = () => { Casino.memGiveUp(); UI.renderWorld(); };
    A.casRedeem    = (id) => Casino.redeem(id);

    // HUD 时令条：任何页都看得见今天什么节气、什么天
    // 必须立即挂载（不能只放在 afterRender 里，那个只在世界页可见时才跑）
    this.appendSeasonBar();
    Hooks.on('render', () => this.renderSeasonBar());
    Hooks.on('hud', () => this.renderSeasonBar());
    Hooks.on('seasonDay', () => this.renderSeasonBar());
    // 加工队列进度条每秒更新（只改 width / 文本，不重建整页）
    Hooks.on('tick', (() => {
      let last = 0;
      return () => {
        const now = Date.now();
        if (now - last < 1000) return;
        last = now;
        this.tickQueueBars();
      };
    })());
  },

  headHTML(em, title, desc, val){
    return '<span class="sh-em">' + em + '</span>' +
      '<div style="min-width:0;flex:1"><div class="sh-t">' + esc(title) + '</div>' +
      '<div class="sh-d">' + esc(desc) + '</div></div>' +
      '<span class="sh-v">' + esc(val) + '</span>';
  },
  card(title, inner, cls){ return '<div class="card ' + (cls || '') + '">' +
    (title ? '<div class="card-t">' + title + '</div>' : '') + inner + '</div>'; },
  row(em, t, d, right){ return '<div class="row"><span class="r-em">' + em + '</span>' +
    '<div class="r-main"><div class="r-t">' + esc(t) + '</div>' +
    (d ? '<div class="r-d">' + esc(d) + '</div>' : '') + '</div>' + (right || '') + '</div>'; },
  btn(act, label, id, cls, disabled, id2){
    return '<button class="btn-s ' + (cls || '') + '" data-act="' + act + '"' +
      (id !== undefined ? ' data-id="' + esc(id) + '"' : '') +
      (id2 !== undefined ? ' data-id2="' + esc(id2) + '"' : '') +
      (disabled ? ' disabled' : '') + '>' + label + '</button>';
  },
  pill(t, cls){ return '<span class="pill ' + (cls || '') + '">' + esc(t) + '</span>'; },
  prog(v, max, cls){ return '<div class="prog ' + (cls || '') + '"><i style="width:' +
    (max > 0 ? Math.max(0, Math.min(100, v / max * 100)).toFixed(1) : 0) + '%"></i></div>'; },
  costText(cost){ return World.costText(cost); },

  /* =========================================================
     时令条（农场页也能看到）
     ========================================================= */
  appendSeasonBar(){
    const hud = document.querySelector('.hud');
    if (!hud || $('seasonBar')) return;
    const d = document.createElement('div');
    d.className = 'season-bar';
    d.id = 'seasonBar';
    hud.appendChild(d);
    this.renderSeasonBar();
  },
  renderSeasonBar(){
    const bar = $('seasonBar');
    if (!bar || !state || !state.world) return;
    const s = Season.summary();
    const buffs = Food.buffList();
    let html = '<span class="sb-term">' + s.term.emoji + ' ' + esc(s.term.name) + '</span>' +
      '<span class="sb-wx">' + s.wx.emoji + ' ' + esc(s.wx.name) + '</span>' +
      '<span class="sb-date">' + esc(s.date) + '</span>';
    if (s.fest) html += '<span class="sb-fest">' + s.fest.emoji + ' ' + esc(s.fest.name) + '</span>';
    html += '<button class="sb-cal" data-act="calOpen">🗓️ 农时</button>';
    if (buffs.length){
      html += '<span class="sb-buff">🍽️ ' + esc(buffs[0].name) + ' +' + Math.round(buffs[0].val * 100) + '%</span>';
    }
    setHTML(bar, html);
  },

  /* 农时日历弹层 */
  openCalendar(){
    const t = Season.today(), tp = Season.termProgress(t), f = Season.festival();
    let html = '<div class="cal-head">' + t.y + ' 年 ' + t.m + ' 月 ' + t.d + ' 日 · ' +
      '<b>' + esc(tp.cur.name) + '</b> ' + esc(tp.cur.phen) + '</div>';
    html += '<div class="cal-note">' + esc(tp.cur.tip) + '</div>';
    html += '<div class="cal-note">下一个节气：' + tp.next.emoji + ' ' + esc(tp.next.name) +
      '（' + tp.next.from[0] + '/' + tp.next.from[1] + '）</div>';
    if (f) html += '<div class="cal-fest">' + f.emoji + ' 今天是 <b>' + esc(f.name) + '</b>：' + esc(f.desc) +
      '<div class="cal-note">' + esc(f.line) + '</div></div>';
    const eff = [];
    const g = Season.growBonus(), sale = Season.saleMul(), fish = Season.fishBonus(), mine = Season.mineBonus();
    if (g) eff.push('生长 +' + g);
    if (sale !== 1) eff.push('售价 ×' + sale.toFixed(2));
    if (fish) eff.push('鱼运 +' + Math.round(fish * 100) + '%');
    if (mine) eff.push('矿运 +' + Math.round(mine * 100) + '%');
    html += '<div class="cal-eff">今日加成：' + (eff.length ? eff.map(e => this.pill(e)).join(' ') : '平稳，没有额外加成') + '</div>';
    html += '<div class="card-sep"></div><div class="card-d">明日预报：' +
      DATA.weatherById(Season.forecast()).emoji + ' ' + esc(DATA.weatherById(Season.forecast()).name) + '</div>';
    const seenTerms = World.w().season.seen || {};
    html += '<div class="card-sep"></div><div class="cal-terms"><div class="card-d">二十四节气 · 已遇 ' +
      Object.keys(seenTerms).length + ' / 24</div><div class="term-grid">';
    DATA.SOLAR_TERMS.forEach(x => {
      const cur = x.id === tp.cur.id;
      const seen = !!seenTerms[x.id];
      html += '<div class="term-cell' + (cur ? ' now' : '') + (seen ? ' seen' : '') + '">' +
        x.emoji + ' ' + esc(x.name) + '</div>';
    });
    html += '</div></div>';
    // 现实节日一览
    html += '<div class="card-sep"></div><div class="card-d">这一年的节日（按公历）</div><div class="fest-list">';
    DATA.REAL_FESTIVALS.forEach(x => {
      let date = x.date || Season.lunarDate(x.lunar, t.y) || '—';
      html += '<span class="fest-cell">' + x.emoji + ' ' + esc(x.name) + ' <i>' + esc(date) + '</i></span>';
    });
    html += '</div>';
    UI.openPicker('🗓️ 山谷农时 · ' + t.y, html);
  },

  /* =========================================================
     ⚗️ 作坊街
     ========================================================= */
  workshopHTML(){
    const w = World.w();
    let html = this.card('🗓️ 今天适合开工',
      '<div class="card-d">' + esc(Season.term().tip) + '</div>' +
      '<div class="card-d">当前加工提速 ' + Math.round(Season.craftSpeed() * 100) + '%（大风 / 节气 / 手艺 / 菜）</div>' +
      '<div class="pill-row">' + this.pill('⚙️ 队列 ' + w.workshops.queue.length, '') +
      this.pill('🎒 成品 ' + World.invList().filter(x => x.item.kind === 'craft').length + ' 类', '') + '</div>');

    // 进行中的队列
    if (w.workshops.queue.length){
      let q = '<div class="card-d">到点自动收进背包，不用守着。</div>';
      w.workshops.queue.forEach((job, i) => {
        const st = Workshop.state(job);
        const it = DATA.item(job.out);
        q += '<div class="row"><span class="r-em">' + it.emoji + '</span>' +
          '<div class="r-main"><div class="r-t">' + esc(it.name) +
          ' <span class="pill">' + esc(DATA.workshopById(job.shop).name) + '</span></div>' +
          '<div class="r-d">' + (st.ready ? '出料中…' : '还需 ' + st.left.toFixed(1) + ' 分') + '</div>' +
          '<div class="qbar" data-qbar="' + i + '"><i style="width:' + (st.pct * 100).toFixed(1) + '%"></i></div></div>' +
          this.btn('prCancel', '撤', i, 'gray') + '</div>';
      });
      html += this.card('⏳ 正在做的', q);
    }

    DATA.WORKSHOPS.forEach(shop => {
      const ok = World.reqMet(shop.unlock);
      const lv = w.workshops.lv[shop.id] || 0;
      let inner = '<div class="card-d">' + esc(shop.desc) + '</div>';
      if (!ok){
        inner += '<div class="card-d">🔒 ' + esc(World.reqText(shop.unlock)) + '</div>';
        html += this.card(shop.emoji + ' ' + esc(shop.name) +
          ' <span class="ct-x">' + Workshop.used(shop.id) + '/' + Workshop.slots(shop.id) + ' 槽</span>', inner, 'dark');
        return;
      }
      inner += '<div class="ws-meta">' + this.pill('槽位 ' + Workshop.used(shop.id) + '/' + Workshop.slots(shop.id)) +
        (lv ? this.pill('已扩建 ×' + lv, 'warn') : '') + '</div>';
      DATA.PROCESS.filter(r => r.shop === shop.id).forEach(r => {
        const it = DATA.item(r.out);
        const can = Workshop.unlocked(r) && state.level >= (r.lv || 1) &&
                    World.has(r.input) && Workshop.used(shop.id) < Workshop.slots(shop.id);
        const lockTxt = !World.reqMet(r.unlock) ? ' · ' + World.reqText(r.unlock) :
                        (state.level < (r.lv || 1) ? ' · Lv.' + r.lv : '');
        inner += this.row(it.emoji, it.name + ' · ' + it.sell + '🪙',
          this.costText(r.input) + ' · 约 ' + Workshop.minutes(r).toFixed(1) + ' 分' + lockTxt,
          this.btn('prStart', can ? '开工' : '缺料', r.id, can ? 'gold' : 'gray', !can));
      });
      const upCost = Math.round(shop.upgrade * Math.pow(1.7, lv));
      inner += '<div class="card-sep"></div>' +
        this.row('🔨', '扩建 ' + shop.name, upCost + '🪙 · 木石各 ' + (6 + lv * 6) + ' · 槽位 +1、更快',
          this.btn('prUpgrade', lv >= 3 ? '满级' : '扩建', shop.id, lv >= 3 ? 'gray' : '', lv >= 3));
      html += this.card(shop.emoji + ' ' + esc(shop.name) +
        ' <span class="ct-x">Lv.' + (lv + 1) + '</span>', inner);
    });
    return html;
  },
  cancelQueue(i){
    const w = World.w(), q = w.workshops.queue[i];
    if (!q) return;
    const r = DATA.processById(q.rid);
    if (r) Object.keys(r.input).forEach(id => World.add(id, r.input[id]));
    w.workshops.queue.splice(i, 1);
    toast('↩️ 撤了这一锅，材料退回来了');
    World.refresh();
  },
  tickQueueBars(){
    const w = World.w();
    if (!w.workshops || !w.workshops.queue.length) return;
    document.querySelectorAll('[data-qbar]').forEach(el => {
      const job = w.workshops.queue[parseInt(el.dataset.qbar, 10)];
      if (!job) return;
      const st = Workshop.state(job);
      const bar = el.querySelector('i');
      if (bar) bar.style.width = (st.pct * 100).toFixed(1) + '%';
    });
  },

  /* =========================================================
     🍜 饭馆
     ========================================================= */
  dinerHTML(){
    const w = World.w(), d = w.diner, L = Diner.level(), nx = Diner.nextLevel();
    let html = this.card('🍽️ ' + esc(L.name) + ' <span class="ct-x">Lv.' + L.lv + '</span>',
      '<div class="card-d">' + esc(L.desc) + ' · 结算 ×' + L.bonus.toFixed(2) + '</div>' +
      '<div class="pill-row">' + this.pill('累计招待 ' + (d.served || 0), '') +
        this.pill('营收 ' + (d.rev || 0) + '🪙', '') +
        this.pill('口碑 ' + (d.rep || 0), '') + '</div>' +
      (nx ? this.prog(d.rep || 0, nx.need, 'gold') + '<div class="card-d">离「' + esc(nx.name) +
        '」还差 ' + Math.max(0, nx.need - (d.rep || 0)) + ' 单</div>' : '<div class="card-d">字号已升到头了</div>'));

    // 今日客单
    Diner.refreshOrders();
    let orders = '<div class="card-d">今日招牌：' + (DATA.dishById(d.signature) ?
      DATA.dishById(d.signature).emoji + ' ' + esc(DATA.dishById(d.signature).name) + '（×1.6）' : '—') + '</div>';
    d.orders.forEach((o, i) => {
      const dish = DATA.dishById(o.dish), g = DATA.DINER_GUESTS.find(x => x.id === o.guest);
      if (!dish) return;
      const fav = g && g.fav === o.dish;
      orders += this.row(g ? g.emoji : '🙂', (g ? g.name : '客人') + ' · ' + dish.name + ' ×' + o.qty,
        (fav ? '⭐ 他就好这口 · ' : '') + '持有 ' + World.inv(o.dish) + '/' + o.qty + ' · +' + o.reward + '🪙',
        this.btn('dinerServe', o.done ? '已上' : '上菜', i, o.done ? 'gray' : 'gold', o.done));
    });
    orders += '<div class="card-sep"></div>' + this.btn('dinerTip', '🧾 收摊领小费（限当日全部做完）', undefined, '', false);
    html += this.card('📋 今日客单 <span class="ct-x">' + esc(Season.today().md) + '</span>', orders);

    // 当前增益
    const buffs = Food.buffList();
    if (buffs.length){
      let b = '<div class="card-d">吃饭给的不只是体力，还有一阵子的加成。</div>';
      buffs.forEach(x => {
        const min = Math.ceil((x.until - Date.now()) / 60000);
        b += this.row('🍽️', x.name, DATA.BUFF_NAMES(x.kind) + ' +' + Math.round(x.val * 100) + '% · 剩 ' + min + ' 分', '');
      });
      html += this.card('✨ 身上的增益', b);
    }

    // 菜谱
    const cats = ['全部'].concat(DATA.FOOD_TAGS);
    let tabs = '<div class="seg-row">';
    cats.forEach(c => { tabs += '<button class="seg-mini' + (this.dishCat === c ? ' on' : '') +
      '" data-act="dishCat" data-id="' + esc(c) + '">' + esc(c) + '</button>'; });
    tabs += '</div>';
    let list = tabs;
    DATA.DISHES.filter(x => this.dishCat === '全部' || x.tag === this.dishCat).forEach(x => {
      const can = Food.canCook(x), seasonal = Food.inSeason(x);
      const owned = World.inv(x.id);
      list += this.row(x.emoji, x.name + ' · ' + x.price + '🪙',
        '+' + x.stamina + '⚡ · ' + DATA.BUFF_NAMES(x.buff.kind) + ' +' + Math.round(x.buff.val * 100) + '% / ' +
        x.buff.min + '分 · ' + this.costText(x.input) +
        (seasonal ? ' · 🌟今日当令多出一份' : ''),
        this.btn('foodCook', can ? '做' : '缺料', x.id, can ? 'gold' : 'gray', !can) +
        (owned > 0 ? this.btn('foodEat', '吃(' + owned + ')', x.id, 'red') : ''));
    });
    html += this.card('📖 菜谱 <span class="ct-x">' + DATA.DISHES.length + ' 道</span>', list);
    return html;
  },

  /* =========================================================
     🏪 集市
     ========================================================= */
  marketHTML(){
    const w = World.w(), sh = w.shop;
    Market.refreshStock();
    const term = Season.term(), fest = Season.festival();
    let html = this.card('🗓️ 今日货架 <span class="ct-x">' + esc(Season.today().md) + '</span>',
      '<div class="card-d">' + term.emoji + ' ' + esc(term.name) + ' · ' + esc(term.tip) + '</div>' +
      (fest ? '<div class="card-d">' + fest.emoji + ' ' + esc(fest.name) + '：' + esc(fest.desc) + '</div>' : '') +
      '<div class="pill-row">' + this.pill(sh.member ? '🏷️ 赊账木牌 · 九折' : '散客', sh.member ? 'warn' : '') +
      this.pill('今日已买 ' + Object.values(sh.boughtToday || {}).reduce((a,b) => a+b, 0) + ' 件', '') + '</div>');

    let stock = '';
    sh.stock.forEach((s, i) => {
      const it = DATA.item(s.id);
      const used = (sh.boughtToday || {})[i] || 0;
      const sold = used >= s.limit;
      const tag = s.tier === 'fest' ? '【节令】' :
                  s.tier === 'rare' ? '【稀罕】' : '';
      stock += this.row(it.emoji, it.name + ' ' + tag,
        s.price + '🪙 · 今日 ' + used + '/' + s.limit + ' · ' + (it.desc || ''),
        this.btn('shopBuy', sold ? '售罄' : '买', i, sold ? 'gray' : 'gold', sold || state.coins < s.price));
    });
    html += this.card('🛒 货架', stock || '<div class="card-d">今天还没上货</div>');

    html += this.card('🏷️ 赊账木牌',
      '<div class="card-d">' + esc(DATA.SHOP_MEMBER.desc) + '，一次买断，一直有效。</div>' +
      this.row('🏷️', DATA.SHOP_MEMBER.name, DATA.SHOP_MEMBER.price + '🪙',
        this.btn('shopMember', sh.member ? '已办' : '办一张', undefined, sh.member ? 'gray' : 'gold', sh.member)));

    const crafted = World.invList().filter(x => ['craft','cuisine','solar','festival','casino'].indexOf(x.item.kind) >= 0);
    let sell = '<div class="card-d">加工品、菜品、节令物按成品价收，加工技能还有溢价。</div>';
    if (crafted.length){
      sell += '<div class="inv-chips">' + crafted.slice(0, 12).map(x =>
        '<span class="pill">' + x.item.emoji + esc(x.item.name) + '×' + x.n + '</span>').join('') + '</div>';
    } else sell += '<div class="card-d">翻遍背包，没一样能收的。</div>';
    sell += '<div style="margin-top:6px">' + this.btn('shopSellAll', '💰 全部卖给集市', undefined, 'gold', !crafted.length) + '</div>';
    html += this.card('📦 收购', sell);
    return html;
  },

  /* =========================================================
     🎲 娱乐室
     ========================================================= */
  casinoHTML(){
    const w = World.w(), c = w.casino, v = Casino.vip(), cfg = DATA.CASINO;
    let html = this.card('🎲 筹码台',
      '<div class="card-d">1 枚 = ' + cfg.chipPrice + '🪙，每天最多换 ' + cfg.dailyBuyLimit +
        ' 枚。筹码换纪念品，也能少量换回零钱。</div>' +
      '<div class="pill-row">' + this.pill('🎲 ' + Casino.chips() + ' 枚', 'warn') +
        this.pill('VIP ' + v.lv + ' · ' + esc(v.name), '') + this.pill('返利 ' + Math.round(v.rebate * 100) + '%', '') +
        this.pill('今日已换 ' + (c.boughtToday || 0), '') + '</div>' +
      '<div class="cas-buy">' +
        this.btn('buyChips', '换 1 枚', 1, 'gold') + this.btn('buyChips', '换 5 枚', 5, '') +
        this.btn('buyChips', '换 20 枚', 20, '') + this.btn('cashOut', '换零钱', undefined, 'gray') + '</div>' +
      (c.pityReady ? '<div class="cas-pity">🍀 连输了几局，下一局有保底好运</div>' : ''));

    // 玩法选择
    let gtabs = '<div class="seg-row">';
    DATA.CASINO_GAMES.forEach(g => {
      gtabs += '<button class="seg-mini' + (this.gameId === g.id ? ' on' : '') +
        '" data-act="casGame" data-id="' + g.id + '">' + g.emoji + ' ' + esc(g.name) + '</button>';
    });
    gtabs += '</div>';
    const game = DATA.CASINO_GAMES.find(g => g.id === this.gameId) || DATA.CASINO_GAMES[0];
    let inner = gtabs + '<div class="card-d">' + esc(game.desc) + '</div>';

    // 下注
    inner += '<div class="cas-bet"><span class="card-d">下注</span>';
    [game.min, Math.max(game.min, Math.floor((game.min + game.max) / 2)), game.max].filter((v,i,a) => a.indexOf(v) === i).forEach(b => {
      inner += '<button class="seg-mini' + (this.bet === b ? ' on' : '') + '" data-act="casBet" data-id="' + b + '">' + b + '🎲</button>';
    });
    inner += '</div>';
    World.w().casino.gameId = this.gameId;

    // 各玩法的操作区
    inner += this.gameControlHTML(game);

    // 上一局结果
    if (c.last){
      const L = c.last;
      let detail = '';
      if (L.kind === 'slots') detail = L.reels.join(' ');
      else if (L.kind === 'dice') detail = L.ds.join(' + ') + ' = ' + L.sum;
      else if (L.kind === 'roulette') detail = '号码 ' + L.n + ' · ' + (L.color === 'red' ? '红' : L.color === 'black' ? '黑' : '零');
      else if (L.kind === 'bj') detail = '你 ' + L.pv + ' · 庄 ' + L.dv;
      else if (L.kind === 'racing') detail = L.ems[L.winIdx] + L.names[L.winIdx] + ' 先到';
      else if (L.kind === 'mem') detail = L.giveUp ? '中途收牌' : '翻了 ' + L.flips + ' 次';
      inner += '<div class="cas-last ' + (L.win ? 'win' : 'lose') + '">' +
        (L.win ? '🎉 赢了 +' : '😅 输了 -') + Math.abs(L.delta) + ' 筹码' +
        (detail ? ' · ' + esc(detail) : '') + (L.pity ? ' · 🍀保底' : '') + '</div>';
    }
    html += this.card(game.emoji + ' ' + esc(game.name), inner, 'dark');

    // 兑换
    let prize = '<div class="card-d">赢的筹码在这儿换成带不走的东西，也包括稀有种子。</div>';
    DATA.CASINO_PRIZES.forEach(p => {
      const owned = c.prizes[p.id] || 0;
      prize += this.row(p.emoji, p.name + (owned ? ' · 已换 ' + owned : ''),
        p.cost + ' 枚筹码',
        this.btn('casRedeem', Casino.chips() >= p.cost ? '换' : '不够', p.id,
          Casino.chips() >= p.cost ? 'gold' : 'gray', Casino.chips() < p.cost));
    });
    html += this.card('🎁 纪念品柜台', prize);

    // 战绩
    html += this.card('📊 战绩', '<div class="pill-row">' +
      this.pill('玩了 ' + (c.plays || 0) + ' 局', '') + this.pill('赢回 ' + (c.won || 0) + '🎲', '') +
      this.pill('输掉 ' + (c.lost || 0) + '🎲', '') + this.pill('保底 ' + (c.pityWins || 0) + ' 次', '') +
      this.pill('连输 ' + (c.streak || 0) + ' 局', 'warn') + '</div>' +
      '<div class="card-d">贵宾靠局数升，每级多一点返利。理性娱乐，每天换筹码有上限。</div>');
    return html;
  },

  gameControlHTML(game){
    const c = World.w().casino;
    let h = '';
    switch(game.id){
      case 'slots':
        h += '<div class="cas-sym">' + DATA.CASINO_GAMES[0].symbols.map(s =>
          '<span>' + s.em + ' <i>×' + s.pay + '</i></span>').join('') + '</div>';
        h += this.btn('casPlay', '🎰 拉杆（' + this.bet + '🎲）', undefined, 'gold');
        break;
      case 'dice':
        h += '<div class="cas-picks">' +
          ['big','small','triple'].map(k => this.btn('casPick',
            ({big:'大 11—17',small:'小 4—10',triple:'豹子 ×18'})[k], 'dice',
            this.dicePick === k ? 'gold' : 'gray', false, k)).join('') + '</div>';
        h += this.btn('casPlay', '🎲 掷（' + this.bet + '🎲）', undefined, 'gold');
        break;
      case 'roulette':
        h += '<div class="cas-picks">' +
          ['red','black','odd','even'].map(k => this.btn('casPick',
            ({red:'红',black:'黑',odd:'单',even:'双'})[k], 'roulette',
            this.roulettePick === k && k !== 'num' ? 'gold' : 'gray', false, k)).join('') + '</div>';
        h += '<div class="cas-num"><input id="casNumInput" type="number" min="0" max="36" value="' +
          this.rouletteNum + '" /><button class="btn-s gray" data-act="casNum">押单号 ×24</button></div>';
        h += this.btn('casPlay', '🎡 转（' + this.bet + '🎲）', undefined, 'gold');
        break;
      case 'racing':
        h += '<div class="cas-picks">' +
          ['🐔 大红','🐓 花脖','🦃 黑豆','🐤 芦花','🪿 矮脚'].map((n, i) =>
            this.btn('casPick', n, 'racing', this.racePick === i ? 'gold' : 'gray', false, i)).join('') + '</div>';
        h += this.btn('casPlay', '🏁 开跑（' + this.bet + '🎲）', undefined, 'gold');
        break;
      case 'blackjack': {
        const g = c.game;
        if (!g || g.kind !== 'bj'){
          h += '<div class="card-d">比庄家更接近 21 点，超过就算爆。</div>';
          h += this.btn('bjStart', '🃏 发牌（' + this.bet + '🎲）', undefined, 'gold');
        } else {
          h += '<div class="bj-board"><div>庄家：' + g.dealer.map(x => this.cardFace(x)).join(' ') +
            ' = ' + Casino.bjVal(g.dealer) + '</div><div>你：' +
            g.player.map(x => this.cardFace(x)).join(' ') + ' = ' + Casino.bjVal(g.player) + '</div></div>';
          h += '<div class="cas-picks">' + this.btn('bjHit', '要牌', undefined, 'gold') +
            this.btn('bjStand', '停牌', undefined, '') + '</div>';
        }
        break;
      }
      case 'memory': {
        const g = c.game;
        if (!g || g.kind !== 'mem'){
          h += '<div class="card-d">12 张牌翻出 6 对，10 次以内全配上赔得更多。</div>';
          h += this.btn('memStart', '🂡 开局（' + this.bet + '🎲）', undefined, 'gold');
        } else {
          h += '<div class="mem-grid">';
          g.deck.forEach((sym, i) => {
            const open = g.open.indexOf(i) >= 0, matched = g.matched.indexOf(i) >= 0;
            h += '<button class="mem-cell' + (matched ? ' done' : (open ? ' open' : '')) +
              '" data-act="memFlip" data-id="' + i + '"' + (open || matched ? ' disabled' : '') + '>' +
              (open || matched ? sym : '🂠') + '</button>';
          });
          h += '</div><div class="card-d">已翻 ' + g.flips + ' 次 · 配上 ' + (g.matched.length / 2) + '/6 对</div>' +
            this.btn('memGiveUp', '收牌认输', undefined, 'gray');
        }
        break;
      }
    }
    return '<div class="cas-ctrl">' + h + '</div>';
  },
  cardFace(c){ return (['A','2','3','4','5','6','7','8','9','10','J','Q','K'][c - 1] || c) + '🂠'; },

  play(){
    const w = World.w();
    w.casino.gameId = this.gameId;
    switch(this.gameId){
      case 'slots':    Casino.slots(this.bet); break;
      case 'dice':     Casino.dice(this.bet, this.dicePick); break;
      case 'roulette': Casino.roulette(this.bet, this.roulettePick, this.rouletteNum); break;
      case 'racing':   Casino.racing(this.bet, this.racePick); break;
      default: break;
    }
    UI.renderWorld();
  }
};

UI3.init();
