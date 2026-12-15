/* =========================================================
   ui2.js —— 广场(感情线) / 钓场 / 宠物小屋 的界面与交互
   通过 UI.sceneRenderers / UI.headRenderers / UI.actions 注册，不改旧文件
   ========================================================= */
'use strict';

const UI2 = {
  fishCfg: null,
  fishPhase: '',
  fishPos: 50,
  fishT0: 0,
  raf: 0,
  eventCtx: null,

  /* ---------------- 注册 ---------------- */
  init(){
    const self = this;
    UI.headRenderers.social  = () => this.headHTML('💌', '山谷广场', '六段还没说完的故事，都在这里', '好感 ' + Romance.totalHearts() + '♥');
    UI.headRenderers.fishing = () => this.headHTML('🎣', '钓场', '四季鱼池，收竿看时机', '🐟 ' + World.w().stats.fish + ' 条');
    UI.headRenderers.pethome = () => this.headHTML('🐾', '宠物小屋', '领养、养成、产出与宠物秀',
      '🐾 ' + Pets.petCoins() + ' · ' + Pets.owned().length + '/' + World.w().petHouse);

    UI.sceneRenderers.social  = () => this.socialHTML();
    UI.sceneRenderers.fishing = () => this.fishingHTML();
    UI.sceneRenderers.pethome = () => this.petHTML();

    const A = UI.actions;
    A.rDetail       = (id) => this.openRomanceDetail(id);
    A.rGift         = (id) => UI.openGiftPicker(id);
    A.rTalk         = (id) => Romance.chat(id);
    A.rDate         = (id) => this.openDatePicker(id);
    A.datePick      = (id, id2) => { Romance.date(id2, id); hideSheets(); };
    A.rBouquet      = (id) => Romance.giveBouquet(id);
    A.rPropose      = (id) => Romance.propose(id);
    A.rEvent        = (id, id2) => this.openEvent({ npc:id, idx:parseInt(id2,10) });
    A.eventChoice   = (id, id2) => this.chooseEvent(id, id2);
    A.rHelp         = (id) => Romance.setHelp(id);
    A.partnerHug    = () => this.hug();
    A.buyGift       = (id) => this.buyGift(id);

    A.petAdopt      = (id) => Pets.adopt(id);
    A.petDetail     = (id) => this.openPetDetail(id);
    A.petFeed       = (id) => Pets.feed(id);
    A.petPlay       = (id) => Pets.play(id);
    A.petTrain      = (id) => Pets.train(id);
    A.petCollect    = (id) => Pets.collect(id);
    A.petCollectAll = () => Pets.collectAll();
    A.petJob        = (id) => Pets.jobDone(id);
    A.petDispatch   = (id, id2) => { Pets.dispatch(id, id2); hideSheets(); };
    A.petFollow     = (id) => Pets.setFollow(id);
    A.petRelease    = (id) => this.openReleaseConfirm(id);
    A.petReleaseYes = (id) => { Pets.release(id); hideSheets(); };
    A.bondOpen      = () => this.openBondEvent();
    A.bondClose     = () => { Romance.readBondScene(this.bondIdx); hideSheets(); };
    A.cook          = (id) => Cook.cook(id);
    A.eat           = (id) => Cook.eat(id);
    A.petRename     = (id) => this.openRename(id);
    A.petRenameSave = (id) => { const v = $('petNameInput'); if (v) Pets.rename(id, v.value.trim()); hideSheets(); };
    A.petEgg        = (id) => Pets.buyEgg(parseInt(id,10));
    A.petHatch      = (id) => Pets.hatch(parseInt(id,10));
    A.petHouse      = () => Pets.upgradeHouse();
    A.petExchange   = () => Pets.exchange();
    A.petShow       = () => Pets.show();

    A.fishStart     = (id) => Fishing.begin(id);
    A.fishAgain     = () => { if (this.fishCfg) Fishing.begin(this.fishCfg.spot.id); };
    A.fishStrike    = () => this.fishStrike();
    A.fishBaitBuy   = (id) => Fishing.buyBait(id);
    A.fishBaitSet   = (id) => Fishing.setBait(id);
    A.fishRod       = (id) => Fishing.buyRod(id);
    A.sideDonate    = (id, id2) => SideBundles.donate(id, id2);

    A.petFollower   = () => {
      const id = World.w().follower;
      if (id) this.openPetDetail(id);
    };

    Hooks.on('openFishGame', (cfg) => this.startFishGame(cfg));
    Hooks.on('openHeartEvent', (p) => this.openEvent(p));
    Hooks.on('heartPending', () => this.renderBadges());
    UI.afterRender.push(() => this.appendExtras());
    Hooks.on('render', () => this.renderBadges());
    Hooks.on('hud', () => this.renderBadges());
    Hooks.on('tab', (p) => { if (p.key !== 'world') this.closeFishGame(); });
    Hooks.on('sceneSwitch', () => this.closeFishGame());
    Hooks.on('bondPending', () => this.renderBadges());

    // 钓鱼用空格收竿，捕获阶段拦掉专注页的空格开始计时
    document.addEventListener('keydown', (e) => {
      if (e.code === 'Space' && !$('fishgame').classList.contains('hidden')){
        e.preventDefault(); e.stopImmediatePropagation();
        this.fishStrike();
      }
    }, true);
    document.querySelectorAll('.fg-x').forEach(b => b.addEventListener('click', () => this.closeFishGame()));
    $('scrim').addEventListener('click', () => this.closeFishGame());
    $('petFollow').addEventListener('click', () => {
      const id = World.w().follower;
      if (id) this.openPetDetail(id);
    });
  },

  headHTML(em, title, desc, val){
    return '<span class="sh-em">' + em + '</span>' +
      '<div style="min-width:0;flex:1"><div class="sh-t">' + esc(title) + '</div>' +
      '<div class="sh-d">' + esc(desc) + '</div></div>' +
      '<span class="sh-v">' + esc(val) + '</span>';
  },

  /* ---------------- HUD 附加 ---------------- */
  renderBadges(){
    if (!state || !state.world) return;
    const w = World.w();
    setText($('petCoins'), '🐾 ' + Pets.petCoins());
    const pending = DATA.ROMANCE.filter(d => {
      const r = w.romance[d.id]; return r && r.pending !== null && r.pending !== undefined;
    }).length;
    $('storyBtn').classList.toggle('badge', !!w.story.pending || pending > 0);

    const box = $('petFollow');
    if (w.follower && w.pets[w.follower]){
      const p = DATA.petById(w.follower), r = Pets.rec(w.follower);
      if (!p){ box.classList.add('hidden'); return; }
      box.classList.remove('hidden');
      setHTML(box, '<span class="pf-em">' + p.emoji + '</span>' +
        '<span class="pf-name">' + esc(r.name) + '</span>' +
        (Pets.ready(w.follower) ? '<span class="pf-dot">🐾</span>' : ''));
    } else box.classList.add('hidden');
  },

  /* ---------------- 旧场景里追加内容 ---------------- */
  appendExtras(){
    if (!state || !state.world) return;
    const w = World.w();
    const body = $('sceneBody');
    // 幂等：setHTML 做 diff 后不一定会重建 DOM，先清掉自己上次的卡片再插入
    body.querySelectorAll('[data-extra]').forEach(n => n.remove());
    const tag = (html) => {
      const tmp = document.createElement('div');
      tmp.innerHTML = html;
      while (tmp.firstChild){
        tmp.firstChild.setAttribute('data-extra', '1');
        body.appendChild(tmp.firstChild);
      }
    };
    if (w.scene === 'town'){
      const d = document.createElement('div');
      d.innerHTML = this.questCard();
      d.firstChild.setAttribute('data-extra', '1');
      body.insertBefore(d.firstChild, body.firstChild);   // 每日委托放在最显眼处
      tag(this.cookCard());
    } else if (w.scene === 'museum'){
      tag(this.sideBundleCard());
    }
  },

  questCard(){
    Quests.refresh();
    const w = World.w();
    let inner = '<div class="card-d">每天三件小事，顺手做完就能拿金币和爪印币。</div>';
    w.daily.quests.forEach(q => {
      const cur = Quests.progress(q);
      inner += '<div class="row"><span class="r-em">' + (q.done ? '✅' : '📋') + '</span>' +
        '<div class="r-main"><div class="r-t">' + esc(q.text) + (q.done ? ' · 完成' : '') + '</div>' +
        '<div class="r-d">' + cur + '/' + q.target + ' · +' + q.coins + '🪙 +' + q.petCoins + '🐾</div></div>' +
        progHTML(cur, q.target, q.done ? '' : 'gold') + '</div>';
    });
    return card('📋 公告板 · 今日委托 <span class="ct-x">第 ' + state.day + ' 天</span>', inner, 'dark');
  },

  cookCard(){
    let inner = '<div class="card-d">把作物、鱼获和宠物产出做成菜：吃了回体力，送人也讨喜。</div>';
    DATA.RECIPES.forEach(r => {
      const can = World.has(r.input);
      inner += rowHTML({ em:r.emoji, t:r.name + ' · +' + r.stamina + '⚡',
        d:World.costText(r.input),
        right:btn('cook', can ? '做' : '缺料', r.id, undefined, can ? 'gold' : 'gray', !can) });
    });
    const dishes = Cook.dishes();
    if (dishes.length){
      inner += '<div class="card-sep"></div><div class="card-d">背包里的成品：</div>';
      dishes.forEach(r => {
        inner += rowHTML({ em:r.emoji, t:r.name + ' ×' + World.inv(r.id),
          d:'恢复 ' + r.stamina + ' 点体力',
          right:btn('eat', '吃', r.id, undefined, 'gold') });
      });
    }
    return card('🍳 厨房 · 料理 <span class="ct-x">Lv.' + World.skillLv('cooking') + '</span>', inner, 'gold');
  },

  openBondEvent(){
    const w = World.w();
    if (!w.partner) return;
    const def = Romance.def(w.partner), r = Romance.rec(w.partner);
    const idx = r.pendingBond !== null && r.pendingBond !== undefined ? r.pendingBond : 0;
    const sc = (DATA.BOND_SCENES[w.partner] || [])[idx];
    if (!sc) return;
    this.bondIdx = idx;
    $('eventTitle').textContent = '💗 ' + def.name + ' · ' + sc.title;
    $('eventBody').innerHTML = '<div class="story-ch">亲密度 ' + sc.at + ' · ' + esc(sc.title) + '</div>' +
      this.eventLines(sc.lines, def) +
      '<button class="btn-m gold" data-act="bondClose">收好这一天</button>';
    showSheet('event');
  },

  openReleaseConfirm(id){
    const p = DATA.petById(id); if (!p) return;
    const r = Pets.rec(id);
    let html = '<div class="detail-hero"><div class="dh-em">' + p.emoji + '</div>' +
      '<div class="dh-t">让 ' + esc(r.name) + ' 回山谷？</div>' +
      '<div class="dh-d">会退回一部分爪印币（约 ' + Math.round(p.cost * 0.4 + r.lv * 8) +
      '🐾），这只伙伴将不再出现在小屋里。<br>图鉴记录会保留。</div></div>' +
      '<div style="display:flex;gap:6px;margin-top:8px">' +
      btn('petReleaseYes', '确定放归', id, undefined, 'red') +
      '<button class="btn-s gray" data-act="eventClose">再想想</button></div>';
    UI.openPicker('👋 放归', html);
  },

  sideBundleCard(){
    let inner = '<div class="card-d">支线收集包不影响主线六包的顺序，想先做哪个都行。</div>';
    DATA.SIDE_BUNDLES.forEach(b => {
      const st = SideBundles.state(b.id);
      inner += '<div class="card-sep"></div><div class="card-t">' + b.emoji + ' ' + esc(b.name) +
        (st.done ? ' <span class="pill">已完成 ✓</span>' : '') + '</div>' +
        '<div class="card-d">' + esc(b.desc) + '</div>';
      Object.keys(b.need).forEach(id => {
        const have = Math.min(st.progress[id] || 0, b.need[id]);
        const owned = World.inv(id);
        inner += '<div class="slot' + (have >= b.need[id] ? ' done' : '') + '">' +
          '<span class="s-em">' + DATA.item(id).emoji + '</span>' +
          '<div class="s-main"><div class="s-t">' + esc(DATA.item(id).name) + ' ' + have + '/' + b.need[id] + '</div>' +
          '<div class="s-d">背包 ' + owned + ' 个</div></div>' +
          (have >= b.need[id] ? '<span class="pill">✓</span>' :
            btn('sideDonate', '献上', b.id, id, owned > 0 ? 'gold' : 'gray', owned < 1)) + '</div>';
      });
    });
    return card('🎁 支线收集包', inner, 'gold');
  },

  /* =========================================================
     💌 广场 · 感情线
     ========================================================= */
  socialHTML(){
    const w = World.w();
    let html = '';

    // 伴侣卡
    if (w.partner){
      const def = Romance.def(w.partner), r = Romance.rec(w.partner);
      const days = state.day - r.marriedDay;
      let inner = '<div class="quest"><span class="q-em">' + def.emoji + '</span>' +
        '<div class="q-main"><div class="q-t">💍 ' + esc(def.name) + ' · 伴侣</div>' +
        '<div class="q-d">亲密度 ' + r.bond + '/100　·　在一起第 ' + (days+1) + ' 天　·　' +
        esc(def.married[0]) + '</div></div>' + btn('partnerHug', '🤗', undefined, undefined, 'gold') + '</div>';
      if (r.pendingBond !== null && r.pendingBond !== undefined){
        const sc = (DATA.BOND_SCENES[w.partner] || [])[r.pendingBond];
        inner += '<div style="margin-top:5px">' + btn('bondOpen', '💗 ' + (sc ? sc.title : '纪念日'), undefined, undefined, 'gold') + '</div>';
      }
      inner += '<div class="card-d" style="margin-top:5px">每天清晨帮你打理农场：</div>' +
        '<div style="display:flex;gap:4px;margin-top:4px">' +
        [['water','💧 浇田'],['feed','🥣 喂宠物'],['collect','🧺 收产出']].map(x =>
          '<button class="cat-chip' + (w.partnerHelp === x[0] ? ' on' : '') + '" data-act="rHelp" data-id="' + x[0] + '">' + x[1] + '</button>').join('') +
        '</div>';
      html += card('🏡 山谷的家', inner, 'gold');
    }

    // 六位可攻略角色
    let rows = '';
    DATA.ROMANCE.forEach(def => {
      const r = Romance.rec(def.id);
      const cap = Romance.maxHearts(def.id);
      const hearts = '♥'.repeat(r.hearts) + '♡'.repeat(cap - r.hearts);
      const pending = r.pending !== null && r.pending !== undefined;
      const ev = pending ? def.events[r.pending] : null;
      const condOk = ev ? Romance.condOk(ev) : false;
      let right = btn('rDetail', '档案', def.id, undefined, 'gray') +
                  btn('rTalk', '聊', def.id) +
                  btn('rGift', '礼', def.id, undefined, 'gold');
      let d = def.role + ' · ' + Romance.status(def.id) + '  ' + hearts;
      if (pending){
        d += '　·　' + (condOk ? ('💛 ' + esc(ev.title)) : ('🔒 ' + esc(Romance.condHint(ev))));
        right = btn('rEvent', condOk ? '💛 事件' : '待条件', def.id, r.pending, condOk ? 'gold' : 'gray', !condOk) + right;
      }
      if (r.hearts >= 8 && !r.bouquet && World.inv('bouquet') > 0)
        right = btn('rBouquet', '💐', def.id, undefined, 'gold') + right;
      if (r.hearts >= 10 && r.bouquet && !w.partner && World.inv('ring') > 0)
        right = btn('rPropose', '💍', def.id, undefined, 'gold') + right;
      rows += rowHTML({ em:def.emoji, t:def.name, d:d, right:right }) +
        '<div class="r-sub">' +
          btn('rDate', '🌇 约会', def.id, undefined, 'gray') +
          '<span class="pill">' + esc(def.place) + '</span>' +
          '<span class="pill' + (r.bouquet ? '' : ' warn') + '">' +
            (r.bouquet ? '花束已送' : (r.hearts >= 8 ? '可送花束' : r.hearts + '/8♥')) + '</span>' +
        '</div>';
    });
    html += card('💛 山谷里的人 <span class="ct-x">' + Romance.totalHearts() + '♥ 合计</span>', rows);

    // 花店
    let shop = '<div class="card-d">不知道送什么的时候，先看看这里。8 心之后要用「山谷花束」才能继续。</div>';
    DATA.GIFT_SHOP.forEach(g => {
      const it = DATA.item(g.id);
      shop += rowHTML({ em:it.emoji, t:it.name, d:it.desc,
        right:'<span class="r-price">' + g.price + '🪙</span>' + btn('buyGift', '买', g.id) });
    });
    html += card('🌷 花店 · 小礼物', shop);

    html += this.questCard();

    // 成就
    const done = Achievements.count();
    let ach = '<div class="card-d">已达成 ' + done + '/' + DATA.ACHIEVEMENTS.length + '　·　完成会给金币和爪印币</div>';
    DATA.ACHIEVEMENTS.filter(a => w.achievements[a.id]).slice(0,8).forEach(a =>
      ach += '<span class="pill">' + a.emoji + esc(a.name) + '</span>');
    if (!done) ach += '<div class="card-d">还没有达成，慢慢来。</div>';
    html += card('🏅 成就 <span class="ct-x">' + done + '/' + DATA.ACHIEVEMENTS.length + '</span>', ach, 'dark');

    html += card('📖 关于感情线',
      '<div class="card-d">每位角色都有一条完整的故事：一个没说完的心结、几次并肩、一个转折，最后是 10 心时的告白。<br>' +
      '心事件有选项，回答会真实改变好感；有些事件要在特定季节、雨天或节日才能遇到。<br>' +
      '8 心后送花束解锁上限，10 心带上铁匠铺打造的星纹戒指求婚——山谷只接受一位伴侣。</div>', 'dark');
    return html;
  },

  buyGift(id){
    const g = DATA.GIFT_SHOP.find(x => x.id === id); if (!g) return;
    if (state.coins < g.price){ toast('💰 金币不够'); Sound.play('error'); return; }
    state.coins -= g.price;
    World.add(id, 1);
    Sound.play('coin');
    toast('🎁 买了 ' + DATA.item(id).name);
    World.refresh();
  },

  openRomanceDetail(id){
    const def = Romance.def(id); if (!def) return;
    const r = Romance.rec(id);
    let html = '<div class="detail-hero"><div class="dh-em">' + def.emoji + '</div>' +
      '<div class="dh-t">' + esc(def.name) + ' · ' + esc(def.role) + '</div>' +
      '<div class="dh-d">' + esc(def.bio) + '</div></div>';
    html += card('🪡 这条线的主题', '<div class="card-d">' + esc(def.arc) + '</div>', 'gold');
    html += card('🎁 喜好',
      '<div class="card-d">最喜欢：' + def.loves.map(x => DATA.item(x).emoji + DATA.item(x).name).join('、') +
      '<br>喜欢：' + def.likes.map(x => DATA.item(x).emoji + DATA.item(x).name).join('、') +
      '<br>不喜欢：' + def.dislikes.map(x => DATA.item(x).emoji + DATA.item(x).name).join('、') + '</div>');
    let ev = '<div class="card-d">心事件：' + r.events.length + '/' + def.events.length + ' 已读</div>';
    def.events.forEach((e, i) => {
      const read = r.events.indexOf(i) >= 0;
      ev += '<div class="milestone' + (read ? ' done' : '') + '"><span class="m-em">' + (read ? '📖' : '🔒') + '</span>' +
        '<div class="m-main"><div class="m-t">' + e.h + '♥ · ' + esc(e.title) + '</div>' +
        '<div class="m-d">' + esc(read ? '已经一起走过' : (Romance.condHint(e) || esc(e.place))) + '</div></div></div>';
    });
    html += card('💛 故事章节', ev);
    html += '<div style="display:flex;gap:5px;margin-top:8px">' +
      btn('rGift', '🎁 送礼', id, undefined, 'gold') + btn('rDate', '🌇 约会', id) + '</div>';
    UI.openPicker('💌 ' + def.name + ' 的档案', html);
  },

  openDatePicker(npcId){
    const def = Romance.def(npcId); if (!def) return;
    let html = '<div class="card-d" style="margin-bottom:7px">和 ' + esc(def.name) + ' 去哪儿？选对地方好感更多，每天只能约一次。</div>';
    DATE_PLACES.forEach(p => {
      html += '<div class="p-row"><span class="p-em">' + p.emoji + '</span>' +
        '<div class="p-main"><div class="p-t">' + esc(p.name) + '</div>' +
        '<div class="p-d">' + p.cost + '🪙 · ' + p.stamina + '⚡ · +' + p.bonus + '♥</div></div>' +
        btn('datePick', '去', p.id, npcId, 'gold') + '</div>';
    });
    UI.openPicker('🌇 约个地方', html);
  },

  hug(){
    const w = World.w(); if (!w.partner) return;
    const def = Romance.def(w.partner), r = Romance.rec(w.partner);
    const key = todayStr();
    if (r.lastHugDay === key){ toast('今天已经抱过啦'); return; }
    r.lastHugDay = key;
    r.bond = Math.min(100, r.bond + 4);
    Romance.checkBondScenes();
    state.stamina = Math.min(state.maxStamina, state.stamina + 10);
    Sound.play('coin');
    toast('🤗 ' + def.name + '：' + def.married[Math.floor(Math.random()*def.married.length)] + '　体力 +10');
    World.refresh();
  },

  /* ---------------- 心事件 / 告白弹层 ---------------- */
  openEvent(p){
    this.eventCtx = p;
    this.renderEvent();
    showSheet('event');
  },
  eventLines(lines, def){
    return lines.map(l => {
      const isNpc = l.who === 'npc';
      const npc = isNpc ? def : DATA.npcById(l.who);
      const em = isNpc ? def.emoji : (npc ? npc.emoji : l.who);
      const who = isNpc ? def.name : (npc ? npc.name : '旁白');
      return '<div class="story-line"><span class="sl-em">' + em + '</span>' +
        '<div><span class="sl-who">' + esc(who) + '</span>' +
        '<span class="sl-txt">' + esc(l.text) + '</span></div></div>';
    }).join('');
  },
  renderEvent(){
    const p = this.eventCtx || {};
    const box = $('eventBody');
    const def = Romance.def(p.npc);
    if (!def){ box.innerHTML = ''; return; }

    if (p.confess){
      $('eventTitle').textContent = '💍 ' + def.confess.title;
      box.innerHTML = '<div class="story-ch">' + esc(def.confess.title) + '</div>' +
        this.eventLines(def.confess.lines, def) +
        '<div class="story-goal">💗 从今天起，山谷里多了一个家。</div>' +
        '<button class="btn-m gold" data-act="eventClose">我愿意</button>';
      return;
    }
    if (p.date){
      $('eventTitle').textContent = p.date.emoji + ' 约会';
      box.innerHTML = '<div class="story-ch">' + esc(p.date.name) + '</div>' +
        '<div class="story-line"><span class="sl-em">' + def.emoji + '</span>' +
        '<div><span class="sl-who">' + esc(def.name) + '</span><span class="sl-txt">' +
        esc(p.text || '今天挺好的。') + '</span></div></div>' +
        '<div class="card-d">两个人坐了一会儿，谁都没提农场的事。</div>' +
        '<button class="btn-m" data-act="eventClose">回去干活</button>';
      return;
    }
    const r = Romance.rec(p.npc);
    const idx = (p.idx === undefined || p.idx === null) ? r.pending : p.idx;
    const e = def.events[idx];
    if (!e){ box.innerHTML = '<div class="card-d">这段故事还没到的时候。</div>'; return; }
    $('eventTitle').textContent = '💛 ' + def.name + ' · ' + e.title;
    box.innerHTML = '<div class="story-ch">' + e.h + '♥ · ' + esc(e.title) +
      ' <span class="ct-x">' + esc(e.place) + '</span></div>' +
      this.eventLines(e.lines, def) +
      '<div class="card-sep"></div>' +
      e.choices.map((c, i) =>
        '<button class="btn-m" data-act="eventChoice" data-id="' + p.npc + '" data-id2="' + idx + ':' + i + '">' +
        esc(c.t) + '</button>').join('');
  },
  chooseEvent(npcId, encoded){
    const parts = String(encoded).split(':');
    const idx = parseInt(parts[0],10), ci = parseInt(parts[1],10);
    const c = Romance.chooseEvent(npcId, idx, ci);
    const def = Romance.def(npcId);
    $('eventTitle').textContent = '💛 ' + def.name + ' 的回答';
    $('eventBody').innerHTML =
      '<div class="story-line"><span class="sl-em">' + def.emoji + '</span>' +
      '<div><span class="sl-who">' + esc(def.name) + '</span><span class="sl-txt">' +
      esc(c ? c.reply : '……') + '</span></div></div>' +
      '<div class="story-goal">好感 ' + (c && c.delta > 0 ? '+' : '') + (c ? c.delta : 0) + '♥　·　现在 ' +
      Romance.rec(npcId).hearts + '♥</div>' +
      '<button class="btn-m gold" data-act="eventClose">收好这一刻</button>';
  },

  /* =========================================================
     🎣 钓场
     ========================================================= */
  fishingHTML(){
    const w = World.w();
    const f = DATA.festival(state.day);
    let html = card('🎣 下竿 <span class="ct-x">⚡ ' + Math.round(state.stamina) + '</span>',
      '<div class="card-d">咬钩后游标会来回跑，落进金色区域时收竿；越靠中心品质越高。空格也能收竿。' +
      (f && f.effect === 'fish' ? ' <b style="color:#3f7024">今天垂钓大赛：命中区更宽！</b>' : '') + '</div>');
    DATA.FISHING_SPOTS.forEach(sp => {
      const ok = World.reqMet(sp.unlock);
      const n = Fishing.pool(sp.id).length;
      html += '<div class="layer' + (ok ? '' : ' locked') + '"><span class="l-em">' + sp.emoji + '</span>' +
        '<div class="l-main"><div class="l-t">' + esc(sp.name) + ' · ' + sp.cost + '⚡</div>' +
        '<div class="l-d">' + esc(ok ? (sp.desc + ' · 当前可钓 ' + n + ' 种') : World.reqText(sp.unlock)) + '</div></div>' +
        (ok ? btn('fishStart', '抛竿', sp.id, undefined, 'gold') : '<span class="pill warn">未开放</span>') + '</div>';
    });
    html += '</div>';

    let gear = '<div class="card-d">当前：' + esc(Fishing.rod().name) + ' · 鱼饵 ' +
      esc(Fishing.bait() ? Fishing.bait().name : '无') + ' · 垂钓 Lv.' + World.skillLv('fishing') + '</div>';
    DATA.TACKLE.rods.forEach(r => {
      const owned = w.rod === r.id || (w.tools && w.tools[r.id]);
      gear += rowHTML({ em:r.emoji, t:r.name + (owned ? ' · 已装备' : ''), d:r.desc,
        right:(r.cost ? btn('fishRod', owned ? '装备' : '打造', r.id, undefined, owned ? 'gray' : 'gold') : '<span class="pill">初始</span>') });
    });
    DATA.TACKLE.baits.forEach(b => {
      const n = World.inv(b.id);
      gear += rowHTML({ em:b.emoji, t:b.name + ' ×' + n, d:b.desc,
        right:btn('fishBaitBuy', '买2', b.id, undefined, 'gray') +
              btn('fishBaitSet', w.bait === b.id ? '取下' : '装上', b.id, undefined, w.bait === b.id ? 'gold' : '') });
    });
    html += card('🪝 渔具与鱼饵', gear);

    const got = Object.keys(w.fish || {}).length;
    let codex = progHTML(got, DATA.FISH.length, 'blue') +
      '<div class="card-d">已记录 ' + got + '/' + DATA.FISH.length + ' 种　·　' +
      Object.keys(w.fish || {}).length + ' 种有尺寸记录</div>' +
      DATA.FISH.filter(x => w.fish[x.id]).slice(0,20).map(x =>
        '<span class="pill' + (x.legend ? ' rare' : '') + '">' + x.emoji + esc(x.name) + ' ' + w.fish[x.id].maxSize + 'cm</span>').join('');
    html += card('🐟 鱼类图鉴 <span class="ct-x">' + got + '/' + DATA.FISH.length + '</span>', codex, 'dark');
    html += card('👑 关于鱼王',
      '<div class="card-d">每个水域都藏着一条传说之鱼，只在特定季节、天气与时段咬钩。带上星屑饵、把钓竿升到最好，再去碰运气。<br>钓到会写进山谷手记。</div>', 'gold');
    return html;
  },

  /* ---------------- 钓鱼小游戏 ---------------- */
  startFishGame(cfg){
    this.closeFishGame(false);
    this.fishCfg = cfg;
    this.fishPhase = 'waiting';
    this.fishPos = 50;
    $('fishgame').classList.remove('hidden');
    $('scrim').classList.remove('hidden');
    $('fgTitle').textContent = '🎣 ' + cfg.spot.name + ' · ' + cfg.rod;
    $('fgBody').innerHTML =
      '<div class="fg-spot">' + cfg.spot.emoji + ' ' + esc(cfg.spot.name) + '　·　鱼饵 ' + esc(cfg.bait) +
      '　·　命中区 ' + Math.round(cfg.width) + '%</div>' +
      '<div class="fg-fish" id="fgFish">🎣 抛出去了……水面上很安静</div>' +
      '<div class="fg-track" id="fgTrack">' +
        '<div class="fg-zone hidden" id="fgZone"></div>' +
        '<div class="fg-cursor hidden" id="fgCursor"></div>' +
      '</div>' +
      '<div class="fg-tip" id="fgTip">等浮标动一下</div>' +
      '<button class="btn-m gold" id="fgBtn" data-act="fishStrike" data-quiet="1" disabled>等待咬钩…</button>';
    const wait = 1100 + Math.random() * 1200;
    setTimeout(() => { if (this.fishPhase === 'waiting') this.toStrike(); }, wait);
  },
  toStrike(){
    this.fishPhase = 'strike';
    const cfg = this.fishCfg;
    const zone = $('fgZone'), cur = $('fgCursor'), btnEl = $('fgBtn');
    if (!zone || !cur || !btnEl) return;
    zone.classList.remove('hidden');
    cur.classList.remove('hidden');
    zone.style.left = Math.max(0, cfg.center - cfg.width/2) + '%';
    zone.style.width = cfg.width + '%';
    $('fgFish').textContent = '❔ 有东西咬钩了！';
    $('fgTip').textContent = '游标进金色区域时点「收竿」或按空格，越靠中心品质越高';
    btnEl.disabled = false;
    btnEl.textContent = '收竿！';
    this.fishT0 = performance.now();
    const loop = (t) => {
      if (this.fishPhase !== 'strike') return;
      const v = 50 + 50 * Math.sin((t - this.fishT0) / 1000 * Math.PI * cfg.speed);
      this.fishPos = v;
      const c = $('fgCursor');
      if (c) c.style.left = v + '%';
      this.raf = requestAnimationFrame(loop);
    };
    this.raf = requestAnimationFrame(loop);
  },
  fishStrike(){
    if (this.fishPhase !== 'strike') return;
    cancelAnimationFrame(this.raf);
    const cfg = this.fishCfg;
    const res = Fishing.strike(cfg, this.fishPos);
    this.fishPhase = 'result';
    const f = cfg.fish;
    let html = '<div class="fg-spot">' + cfg.spot.emoji + ' ' + esc(cfg.spot.name) + '</div>';
    if (res.ok){
      const q = res.quality === 'gold' ? '金质' : res.quality === 'silver' ? '银质' : '普通';
      html += '<div class="fg-fish big">' + f.emoji + '</div>' +
        '<div class="fg-catch">' + esc(f.name) + ' · ' + res.size + 'cm · ' + q + '</div>' +
        '<div class="fg-tip">' + esc(f.desc) + '</div>' +
        (res.bonus ? '<div class="pill hot">品质溢价 +' + res.bonus + '🪙</div>' : '') +
        (res.streakBonus ? '<div class="pill">连击 ' + res.streak + ' 次 · +' + res.streakBonus + '🐾</div>' : '') +
        '<div class="card-d">鱼已放进背包，去小镇卖或送给喜欢它的人。</div>';
    } else {
      html += '<div class="fg-fish big">🫧</div>' +
        '<div class="fg-catch">跑了……</div>' +
        '<div class="fg-tip">只捞上来 ' + esc(res.junkName) + '，也能换两个爪印币。</div>' +
        '<div class="card-d">收竿早了一点。稀有鱼游得快，把钓竿升一档会轻松些。</div>';
    }
    html += '<div class="fg-actions">' +
      '<button class="btn-m gold" data-act="fishAgain" data-quiet="1">再抛一竿</button>' +
      '<button class="btn-m" data-act="fishClose" data-quiet="1">收工</button></div>';
    $('fgBody').innerHTML = html;
  },
  closeFishGame(hideScrim){
    if ($('fishgame').classList.contains('hidden')) return;
    cancelAnimationFrame(this.raf);
    this.fishPhase = '';
    this.fishCfg = null;
    $('fishgame').classList.add('hidden');
    if (hideScrim !== false) hideSheets();
  },

  /* =========================================================
     🐾 宠物小屋
     ========================================================= */
  petHTML(){
    const w = World.w();
    const f = DATA.festival(state.day);
    let html = card('🐾 爪印币 <span class="ct-x">' + Pets.petCoins() + ' 🐾</span>',
      '<div class="card-d">领养、喂食、训练、孵蛋、扩建都花它；宠物产出、委托、宠物秀和成就再把它赚回来。' +
      (f && f.effect === 'pet' ? ' <b style="color:#3f7024">今天爪印日：产出翻倍！</b>' : '') +
      '<br>小屋容量 ' + Pets.owned().length + '/' + w.petHouse + '　·　跟随：' +
      (w.follower ? esc(Pets.rec(w.follower).name) : '无') + '</div>' +
      '<div style="display:flex;gap:4px;margin-top:5px">' +
        btn('petCollectAll', '🧺 一键收产出', undefined, undefined, 'gold') +
        btn('petHouse', '🏠 扩建', undefined, undefined, 'gray') +
        btn('petExchange', '💱 换币', undefined, undefined, 'gray') +
      '</div>');

    // 领养
    let adopt = '<div class="card-d">用爪印币领养，稀有的要靠蛋、剧情、钓场或矿洞偶遇。</div>';
    DATA.PETS.filter(p => p.source === 'adopt').forEach(p => {
      const owned = !!w.pets[p.id];
      adopt += rowHTML({ em:p.emoji, t:p.name + (owned ? ' · 已养' : ''),
        d:'★'.repeat(p.rarity) + ' · ' + p.desc,
        right:owned ? '<span class="pill">✓</span>' : btn('petAdopt', p.cost + '🐾', p.id, undefined, 'gold') });
    });
    html += card('🛒 领养', adopt);

    // 我的宠物
    let mine = '';
    const ids = Pets.owned();
    if (!ids.length) mine = '<div class="inv-empty">小屋还空着<br>先去下面领养一只吧</div>';
    ids.forEach(id => {
      const p = DATA.petById(id), r = Pets.rec(id);
      if (!p) return;
      const ready = Pets.ready(id);
      const prog = ready ? 100 : Pets.progress(id) * 100;
      mine += '<div class="pet-card' + (w.follower === id ? ' following' : '') + '">' +
        '<div class="pc-head"><span class="pc-em">' + p.emoji + '</span>' +
        '<div class="pc-main"><div class="pc-t">' + esc(r.name) + ' <span class="pill">Lv.' + r.lv + '</span></div>' +
        '<div class="pc-d">亲密 ' + r.bond + ' · 心情 ' + Math.round(r.mood) + ' · 饱食 ' + Math.round(r.hungry) + '</div></div>' +
        (ready ? '<span class="pill hot">可收</span>' : '<span class="pill">' + Math.ceil(Pets.leftMin(id)) + '分</span>') + '</div>' +
        progHTML(prog, 100, ready ? 'gold' : 'blue') +
        (r.job ? '<div class="card-d">🎒 ' + (r.job.ready ? '回来了，等你去接' : '出门打工中') + '</div>' : '') +
        '<div class="pc-btns">' +
          (r.job && r.job.ready ? btn('petJob', '接回来', id, undefined, 'gold') : '') +
          (ready ? btn('petCollect', '收产出', id, undefined, 'gold') : '') +
          btn('petFeed', '喂', id) + btn('petPlay', '玩', id) + btn('petTrain', '练', id) +
          btn('petFollow', w.follower === id ? '不跟' : '跟随', id, undefined, 'gray') +
          btn('petDetail', '详情', id, undefined, 'gray') +
        '</div></div>';
    });
    html += card('🏠 我的伙伴 <span class="ct-x">' + ids.length + '/' + w.petHouse + '</span>', mine);

    // 孵箱
    let eggs = '<div class="card-d">蛋按真实时间孵化，破壳时随机给一只还没养过的伙伴。</div>';
    (w.eggs || []).forEach((e, i) => {
      const left = Math.max(0, (e.start + e.minutes*60000 - Date.now())/60000);
      eggs += '<div class="row"><span class="r-em">' + (['🥚','🪺','🌟'][e.tier-1] || '🥚') + '</span>' +
        '<div class="r-main"><div class="r-t">' + ['普通蛋','花纹蛋','星纹蛋'][e.tier-1] + '</div>' +
        '<div class="r-d">' + (left <= 0 ? '可以破壳了！' : '还需 ' + left.toFixed(1) + ' 分钟') + '</div></div>' +
        btn('petHatch', '破壳', i, undefined, left <= 0 ? 'gold' : 'gray', left > 0) + '</div>';
    });
    html += card('🥚 孵箱', eggs);

    // 小屋商店
    let shop = '';
    DATA.PET_SHOP.filter(x => x.kind === 'egg').forEach(x => {
      shop += rowHTML({ em:x.emoji, t:x.name, d:x.desc,
        right:'<span class="r-price">' + x.cost + '🐾</span>' + btn('petEgg', '买', x.tier, undefined, 'gold') });
    });
    html += card('🪺 蛋与用品', shop +
      '<div class="card-d" style="margin-top:4px">喂食 / 玩耍 / 训练 / 扩建 / 兑换都在具体宠物或上面的按钮里，直接扣爪印币。</div>');

    // 宠物秀
    const info = Pets.showInfo();
    html += card('🏆 宠物秀 <span class="ct-x">每 10 天一次</span>',
      '<div class="card-d">按等级、亲密度与心情评分。最好名次：' +
      (w.petShow.best ? '第 ' + w.petShow.best + ' 名' : '还没参加过') + '<br>' +
      (info.can ? '今天可以参赛！' : '下一次在第 ' + info.nextDay + ' 天') + '</div>' +
      '<button class="btn-m gold" data-act="petShow">🏆 ' + (info.can ? '现在参赛' : '看看日程') + '</button>', 'dark');

    const got = DATA.PETS.filter(p => !!w.pets[p.id]).length;
    html += card('🐾 伙伴图鉴 <span class="ct-x">' + got + '/' + DATA.PETS.length + '</span>',
      progHTML(got, DATA.PETS.length, 'gold') +
      DATA.PETS.map(p => '<span class="pill' + (w.pets[p.id] ? '' : ' warn') + '">' +
        (w.pets[p.id] ? p.emoji : '❔') + esc(p.name) + '</span>').join(''), 'dark');
    return html;
  },

  openPetDetail(id){
    const p = DATA.petById(id); if (!p) return;
    const r = Pets.rec(id), w = World.w();
    let html = '<div class="detail-hero"><div class="dh-em">' + p.emoji + '</div>' +
      '<div class="dh-t">' + esc(r.name) + ' · Lv.' + r.lv + '</div>' +
      '<div class="dh-d">' + esc(p.desc) + '<br>' + '★'.repeat(p.rarity) +
      ' · 产出 ' + DATA.item(p.prod).emoji + DATA.item(p.prod).name + ' / ' + p.minutes + ' 分钟</div></div>';
    let sk = '';
    DATA.PET_SKILLS.forEach(s => {
      sk += '<div class="milestone"><span class="m-em">' + s.emoji + '</span>' +
        '<div class="m-main"><div class="m-t">' + s.name + ' Lv.' + r.skills[s.id] + '/5</div>' +
        '<div class="m-d">' + s.desc + '</div></div></div>';
    });
    html += card('🎓 技能', sk);
    html += card('🎒 派遣打工 <span class="ct-x">4 分钟</span>',
      '<div class="card-d">消耗 20 点饱食，回来时带材料和爪印币。</div>' +
      '<div style="display:flex;gap:4px;margin-top:5px">' +
      [['mine','⛏️ 矿洞'],['forest','🌲 后山'],['river','🌊 河湾']].map(x =>
        btn('petDispatch', x[1], id, x[0], 'gold')).join('') + '</div>');
    html += '<div style="margin-top:8px">' +
      '<input id="petNameInput" class="rename-input" maxlength="8" value="' + esc(r.name) + '" placeholder="给它改个名字">' +
      '<div style="display:flex;gap:5px;margin-top:5px">' +
      btn('petRenameSave', '改名', id, undefined, 'gold') +
      btn('petFollow', w.follower === id ? '取消跟随' : '设为跟随', id) +
      btn('petRelease', '放归山谷', id, undefined, 'red') + '</div></div>';
    UI.openPicker('🐾 ' + r.name, html);
  },
  openRename(id){ this.openPetDetail(id); const i = $('petNameInput'); if (i){ i.focus(); i.select(); } }
};

/* 弹层上的关闭/收竿按钮也走统一委托 */
UI.actions.eventClose = () => hideSheets();
UI.actions.fishClose  = () => UI2.closeFishGame();

UI2.init();
