/* =========================================================
   ui.js —— 世界系统的全部界面与交互
   采用 data-act 事件委托，新增按钮只要写 HTML，不必再绑事件
   ========================================================= */
'use strict';

function esc(s){
  return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
}
function card(title, inner, cls){
  return '<div class="card ' + (cls || '') + '"><div class="card-t">' + title + '</div>' + inner + '</div>';
}
function rowHTML(o){
  return '<div class="row">' +
    (o.em !== undefined ? '<span class="r-em">' + o.em + '</span>' : '') +
    '<div class="r-main"><div class="r-t">' + esc(o.t) + '</div>' +
      (o.d ? '<div class="r-d">' + esc(o.d) + '</div>' : '') + '</div>' +
    (o.right || '') + '</div>';
}
function btn(act, label, id, id2, cls, disabled){
  return '<button class="btn-s ' + (cls || '') + '" data-act="' + act + '"' +
    (id !== undefined ? ' data-id="' + esc(id) + '"' : '') +
    (id2 !== undefined ? ' data-id2="' + esc(id2) + '"' : '') +
    (disabled ? ' disabled' : '') + '>' + label + '</button>';
}
function progHTML(v, max, cls){
  const pct = max > 0 ? Math.max(0, Math.min(100, v / max * 100)) : 0;
  return '<div class="prog ' + (cls || '') + '"><i style="width:' + pct.toFixed(1) + '%"></i></div>';
}

const UI = {
  cat: 'crop',
  storyId: null,
  storyLine: 0,
  fresh: false,
  _tick: 0,
  _giftNpc: '',
  // 可插拔扩展点：新模块注册自己的场景 / 头部 / 动作，无需改动本文件
  sceneRenderers: {},
  headRenderers: {},
  actions: {},
  afterRender: [],
  _resetScroll: false,
  _raf: 0,          // rAF 合并：一帧内多次 renderWorld 只执行一次
  _extrasDirty: true,

  /* ---------------- 初始化 ---------------- */
  init(){
    document.addEventListener('click', (ev) => {
      const b = ev.target.closest ? ev.target.closest('[data-act]') : null;
      if (!b || b.disabled) return;
      ev.stopPropagation();
      if (b.dataset.quiet === undefined) Sound.play('click');
      this.action(b.dataset.act, b.dataset.id || '', b.dataset.id2 || '', b, ev);
    });

    $('btnSellMode').addEventListener('click', () => World.toggleAutoSell());
    $('btnQuickSell').addEventListener('click', () => World.sellKind(['crop','drink']));
    $('storyBtn').addEventListener('click', () => { Sound.play('click'); this.openStory(); });

    Hooks.on('loaded', (p) => {
      this.fresh = !!p.fresh;
      this.renderWorld(true);
    });
    Hooks.on('render', () => this.renderWorld());
    Hooks.on('hud', () => this.renderExtras());
    Hooks.on('story', () => this.renderExtras());
    Hooks.on('tab', (p) => {
      if (p.key === 'world'){
        const w = World.w();
        World.visit(w.scene);
        this.renderWorld(true);
      }
    });
    Hooks.on('stateReset', () => { this.cat = 'crop'; this.storyId = null; this.renderWorld(true); });
    Hooks.on('tick', () => this.tickBarrels());
    Hooks.on('shopRender', (p) => {
      const d = document.createElement('div');
      d.className = 'shop-item';
      d.style.background = '#efffe0';
      d.innerHTML = '<span class="si-em">🧺</span>' +
        '<div class="si-info"><div class="si-name">出售背包里的作物与佳酿</div>' +
        '<div class="si-meta">一键换成金币，节日当天价格翻倍</div></div>' +
        '<button class="si-buy" data-act="sellCrops">全部卖</button>';
      p.list.insertBefore(d, p.list.firstChild);
    });
  },

  /* ---------------- 场景导航 ---------------- */
  renderSceneBar(){
    const bar = $('sceneBar');
    if (!bar) return;
    const cur = World.w().scene;
    const html = DATA.SCENES.map(s => {
      const ok = World.sceneUnlocked(s.id);
      return '<button class="scene-chip' + (cur === s.id ? ' active' : '') + (ok ? '' : ' locked') + '"' +
        ' data-act="switchScene" data-id="' + s.id + '">' +
        (ok ? s.emoji : '🔒') + ' ' + s.name + '</button>';
    }).join('');
    setHTML(bar, html);
  },

  /* force=true 用于首次加载 / 切回世界页 / 读档，其余时候若世界页不可见则跳过整棵场景 DOM。
     农场页的每次点击原本都会重建十几个卡片和几十个按钮，是流畅度的主要瓶颈。 */
  renderWorld(force){
    if (!state || !state.world) return;
    this.renderExtras();
    if (!force && typeof activeTab === 'function' && activeTab() !== 'world') return;
    this.renderSceneBar();
    this.renderScene();
    // 扩展模块在这里追加内容，保证切页签 / 读档 / 任何刷新都会带上
    this.afterRender.forEach(fn => { try { fn(); } catch(e){ console.error('[afterRender]', e); } });
  },

  renderExtras(){
    if (!state || !state.world) return;
    const w = World.w();
    const f = DATA.festival(state.day);
    const parts = [];
    if (f) parts.push('<span class="nb-i">' + f.emoji + ' ' + esc(f.name) + '</span> ' + esc(f.desc));
    else {
      const ch = World.currentChapter();
      parts.push(ch ? ('📖 ' + esc(ch.title) + ' · ' + esc(ch.goal.label))
                    : '🌅 主线已完成，山谷还会一直长下去');
    }
    const bagN = World.invList().reduce((s, x) => s + x.n, 0);
    parts.push('🎒 背包 ' + bagN + ' 件 · 🏛️ 图鉴 ' + World.foundCount() + '/' + DATA.collectTotal);
    const nb = $('noticeBar');
    setHTML(nb, parts.join('　·　'));
    nb.classList.remove('hidden');

    $('storyBtn').classList.toggle('badge', !!w.story.pending);
    const sm = $('btnSellMode');
    const auto = World.autoSellOn();
    setText(sm, auto ? '💰 自动出售' : '🧺 留作原料');
    sm.classList.toggle('on', !auto);
    setText($('bagCount'), '背包 ' + bagN + ' 件 · 田 ' + plotCount() + ' 块');
  },

  sceneHeadHTML(s){
    let v = '';
    switch(s.id){
      case 'town':    v = '好感 ' + World.heartsTotal() + '♥'; break;
      case 'mine':    v = '⚡ ' + Math.round(state.stamina) + ' · 挖 ' + World.w().stats.mine + ' 次'; break;
      case 'forge':   v = '工具 ' + Object.keys(World.w().tools).length + ' 件'; break;
      case 'cellar':  v = '🛢️ ' + World.w().barrels.length + '/' + World.w().barrelSlots; break;
      case 'museum':  v = '图鉴 ' + World.foundCount() + '/' + DATA.collectTotal; break;
    }
    return '<span class="sh-em">' + s.emoji + '</span>' +
      '<div style="min-width:0;flex:1"><div class="sh-t">' + esc(s.name) + '</div>' +
      '<div class="sh-d">' + esc(s.desc) + '</div></div>' +
      '<span class="sh-v">' + esc(v) + '</span>';
  },

  renderScene(){
    const w = World.w();
    const s = DATA.SCENES.find(x => x.id === w.scene) || DATA.SCENES[0];
    const body = $('sceneBody');
    // 刷新前记下滚动位置，避免任何一次自动重绘都把用户弹回顶部
    const keep = this._resetScroll ? 0 : body.scrollTop;
    this._resetScroll = false;
    const headHTML = this.headRenderers[s.id] ? this.headRenderers[s.id]() : this.sceneHeadHTML(s);
    setHTML($('sceneHead'), headHTML);
    let html;
    if (!World.sceneUnlocked(s.id)){
      html = card('🔒 这里还没开放', '<div class="card-d">' + esc(World.reqText(s.unlock)) +
        '<br>推进主线剧情或完成献祭包，就能打开新的地方。</div>', 'dark');
    } else if (this.sceneRenderers[s.id]){
      html = this.sceneRenderers[s.id]();
    } else {
      switch(s.id){
        case 'town':    html = this.townHTML(); break;
        case 'mine':    html = this.mineHTML(); break;
        case 'forge':   html = this.forgeHTML(); break;
        case 'cellar':  html = this.cellarHTML(); break;
        case 'museum':  html = this.museumHTML(); break;
        default:        html = '';
      }
    }
    // 内容没变就不重建 DOM；afterRender 追加的卡片用 data-extra 标记保持幂等
    setHTML(body, html);
    body.scrollTop = keep;
  },

  /* ---------------- 🏘️ 小镇 ---------------- */
  townHTML(){
    const w = World.w();
    const ch = World.currentChapter();
    const f = DATA.festival(state.day);
    let html = '';

    // 主线
    const newStory = !!w.story.pending;
    html += card('📜 主线剧情 <span class="ct-x">' + (w.story.chapter) + '/' + DATA.STORY.length + ' 章</span>',
      '<div class="quest' + (newStory ? ' new' : '') + '">' +
        '<span class="q-em">' + (ch ? '📖' : '🌅') + '</span>' +
        '<div class="q-main"><div class="q-t">' + (ch ? esc(ch.title) : '山谷的春天 · 全章完成') + '</div>' +
        '<div class="q-d">' + (ch ? '目标：' + esc(ch.goal.label) : '自由经营、收集与酿酒的日子开始了') + '</div></div>' +
        btn('openStory', newStory ? '📖 新剧情' : '📖 阅读', undefined, undefined, newStory ? 'gold' : '') +
      '</div>' +
      (w.ending ? '<div class="card-d" style="margin-top:5px">🌟 你已完成全部主线，献祭墙每一格都亮着。</div>' : ''),
      newStory ? 'gold' : '');

    // 居民
    let npcRows = '';
    DATA.NPCS.forEach(n => {
      if (n.map) return; // 地图居民在他们自己的地图页里出现
      const rec = World.npc(n.id);
      const hearts = '♥'.repeat(rec.hearts) + '♡'.repeat(5 - rec.hearts);
      npcRows += rowHTML({
        em: n.emoji, t: n.name + '  ' + hearts,
        d: n.role + ' · 喜欢 ' + n.likes.map(id => DATA.item(id).emoji).join(''),
        right: btn('npcTalk', '聊', n.id) + btn('npcGift', '礼', n.id, undefined, 'gold')
      });
    });
    html += card('👥 镇上的人 <span class="ct-x">送礼每天一次</span>', npcRows +
      '<div class="card-d" style="margin-top:3px">送对喜欢的礼物 +2♥，普通礼物 +1♥；每颗心还会带回一点金币。</div>');

    // 扩建
    const e = DATA.EXPANSIONS[w.farmLevel];
    let exInner = '<div class="card-d">当前 <b>' + plotCount() + '</b> 块地 · 已扩建 ' + w.farmLevel + '/' + DATA.EXPANSIONS.length + ' 级</div>';
    if (e){
      const can = World.reqMet(e.unlock);
      exInner += progHTML(w.farmLevel, DATA.EXPANSIONS.length, 'gold');
      exInner += '<div class="card-d">下一级：' + esc(e.name) + ' → <b>' + e.plots + '</b> 块<br>' +
        '需要 ' + e.coins + '🪙 + ' + esc(World.costText(e.input)) +
        (can ? '' : '<br><span style="color:#b04a34">🔒 ' + esc(World.reqText(e.unlock)) + '</span>') + '</div>';
      exInner += '<button class="btn-m" data-act="expand">🪚 找木匠扩建</button>';
    } else {
      exInner += '<div class="card-d">🌾 整片山谷都开垦完了，了不起。</div>';
    }
    html += card('🪚 纪师傅的扩建铺', exInner);

    // 背包 / 出售
    const list = World.invList().sort((a,b) => a.item.kind.localeCompare(b.item.kind));
    let inv = '<div style="display:flex;gap:5px;margin-bottom:4px">' +
      btn('sellCrops', '🧺 卖作物/佳酿', undefined, undefined, 'gold') +
      btn('sellMinerals', '🪨 卖矿石/宝石', undefined, undefined, 'gray') +
      btn('sellFish', '🐟 卖鱼获', undefined, undefined, 'gray') + '</div>' +
      '<div class="card-d" style="margin-bottom:3px">木材 / 石头 / 煤 / 晶洞会留着扩建和熔炼，不会被一键卖掉。</div><div class="inv-list">';
    if (!list.length) inv += '<div class="inv-empty">背包是空的<br>把「自动出售」切成「留作原料」就能攒下收成</div>';
    list.forEach(x => {
      inv += rowHTML({
        em: x.item.emoji, t: x.item.name + ' ×' + x.n,
        d: (x.item.kind === 'drink' ? '佳酿 · ' : '') + '单价 ' + World.priceOf(x.id) + '🪙',
        right: btn('sellOne', '卖 1', x.id)
      });
    });
    inv += '</div>';
    html += card('🎒 背包 <span class="ct-x">' + World.invList().reduce((s,x)=>s+x.n,0) + ' 件</span>', inv);

    if (f) html += card(f.emoji + ' 今日节日 · ' + esc(f.name),
      '<div class="card-d">' + esc(f.desc) + '。节日每 40 天轮回一次，四季各一个。</div>', 'gold');
    if (w.story.diary.length){
      html += card('🗒️ 山谷手记', w.story.diary.slice(0,5).map(d =>
        '<div class="diary">· ' + esc(d.text) + '</div>').join(''), 'dark');
    }
    return html;
  },

  /* ---------------- ⛏️ 矿洞 ---------------- */
  mineHTML(){
    const w = World.w();
    const f = DATA.festival(state.day);
    let html = card('⛏️ 矿洞 <span class="ct-x">⚡ ' + Math.round(state.stamina) + '/' + state.maxStamina + '</span>',
      '<div class="card-d">每趟消耗体力，带回 2~3 种材料；运气好会撞上富矿脉。' +
      (f && f.effect === 'stamina' ? ' <b style="color:#3f7024">今天免体力！</b>' : '') +
      (f && f.effect === 'rare' ? ' <b style="color:#6b46a8">今天古物掉率翻倍！</b>' : '') + '</div>');
    DATA.MINE_LAYERS.forEach(L => {
      const ok = World.reqMet(L.unlock);
      const cost = (f && f.effect === 'stamina') ? 0 : Math.max(2, L.cost - World.bonus('mineOff'));
      html += '<div class="layer' + (ok ? '' : ' locked') + '">' +
        '<span class="l-em">' + L.emoji + '</span>' +
        '<div class="l-main"><div class="l-t">' + esc(L.name) + ' · ' + cost + '⚡</div>' +
        '<div class="l-d">' + esc(ok ? L.desc : World.reqText(L.unlock)) + '</div></div>' +
        (ok ? btn('mine', '挖一趟', L.id, undefined, 'gold') : '<span class="pill warn">未开放</span>') +
      '</div>';
    });
    if (w.lastMine){
      const loot = Object.keys(w.lastMine.got).map(id =>
        DATA.item(id).emoji + DATA.item(id).name + '×' + w.lastMine.got[id]).join('　');
      html += card('🧺 上一趟带回', '<div class="loot-box">' + (w.lastMine.event ? esc(w.lastMine.event) + '<br>' : '') + esc(loot) + '</div>');
    }
    if (World.inv('geode') > 0){
      html += card('🪩 晶洞', '<div class="card-d">攒了 <b>' + World.inv('geode') + '</b> 个晶洞，去铁匠铺敲开能出古物。</div>' +
        btn('switchScene', '🔨 去铁匠铺', 'forge'));
    }
    return html;
  },

  /* ---------------- 🔨 铁匠铺 ---------------- */
  forgeHTML(){
    const w = World.w();
    let html = card('🔥 熔炉', '<div class="card-d">矿石 + 煤 → 矿锭。锻造等级越高，偶尔能一炉出两块。</div>');
    DATA.SMELT.forEach(r => {
      const ok = World.smeltUnlocked(r);
      const can = ok && World.has(r.input);
      html += rowHTML({
        em: DATA.item(r.id).emoji, t: DATA.item(r.id).name,
        d: (ok ? World.costText(r.input) : World.reqText(r.unlock)),
        right: btn('smelt', '熔炼', r.id, undefined, can ? 'gold' : 'gray', !ok)
      });
    });
    html += '</div>';

    html += card('🔨 锻造台 <span class="ct-x">已打造 ' + Object.keys(w.tools).reduce((s,k)=>s+w.tools[k],0) + ' 件</span>',
      '<div class="card-d">工具是永久加成，会一直生效。</div>');
    DATA.FORGE.forEach(r => {
      const ok = World.forgeUnlocked(r);
      const owned = w.tools[r.id] || 0;
      const maxed = r.repeat ? owned >= (r.maxRepeat || 1) : owned > 0;
      const can = ok && !maxed && state.coins >= r.coins && World.has(r.input);
      const eff = Object.keys(r.effect || {}).map(k => ({
        autoWater:'自动浇水', staminaOff:'省体力', extraCrop:'多收 1 个', mineOff:'挖矿省体力',
        luck:'幸运', barrel:'桶位+1', maxStamina:'体力上限+30'
      }[k] || k) + (r.effect[k] > 1 && k !== 'autoWater' ? '×' + r.effect[k] : '')).join(' / ');
      html += rowHTML({
        em: r.emoji, t: r.name + (owned ? '  ·  已有 ' + owned : ''),
        d: (ok ? (r.coins + '🪙 + ' + World.costText(r.input) + ' · ' + eff) : World.reqText(r.unlock)) +
           (maxed ? ' · 已满' : ''),
        right: btn('forge', maxed ? '完成' : '打造', r.id, undefined, can ? 'gold' : 'gray', !can)
      });
    });
    html += '</div>';

    html += card('🪩 敲开晶洞', '<div class="card-d">持有 ' + World.inv('geode') + ' 个 · 里面可能藏着稀有古物或星之碎片</div>' +
      btn('geode', '🔨 敲 1 个', undefined, undefined, 'gold'));

    const bonuses = [
      '🚿 自动浇水 ' + (World.bonus('autoWater') === 999 ? '全场' : World.bonus('autoWater') + ' 块'),
      '⚡ 农活省体力 ' + World.bonus('staminaOff'),
      '⛏️ 挖矿省体力 ' + World.bonus('mineOff'),
      '🍀 幸运 +' + Math.round(World.bonus('luck') * 100) + '%',
      '🛢️ 酒桶 ' + w.barrelSlots + ' 个'
    ].map(t => '<span class="pill">' + t + '</span>').join('');
    html += card('📊 当前装备加成', bonuses, 'dark');
    return html;
  },

  /* ---------------- 🍷 酒窖 ---------------- */
  cellarHTML(){
    const w = World.w();
    let html = card('🛢️ 酒桶 <span class="ct-x">' + w.barrels.length + '/' + w.barrelSlots + ' 使用中</span>',
      '<div class="card-d">酿好后别急着收：继续陈到 2 倍时间出银质，3 倍出金质，售价更高。</div>');

    for (let i = 0; i < w.barrelSlots; i++){
      const b = w.barrels[i];
      if (!b){
        html += '<div class="barrel"><div class="b-head"><span class="l-em">🛢️</span>' +
          '<span class="b-name">空桶 #' + (i+1) + '</span></div>' +
          '<div class="card-d">放入作物开始发酵</div>' +
          '<button class="btn-m" data-act="brewPicker">🍇 选配方入桶</button></div>';
        continue;
      }
      const r = DATA.BREW.find(x => x.id === b.rid) || { name:'?' };
      const st = World.barrelState(b);
      const pct = (st.pct * 100).toFixed(1);
      html += '<div class="barrel' + (st.ready ? ' ready' : '') + '">' +
        '<div class="b-head"><span class="l-em">' + DATA.item(b.rid).emoji + '</span>' +
        '<span class="b-name">' + esc(r.name) + '</span>' +
        (st.ready ? '<span class="b-q ' + st.quality + '">' + st.qName + '</span>' : '') +
        '<span class="b-time" data-btime="' + i + '">' + (st.ready ? '可收酒' : '还需 ' + st.left.toFixed(1) + ' 分') + '</span></div>' +
        '<div class="prog gold"><i data-bfill="' + i + '" style="width:' + pct + '%"></i></div>' +
        '<div class="card-d">' + (st.ready
          ? '陈酿完成，品质 ' + st.qName + ' · 收酒时额外 +' + Math.round((st.qMul-1)*100) + '% 溢价'
          : '发酵中，进度 ' + pct + '%') + '</div>' +
        (st.ready ? '<button class="btn-m gold" data-act="collect" data-id="' + i + '">🍾 收酒</button>' : '') +
      '</div>';
    }
    html += '</div>';

    const total = DATA.collectIds('drink').length;
    const got = World.categoryCount('drink');
    html += card('🍷 酒谱图鉴 <span class="ct-x">' + got + '/' + total + '</span>',
      progHTML(got, total, 'gold') +
      DATA.BREW.map(r => '<span class="pill' + (World.w().collection.found[r.id] ? '' : ' warn') + '">' +
        DATA.item(r.id).emoji + esc(r.name) + '</span>').join('') +
      '<div style="margin-top:5px">' + btn('sellCrops', '💰 出售全部佳酿', undefined, undefined, 'gold') + '</div>');
    html += card('💡 怎么攒原料',
      '<div class="card-d">去农场页把「💰 自动出售」切成「🧺 留作原料」，收获就会进背包；高阶酒还要石英、星之果，得下矿和升级。</div>' +
      btn('switchScene', '⛏️ 去矿洞', 'mine'));
    return html;
  },

  /* ---------------- 🏛️ 陈列室 ---------------- */
  museumHTML(){
    const w = World.w();
    let html = '';

    // 图鉴
    const all = DATA.collectTotal;
    const found = World.foundCount();
    let catBar = '<div class="cat-bar">' + DATA.COLLECT_CATS.map(c =>
      '<button class="cat-chip' + (this.cat === c.id ? ' on' : '') + '" data-act="cat" data-id="' + c.id + '">' +
      c.emoji + c.name + ' ' + World.categoryCount(c.id) + '/' + DATA.collectIds(c.id).length + '</button>').join('') + '</div>';
    let grid = '<div class="coll-grid">';
    DATA.collectIds(this.cat).forEach(id => {
      const it = DATA.item(id);
      const has = !!w.collection.found[id];
      const shown = !!w.collection.displayed[id];
      grid += '<div class="coll-cell' + (has ? '' : ' unknown') + (shown ? ' shown' : '') +
        ' r' + it.rarity + '" data-act="item" data-id="' + id + '">' +
        (has ? it.emoji : '❔') +
        (shown ? '<span class="cc-pin">📌</span>' : '') +
        (has ? '<span class="cc-n">' + w.collection.found[id] + '</span>' : '') + '</div>';
    });
    grid += '</div>';
    html += card('🏛️ 山谷图鉴 <span class="ct-x">' + found + '/' + all + ' · 陈列 ' + World.displayedCount() + ' 件</span>',
      catBar + grid +
      '<div class="card-d" style="margin-top:5px">点格子看详情；陈列的藏品每天带来参观费（每件 8🪙）。集齐一整类有额外奖励。</div>');

    // 献祭包（线性）
    const active = World.activeBundle();
    const doneN = DATA.BUNDLES.filter(b => w.bundles[b.id] && w.bundles[b.id].done).length;
    let bundleInner = '<div class="card-d">六个包必须按顺序完成，每一个都给永久奖励并解锁新内容。</div>' +
      progHTML(doneN, DATA.BUNDLES.length, 'gold');
    if (active){
      const b = active;
      const bs = World.bundleState(b.id);
      bundleInner += '<div class="card-sep"></div><div class="card-t">' + b.emoji + ' ' + esc(b.name) +
        ' <span class="ct-x">' + esc(b.desc) + '</span></div>';
      Object.keys(b.need).forEach(id => {
        const have = Math.min(bs.progress[id] || 0, b.need[id]);
        const done = have >= b.need[id];
        const owned = World.inv(id);
        bundleInner += '<div class="slot' + (done ? ' done' : '') + '">' +
          '<span class="s-em">' + DATA.item(id).emoji + '</span>' +
          '<div class="s-main"><div class="s-t">' + esc(DATA.item(id).name) + ' ' + have + '/' + b.need[id] + '</div>' +
          '<div class="s-d">' + (done ? '已献上 ✓' : ('背包里有 ' + owned + ' 个')) + '</div></div>' +
          (done ? '<span class="pill">✓</span>' : btn('donate', '献上', b.id, id, owned > 0 ? 'gold' : 'gray', owned < 1)) +
        '</div>';
      });
      const rw = b.reward;
      bundleInner += '<div class="card-d" style="margin-top:5px">🎁 奖励：' +
        (rw.coins ? rw.coins + '🪙 ' : '') + (rw.exp ? rw.exp + ' exp ' : '') +
        (rw.toast ? esc(rw.toast) : '') + '</div>';
    } else {
      bundleInner += '<div class="card-d" style="margin-top:5px">🌟 全部献祭包都完成了，山谷的春天回来了。</div>';
    }
    const doneList = DATA.BUNDLES.filter(b => w.bundles[b.id] && w.bundles[b.id].done)
      .map(b => '<span class="pill">' + b.emoji + esc(b.name) + ' ✓</span>').join('');
    if (doneList) bundleInner += '<div style="margin-top:5px">' + doneList + '</div>';
    html += card('🙏 山谷献祭包 <span class="ct-x">' + doneN + '/' + DATA.BUNDLES.length + '</span>', bundleInner, 'gold');

    // 生涯阶梯
    let growth = '<div class="card-d">按动作累积自动达成，奖励直接到账。</div>';
    DATA.GROWTH.forEach(g => {
      const done = World.growthDone(g.id);
      const cur = Object.keys(g.req).map(k => World.growthValue(k) + '/' + g.req[k]).join(' · ');
      growth += '<div class="milestone' + (done ? ' done' : '') + '">' +
        '<span class="m-em">' + (done ? '🏅' : g.emoji) + '</span>' +
        '<div class="m-main"><div class="m-t">' + esc(g.name) + (done ? ' ✓' : '') + '</div>' +
        '<div class="m-d">' + esc(g.text) + '　[' + cur + ']</div></div>' +
        '<span class="r-price">' + (done ? '已领' : g.reward.coins + '🪙') + '</span></div>';
    });
    html += card('📈 生涯阶梯 <span class="ct-x">' + Object.keys(w.growth).length + '/' + DATA.GROWTH.length + '</span>', growth, 'dark');

    // 技能
    let skills = '';
    DATA.SKILLS.forEach(s => {
      const lv = World.skillLv(s.id);
      const cur = w.skills[s.id] || 0;
      skills += '<div style="margin-bottom:5px"><div class="card-d"><b>' + s.emoji + ' ' + s.name +
        ' Lv.' + lv + '/' + s.max + '</b> · ' + esc(s.desc) + '</div>' +
        progHTML(cur % s.per, s.per, 'blue') + '</div>';
    });
    html += card('🎓 技能', skills);
    return html;
  },

  /* ---------------- 剧情弹层 ---------------- */
  openStory(){
    const w = World.w();
    const id = w.story.pending || (World.currentChapter() ? World.currentChapter().id : null);
    this.storyId = id;
    this.storyLine = 0;
    this.renderStory();
    showSheet('story');
  },
  renderStory(){
    const box = $('storyBody');
    const w = World.w();
    const pending = w.story.pending;
    const ch = DATA.STORY.find(c => c.id === (pending || (World.currentChapter() ? World.currentChapter().id : '')));
    if (!ch){
      $('storyTitle').textContent = '📖 山谷物语 · 尾声';
      box.innerHTML = card('🌅 故事讲完了',
        '<div class="card-d">主线十章全部完成。献祭墙亮着，酒窖有陈酿，田里还有下一季。<br>想继续就从图鉴、深层矿脉和金质陈酿开始吧。</div>', 'gold') +
        (w.story.diary.length ? card('🗒️ 山谷手记', w.story.diary.slice(0,10).map(d =>
          '<div class="diary">· ' + esc(d.text) + '</div>').join('')) : '');
      return;
    }
    $('storyTitle').textContent = '📖 ' + ch.title;
    const isReading = !!pending && this.storyId === pending;
    const lines = ch.lines;
    const shown = isReading ? lines.slice(0, this.storyLine + 1) : lines;
    let html = '<div class="story-ch">' + esc(ch.title) + '</div>';
    shown.forEach(l => {
      const npc = DATA.npcById(l.who);
      const who = npc ? npc.name : (l.who === '📜' ? '祖父的信' : '旁白');
      html += '<div class="story-line"><span class="sl-em">' + (npc ? npc.emoji : l.who) + '</span>' +
        '<div><span class="sl-who">' + esc(who) + '</span>' +
        '<span class="sl-txt">' + esc(l.text) + '</span></div></div>';
    });
    if (isReading){
      const last = this.storyLine >= lines.length - 1;
      html += '<button class="btn-m gold" data-act="storyNext">' + (last ? '📌 记下目标，开始行动' : '继续 →') + '</button>';
    } else {
      html += '<div class="story-goal">🎯 当前目标：' + esc(ch.goal.label) + '<br>' +
        '<span style="font-weight:600;font-size:9.5px">完成后会自动推进到下一章，不用回来交任务。</span></div>' +
        '<button class="btn-m" data-act="storyReread">🔁 重读这一章</button>';
    }
    if (w.story.diary.length){
      html += card('🗒️ 最近的手记', w.story.diary.slice(0,4).map(d =>
        '<div class="diary">· ' + esc(d.text) + '</div>').join(''), 'dark');
    }
    box.innerHTML = html;
  },

  /* ---------------- 通用弹层 ---------------- */
  openPicker(title, html){
    $('pickerTitle').textContent = title;
    $('pickerBody').innerHTML = html;
    showSheet('picker');
  },
  openItemDetail(id){
    const it = DATA.item(id);
    const w = World.w();
    const has = !!w.collection.found[id];
    const shown = !!w.collection.displayed[id];
    const owned = World.inv(id);
    const rar = ['','普通','稀有','史诗','传说'][it.rarity] || '';
    let html = '<div class="detail-hero"><div class="dh-em">' + (has ? it.emoji : '❔') + '</div>' +
      '<div class="dh-t">' + esc(has ? it.name : '未发现的藏品') + '</div>' +
      '<div class="dh-d">' + (has ? esc(it.desc) : '去矿洞、酒窖或剧情里找找它。') +
      '<br><span class="pill ' + (it.rarity >= 3 ? 'rare' : '') + '">' + rar + '</span>' +
      '<span class="pill">背包 ' + owned + '</span>' +
      '<span class="pill">发现 ' + (w.collection.found[id] || 0) + ' 次</span></div></div>';
    if (has){
      html += '<div style="display:flex;gap:6px">' +
        btn('display', shown ? '📌 撤下陈列' : '🏛️ 陈列展出', id, undefined, 'gold') +
        (owned > 0 && it.sell > 0 ? btn('sellOne', '💰 卖 1', id) : '') +
      '</div>';
      html += '<div class="card-d" style="margin-top:8px">陈列后每件每天带来 8🪙 参观费；集齐一整类还有额外奖励。</div>';
    }
    this.openPicker('🏛️ 藏品详情', html);
  },
  openBrewPicker(){
    const w = World.w();
    let html = '<div class="card-d" style="margin-bottom:7px">选一份配方放入空桶。原料从背包扣，酿好后收进背包。</div>';
    DATA.BREW.forEach(r => {
      const ok = World.brewUnlocked(r) && state.level >= r.lv;
      const can = ok && World.has(r.input) && w.barrels.length < w.barrelSlots;
      html += '<div class="p-row' + (ok ? '' : ' locked') + '"><span class="p-em">' + DATA.item(r.id).emoji + '</span>' +
        '<div class="p-main"><div class="p-t">' + esc(r.name) + ' · ' + r.minutes + ' 分钟</div>' +
        '<div class="p-d">' + (ok ? esc(World.costText(r.input)) + ' · 售 ' + World.priceOf(r.id) + '🪙' :
          (state.level < r.lv ? '需要 Lv.' + r.lv : esc(World.reqText(r.unlock)))) + '</div></div>' +
        btn('brewPick', can ? '入桶' : '🔒', r.id, undefined, can ? 'gold' : 'gray', !can) + '</div>';
    });
    this.openPicker('🍇 选择酒谱', html);
  },
  openGiftPicker(npcId){
    const n = DATA.npcById(npcId);
    if (!n) return;
    this._giftNpc = npcId;
    const list = World.invList();
    const loved = n.loves ? n.loves.map(id => DATA.item(id).name).join('、') : '';
    let html = '<div class="card-d" style="margin-bottom:7px">送给 ' + esc(n.name) + '。' +
      esc(n.likes.map(id => DATA.item(id).name).join('、')) + ' 是 TA 喜欢的。' +
      (loved ? '<br><b style="color:#b04a34">最喜欢：</b>' + esc(loved) + '（好感 +3）' : '') + '</div>';
    if (!list.length) html += '<div class="p-empty">背包空空的，先去攒点东西吧</div>';
    list.forEach(x => {
      const loved = n.likes.indexOf(x.id) >= 0;
      html += '<div class="p-row"><span class="p-em">' + x.item.emoji + '</span>' +
        '<div class="p-main"><div class="p-t">' + esc(x.item.name) + ' ×' + x.n + (loved ? ' <span class="pill hot">很喜欢</span>' : '') + '</div>' +
        '<div class="p-d">' + esc(x.item.kind === 'drink' ? '佳酿' : x.item.desc) + '</div></div>' +
        btn('giftPick', '送出', x.id, npcId, loved ? 'gold' : '') + '</div>';
    });
    this.openPicker('🎁 送礼物', html);
  },
  openNpcTalk(npcId){
    const n = DATA.npcById(npcId);
    if (!n) return;
    const rec = World.npc(npcId);
    let html = '<div class="detail-hero"><div class="dh-em">' + n.emoji + '</div>' +
      '<div class="dh-t">' + esc(n.name) + '</div><div class="dh-d">' + esc(n.role) +
      ' · ' + '♥'.repeat(rec.hearts) + '♡'.repeat(5 - rec.hearts) + '</div></div>';
    n.hello.forEach(t => {
      html += '<div class="story-line"><span class="sl-em">' + n.emoji + '</span>' +
        '<div><span class="sl-who">' + esc(n.name) + '</span><span class="sl-txt">' + esc(t) + '</span></div></div>';
    });
    const ch = World.currentChapter();
    if (ch && ch.npc === npcId){
      html += '<div class="story-goal">🎯 正等着你去办：' + esc(ch.goal.label) + '</div>';
    }
    html += '<div style="margin-top:8px">' + btn('npcGift', '🎁 送个礼物', npcId, undefined, 'gold') + '</div>';
    this.openPicker('💬 聊天', html);
  },

  /* ---------------- 每秒刷新酒桶进度 ---------------- */
  tickBarrels(){
    const now = Date.now();
    if (now - this._tick < 1000) return;
    this._tick = now;
    const w = World.w();
    document.querySelectorAll('[data-bfill]').forEach(el => {
      const i = parseInt(el.dataset.bfill, 10);
      const b = w.barrels[i];
      if (!b) return;
      const st = World.barrelState(b);
      el.style.width = (st.pct * 100).toFixed(1) + '%';
      const t = document.querySelector('[data-btime="' + i + '"]');
      if (t && !st.ready) t.textContent = '还需 ' + st.left.toFixed(1) + ' 分';
    });
  },

  /* ---------------- 动作分发 ---------------- */
  action(act, id, id2, el){
    const w = World.w();
    if (this.actions[act]){ this.actions[act].call(this, id, id2, el); return; }
    switch(act){
      case 'switchScene': {
        if (!World.sceneUnlocked(id)){ toast('🔒 ' + World.reqText((DATA.SCENES.find(s=>s.id===id)||{}).unlock)); Sound.play('error'); break; }
        w.scene = id;
        World.visit(id);
        Hooks.fire('sceneSwitch', { id:id });
        this._resetScroll = true;
        this.renderWorld();
        break;
      }
      case 'autoSell':   World.toggleAutoSell(); break;
      case 'quickSell':  World.sellKind(['crop','drink']); break;
      case 'sellCrops':  World.sellKind(['crop','drink']); hideSheets(); break;
      case 'sellMinerals': World.sellKind(['ore','gem']); break;
      case 'sellFish':    World.sellKind(['fish']); break;
      case 'sellOne': {
        const g = World.sellItem(id, 1);
        if (g){ Sound.play('sell'); toast('💰 +' + g + ' 🪙'); }
        hideSheets(); this.renderWorld();
        break;
      }
      case 'openStory':  this.openStory(); break;
      case 'storyNext': {
        const ch = DATA.STORY.find(c => c.id === this.storyId);
        if (!ch) break;
        this.storyLine++;
        if (this.storyLine >= ch.lines.length){
          World.markStoryRead(this.storyId);
          this.storyId = null;
          this.renderExtras();
        }
        this.renderStory();
        break;
      }
      case 'storyReread': {
        const cur = World.currentChapter();
        if (cur){ this.storyId = cur.id; this.storyLine = 0; w.story.pending = cur.id; this.renderStory(); this.renderExtras(); }
        break;
      }
      case 'mine':       World.mine(id); break;
      case 'smelt':      World.smelt(id); break;
      case 'forge':      World.forge(id); break;
      case 'geode':      World.openGeode(); break;
      case 'expand':     World.expand(); break;
      case 'brewPicker': this.openBrewPicker(); break;
      case 'brewPick':   World.startBrew(id); hideSheets(); break;
      case 'collect':    World.collectBarrel(parseInt(id,10)); break;
      case 'cat':        this.cat = id; this.renderWorld(); break;
      case 'item':       this.openItemDetail(id); break;
      case 'display':    World.display(id); this.openItemDetail(id); break;
      case 'donate':     World.donate(id, id2); break;
      case 'npcTalk':    this.openNpcTalk(id); break;
      case 'npcGift':    this.openGiftPicker(id); break;
      case 'giftPick':   World.gift(id2, id); hideSheets(); break;
      default: break;
    }
  }
};

UI.init();
