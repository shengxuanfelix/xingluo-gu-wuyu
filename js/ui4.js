/* =========================================================
   ui4.js —— 第六轮界面
   家园 / 矿石收购 / 宠物陪伴 / 村民日常 / 暂停 / 全屏
   通过 UI.sceneRenderers / UI.actions / UI.headRenderers 注册
   ========================================================= */
'use strict';

const UI4 = {
  full: false,
  paused: false,
  _bubbleTimer: null,
  _wanderTimer: null,
  _lastCompanion: '',

  /* ---------------- 初始化 ---------------- */
  init(){
    this.bindTitle();
    this.bindPause();
    this.bindSettings();
    this.buildCompanion();
    this.registerScenes();
    this.registerActions();
    this.registerHooks();
    this.registerKeys();
  },

  bindTitle(){
    const pauseBtn = $('pauseBtn'), fullBtn = $('fullBtn');
    if (pauseBtn) pauseBtn.addEventListener('click', () => { Sound.play('click'); this.togglePause(); });
    if (fullBtn) fullBtn.addEventListener('click', () => { Sound.play('click'); this.toggleFull(); });
  },

  /* ---------------- 暂停 ---------------- */
  setPaused(v, silent){
    if (typeof state === 'undefined' || !state) return;
    v = !!v;
    if (v === this.paused && Game.paused === v) return;
    this.paused = v;
    if (v) Game.pause(); else Game.resume();
    document.body.classList.toggle('game-paused', v);
    const veil = $('pauseVeil');
    if (veil) veil.classList.toggle('hidden', !v);
    const btn = $('pauseBtn');
    if (btn){ btn.textContent = v ? '▶' : '⏸'; btn.classList.toggle('on', v); }
    const sub = $('pauseSub');
    if (sub) sub.textContent = '游戏时间停在 ' + (typeof fmtClock === 'function' ? fmtClock(state.clockMin) : '') +
      ' · 第 ' + state.day + ' 天';
    if (window.petAPI){
      if (petAPI.setPaused) petAPI.setPaused(v);
      if (petAPI.setStatus) petAPI.setStatus({ day:state.day, coins:state.coins, paused:v });
    }
    if (!silent){
      toast(v ? '⏸ 已暂停 · 时间停住了' : '▶ 继续 · 第 ' + state.day + ' 天');
      Sound.play(v ? 'click' : 'coin');
    }
    if (typeof save === 'function') save();
  },
  togglePause(){ this.setPaused(!this.paused); },
  bindPause(){
    const resume = $('pauseResume');
    if (resume) resume.addEventListener('click', () => { Sound.play('click'); this.setPaused(false); });
    const veil = $('pauseVeil');
    if (veil) veil.addEventListener('click', (e) => { if (e.target === veil) this.setPaused(false); });
    if (window.petAPI && petAPI.onPause) petAPI.onPause(() => this.togglePause());
    if (window.petAPI && petAPI.onFull) petAPI.onFull(() => this.toggleFull());
    if (window.petAPI && petAPI.onFullscreen){
      petAPI.onFullscreen((v) => { this.applyFullUI(v); });
    }
    if (window.petAPI && petAPI.onAutoLaunch){
      petAPI.onAutoLaunch((v) => {
        if (typeof state === 'undefined' || !state) return;
        state.settings.autoLaunch = !!v;
        if (typeof renderSettings === 'function') renderSettings();
      });
    }
  },

  /* ---------------- 全屏 ---------------- */
  // 全屏类名是布局的唯一开关。任何重绘都可能重建 #app 的 class，
  // 所以这里单独抽出来，applyFullUI 与每次 render 都重新对齐一次。
  syncFullClass(){
    const on = !!this.full;
    document.body.classList.toggle('is-full', on);
    const appEl = $('app');
    if (appEl) appEl.classList.toggle('is-full', on);
    return on;
  },
  applyFullUI(v){
    this.full = !!v;
    this.syncFullClass();
    const btn = $('fullBtn');
    if (btn){ btn.textContent = this.full ? '⛶' : '⤢'; btn.classList.toggle('on', this.full); }
    const sw = $('swFull');
    if (sw) sw.dataset.on = this.full ? '1' : '0';
    if (typeof state !== 'undefined' && state){
      state.settings = state.settings || {};
      state.settings.full = this.full;
    }
    Game.setFull(this.full);
  },
  setFull(v, silent){
    v = !!v;
    this.applyFullUI(v);
    if (window.petAPI && petAPI.setFullscreen){
      petAPI.setFullscreen(v).then((ok) => {
        if (!ok && v && !silent){
          // 主进程拒绝时退回浏览器全屏，保证按钮不会没反应
          this.browserFull(true);
        }
      }).catch(() => {});
    } else if (!silent){
      this.browserFull(v);
    }
    if (!silent) toast(v ? '⛶ 全屏模式 · Esc 退出' : '▣ 回到小窗');
    if (typeof saveSoon === 'function') saveSoon();
  },
  toggleFull(){ this.setFull(!this.full); },
  browserFull(v){
    try {
      if (v && document.documentElement.requestFullscreen) document.documentElement.requestFullscreen();
      else if (!v && document.exitFullscreen) document.exitFullscreen();
    } catch (e) { /* 浏览器不允许时忽略 */ }
  },

  /* ---------------- 设置项 ---------------- */
  bindSettings(){
    const tray = $('swTray');
    if (tray) tray.addEventListener('click', () => {
      const on = tray.dataset.on !== '1';
      tray.dataset.on = on ? '1' : '0';
      state.settings = state.settings || {};
      state.settings.trayMode = on;
      if (window.petAPI && petAPI.setTrayMode) petAPI.setTrayMode(on);
      toast(on ? '🖥 关闭窗口后会留在托盘继续运行' : '🖥 关闭窗口将直接退出');
      Sound.play('click');
      if (typeof saveSoon === 'function') saveSoon();
    });
    const full = $('swFull');
    if (full) full.addEventListener('click', () => { this.setFull(!this.full); });
  },
  syncSettings(){
    if (typeof state === 'undefined' || !state) return;
    const s = state.settings = state.settings || {};
    if (s.trayMode === undefined) s.trayMode = true;
    if (window.petAPI && petAPI.setTrayMode) petAPI.setTrayMode(!!s.trayMode);
    const tray = $('swTray');
    if (tray) tray.dataset.on = s.trayMode ? '1' : '0';
    const full = $('swFull');
    if (full) full.dataset.on = this.full ? '1' : '0';
  },

  /* ---------------- 农场上的伙伴 ---------------- */
  buildCompanion(){
    const farm = $('farm');
    if (!farm || $('petCompanion')) return;
    const el = document.createElement('div');
    el.id = 'petCompanion';
    el.className = 'hidden';
    el.innerHTML = '<div class="pco-bubble hidden" id="pcoBubble"></div>' +
      '<div class="pco-body" id="pcoBody">🐾</div>';
    farm.appendChild(el);
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      Sound.play('click');
      this.openCompanion();
    });
    this._wanderTimer = setInterval(() => this.wanderCompanion(), 4600);
    setInterval(() => this.maybeBubble(), 17000);
  },
  updateCompanion(){
    const el = $('petCompanion');
    if (!el || typeof state === 'undefined' || !state || !state.world) return;
    const w = World.w();
    const id = w.follower;
    if (!id || !w.pets[id]){ el.classList.add('hidden'); this._lastCompanion = ''; return; }
    const p = DATA.petById(id), r = Companion.rec(id);
    if (!p){ el.classList.add('hidden'); return; }
    el.classList.remove('hidden');
    el.classList.toggle('sad', r.mood < 30 || r.hungry < 25);
    el.classList.toggle('close', r.bond >= 60);
    const body = $('pcoBody');
    if (body && this._lastCompanion !== p.emoji){ body.textContent = p.emoji; this._lastCompanion = p.emoji; }
    el.title = r.name + ' · 亲密 ' + r.bond + ' · 心情 ' + Math.round(r.mood);
    if (!el.dataset.pos){ this.wanderCompanion(); }
  },
  wanderCompanion(){
    const el = $('petCompanion');
    if (!el || el.classList.contains('hidden')) return;
    const left = 8 + Math.random() * 72;
    const top = 10 + Math.random() * 68;
    el.dataset.pos = '1';
    el.style.left = left + '%';
    el.style.top = top + '%';
  },
  showBubble(text, ms){
    if (!text) return;
    const b = $('pcoBubble');
    if (!b) return;
    b.textContent = text;
    b.classList.remove('hidden');
    clearTimeout(this._bubbleTimer);
    this._bubbleTimer = setTimeout(() => b.classList.add('hidden'), ms || 4200);
  },
  maybeBubble(){
    const el = $('petCompanion');
    if (!el || el.classList.contains('hidden')) return;
    if (typeof document !== 'undefined' && document.hidden) return;
    if (this.paused) return;
    if (Math.random() > 0.55) return;
    const id = World.w().follower;
    if (!id) return;
    this.showBubble(Companion.line(id, 'talk'));
  },
  companionHeroHTML(id, compact){
    const p = DATA.petById(id), r = Companion.rec(id);
    if (!p) return '';
    const gear = Companion.gear(id);
    const traits = Companion.traits(id).map(t => t.emoji + t.name).join(' · ');
    return '<div class="detail-hero pco-hero">' +
      '<div class="dh-em">' + p.emoji + '</div>' +
      '<div class="dh-t">' + esc(r.name) + ' · Lv.' + r.lv +
        ' <span class="pill">' + Companion.bondName(r.bond) + '</span></div>' +
      '<div class="dh-d">' + esc(p.desc) + '<br>' +
        (traits ? '性子：' + esc(traits) : '') +
        (gear ? '　·　戴着 ' + gear.emoji + esc(gear.name) : '') + '</div></div>' +
      (compact ? '' :
        '<div class="pco-bars">' +
          this.barHTML('亲密', r.bond, 'heart') +
          this.barHTML('心情', r.mood, 'mood') +
          this.barHTML('饱食', r.hungry, 'food') +
        '</div>');
  },
  costHTML(c){
    return '<div class="home-cost"><b>' + c.coins + '🪙</b>' +
      Object.keys(c.items || {}).map(id =>
        '<span>' + DATA.item(id).emoji + '×' + c.items[id] + '</span>').join('') + '</div>';
  },
  barHTML(label, v, cls){
    return '<div class="pco-bar"><span>' + label + '</span>' +
      '<div class="prog ' + (cls || '') + '"><i style="width:' + Math.max(0, Math.min(100, v)) + '%"></i></div>' +
      '<b>' + Math.round(v) + '</b></div>';
  },
  openCompanion(){
    const w = World.w();
    const id = w.follower || Pets.owned()[0];
    if (!id){ toast('还没有伙伴，去宠物小屋领养一只'); return; }
    const r = Companion.rec(id);
    let html = this.companionHeroHTML(id);
    html += '<div class="pco-actions">' +
      btn('compPet', '🤚 摸摸', id, undefined, 'gold') +
      btn('compTalk', '💬 聊天', id) +
      btn('compFeedOpen', '🍖 投喂', id, undefined, 'gray') +
      btn('compGearOpen', '🎀 装备', id, undefined, 'gray') +
      btn('compFollow', w.follower === id ? '🐾 让它自己玩' : '🐾 跟着我', id, undefined, 'gray') +
      '</div>';
    const perks = Companion.perks().map(p => {
      const on = r.bond >= p.at;
      return '<div class="pco-perk' + (on ? ' on' : '') + '">' + (on ? '✓' : '○') + ' ' + p.at + '♥ · ' + esc(p.text) + '</div>';
    }).join('');
    html += card('💛 亲密度', progHTML(r.bond, 100, 'gold') + '<div style="margin-top:5px">' + perks + '</div>');
    if (r.memories.length){
      html += card('📖 它记得的事', r.memories.slice(0, 6).map(m =>
        '<div class="card-d">· 第 ' + m.day + ' 天：' + esc(m.text) + '</div>').join(''));
    }
    UI.openPicker('🐾 ' + r.name, html);
  },
  openFeedPicker(id){
    const list = Companion.foodPool();
    let html = '<div class="card-d">它喜欢 ' + (DATA.petById(id) ? DATA.item(DATA.petById(id).like).name : '好吃的') +
      '。喂作物、鱼或菜都行，越合口味越亲近。</div>';
    if (!list.length) html += '<div class="p-empty">背包里没有能吃的东西</div>';
    list.forEach(x => {
      html += '<div class="p-row"><span class="p-em">' + x.item.emoji + '</span>' +
        '<div class="p-main"><div class="p-t">' + esc(x.item.name) + ' ×' + x.n + '</div>' +
        '<div class="p-d">' + esc(x.item.kind === 'dish' ? '料理' : '食材') + '</div></div>' +
        btn('compFeedPick', '喂', x.id, id, 'gold') + '</div>';
    });
    UI.openPicker('🍖 喂 ' + Companion.rec(id).name, html);
  },
  openGearPicker(id){
    const r = Companion.rec(id);
    let html = '<div class="card-d">装备用爪印币买，换上后一直有效。换下的会退回四成。现在戴着：' +
      (r.accessory ? esc(DATA.item(r.accessory).name) : '什么都没戴') + '</div>';
    DATA.PET_GEAR.forEach(g => {
      const on = r.accessory === g.id;
      html += '<div class="p-row"><span class="p-em">' + g.emoji + '</span>' +
        '<div class="p-main"><div class="p-t">' + esc(g.name) + (on ? ' <span class="pill hot">已戴</span>' : '') + '</div>' +
        '<div class="p-d">' + esc(g.desc) + ' · ' + g.cost + '🐾</div></div>' +
        (on ? btn('compGearOff', '取下', id, undefined, 'gray')
            : btn('compGearBuy', '换上', g.id, id, 'gold')) + '</div>';
    });
    UI.openPicker('🎀 伙伴装备', html);
  },

  /* ---------------- 家园 ---------------- */
  homeHTML(){
    const h = Home.init();
    const title = Home.title();
    const total = Home.totalLevels();
    const comfort = Home.comfort();
    const mats = DATA.HOME_MATS.map(m => {
      const it = DATA.item(m.id);
      return '<div class="mat-row"><span>' + it.emoji + ' ' + esc(it.name) + '</span>' +
        '<b>' + m.price + '🪙</b>' +
        btn('homeMat', '买 5', m.id, undefined, 'gray') + '</div>';
    }).join('');
    let html = card('🏡 ' + title.name + ' <span class="ct-x">Lv.' + total + '</span>',
      '<div class="home-stats">' +
        '<div class="hs"><b>' + total + '</b><span>总等级</span></div>' +
        '<div class="hs"><b>' + comfort + '</b><span>舒适度</span></div>' +
        '<div class="hs"><b>' + (12 * total) + '</b><span>每日金币</span></div>' +
        '<div class="hs"><b>' + (h.daily && h.daily.day === state.day ? (40 - h.daily.matCount) : 40) + '</b><span>今日建材</span></div>' +
      '</div>' +
      '<div class="card-d">舒适度到 45 之后，每隔几天会有客人来串门，留下礼物和爪印币。' +
      ' 家园等级还会算进生涯与成就。</div>', 'gold home-overview');

    // 建筑
    let buildRows = '';
    DATA.HOME_BUILDINGS.forEach(b => {
      const lv = Home.lv(b.id);
      const maxed = lv >= b.max;
      const c = Home.cost(b);
      const can = Home.canBuild(b);
      let pips = '';
      for (let i = 0; i < b.max; i++) pips += '<i class="' + (i < lv ? 'on' : '') + '"></i>';
      buildRows += '<div class="home-row' + (maxed ? ' maxed' : '') + '">' +
        '<span class="home-em">' + b.emoji + '</span>' +
        '<div class="home-main">' +
          '<div class="home-t">' + esc(b.name) + ' <span class="home-pips">' + pips + '</span></div>' +
          '<div class="home-d">' + esc(b.desc) + '</div>' +
          '<div class="home-eff">' + esc(b.effect) + '</div>' +
        '</div>' +
        '<div class="home-act">' +
          (maxed ? '<span class="pill">已满级</span>' :
            this.costHTML(c) +
            btn('homeBuild', lv ? '升级' : '建造', b.id, undefined, can ? 'gold' : 'gray', !can)) +
        '</div></div>';
    });
    html += card('🔨 建筑', buildRows, 'home-buildings');

    // 装饰
    let deco = '<div class="card-d">装饰不加属性，只加舒适度。舒适度够高，家里才像个家。</div>';
    DATA.HOME_DECOR.forEach(d => {
      const has = Home.hasDecor(d.id);
      const c = Home.decorCost(d);
      deco += '<div class="home-row' + (has ? ' maxed' : '') + '">' +
        '<span class="home-em">' + d.emoji + '</span>' +
        '<div class="home-main"><div class="home-t">' + esc(d.name) +
          ' <span class="pill">+' + d.comfort + ' 舒适</span></div>' +
        '<div class="home-d">' + esc(d.desc) + '</div></div>' +
        '<div class="home-act">' + (has ? '<span class="pill">已摆上</span>' :
          this.costHTML(c) +
          btn('homeDecor', '买', d.id, undefined, 'gray')) + '</div></div>';
    });
    html += card('🌷 装饰', deco, 'home-decor');

    html += card('🧱 建材铺 <span class="ct-x">每日 40 份</span>',
      '<div class="card-d">木料和石料自己攒得慢，可以直接跟木匠买。价格固定，每天限量。</div>' +
      '<div class="mat-grid">' + mats + '</div>', 'home-mats');

    return html;
  },

  /* ---------------- 宠物的陪伴加成卡 ---------------- */
  companionHomeHTML(){
    const w = World.w();
    const ids = Pets.owned();
    if (!ids.length) return '';
    const id = w.follower || ids[0];
    const r = Companion.rec(id);
    let html = '<div class="card"><div class="card-t">🐾 身边的伙伴 <span class="ct-x">' +
      Companion.bondName(r.bond) + ' · ' + r.bond + '/100</span></div>' +
      '<div class="pco-home">' + this.companionHeroHTML(id) +
      '<div class="pco-actions">' +
        btn('compPet', '🤚 摸摸', id, undefined, 'gold') +
        btn('compTalk', '💬 聊天', id) +
        btn('compFeedOpen', '🍖 投喂', id, undefined, 'gray') +
        btn('compGearOpen', '🎀 装备', id, undefined, 'gray') +
        btn('compFollow', w.follower === id ? '让它自己玩' : '跟着我', id, undefined, 'gray') +
      '</div></div>' +
      '<div class="card-d" style="margin-top:5px">' +
        Companion.perks().filter(p => r.bond >= p.at).map(p => '✓ ' + p.text).join('　') +
      '</div></div>';
    // 每只伙伴的性子一览
    let list = '';
    ids.forEach(pid => {
      const p = DATA.petById(pid), rr = Companion.rec(pid);
      if (!p) return;
      list += '<div class="row"><span class="r-em">' + p.emoji + '</span>' +
        '<div class="r-main"><div class="r-t">' + esc(rr.name) + ' · ' + Companion.bondName(rr.bond) +
        ' <span class="pill">Lv.' + rr.lv + '</span></div>' +
        '<div class="r-d">' + Companion.traits(pid).map(t => t.emoji + t.name).join(' · ') +
        (rr.accessory ? ' · ' + DATA.item(rr.accessory).emoji + DATA.item(rr.accessory).name : '') + '</div></div>' +
        btn('compDetail', '看看', pid, undefined, 'gray') + '</div>';
    });
    html += '<div class="card"><div class="card-t">🎀 伙伴们的性子</div>' + list + '</div>';

    // 还没到家的伙伴，写清楚来路，避免图鉴永远差几只
    const srcName = { egg:'孵化蛋', mine:'深层矿脉偶遇', fish:'钓场偶遇', story:'剧情推进',
      festival:'节日限定', legend:'终章传说', quest:'委托奖励', adopt:'爪印小屋领养' };
    const missing = DATA.PETS.filter(p => !w.pets[p.id]);
    if (missing.length){
      html += '<div class="card"><div class="card-t">🔎 还没到家的伙伴 <span class="ct-x">' +
        missing.length + ' 只</span></div>' +
        missing.map(p => '<div class="row"><span class="r-em">❔</span>' +
          '<div class="r-main"><div class="r-t">未遇见</div>' +
          '<div class="r-d">' + esc(srcName[p.source] || '山谷里偶遇') + '</div></div>' +
          '<span class="pill">' + '★'.repeat(p.rarity) + '</span></div>').join('') +
        '</div>';
    }
    return html;
  },

  /* ---------------- 注册场景 / 动作 ---------------- */
  registerScenes(){
    UI.headRenderers.homestead = () =>
      '<span class="sh-em">🏡</span>' +
      '<div style="min-width:0;flex:1"><div class="sh-t">家园</div>' +
      '<div class="sh-d">盖房子、修码头、把日子过起来</div></div>' +
      '<span class="sh-v">' + Home.title().name + ' · 舒适 ' + Home.comfort() + '</span>';
    UI.sceneRenderers.homestead = () => this.homeHTML();

    // 在既有场景末尾追加新内容，不改旧文件
    const petScene = UI.sceneRenderers.pethome;
    UI.sceneRenderers.pethome = () => this.companionHomeHTML() + petScene();

    const socialScene = UI.sceneRenderers.social;
    UI.sceneRenderers.social = () => socialScene() + Romance2.html();

    const forge = UI.forgeHTML.bind(UI);
    UI.forgeHTML = () => OreMarket.html() + forge();

    const mine = UI.mineHTML.bind(UI);
    UI.mineHTML = () => mine() + card('🪨 挖到的矿怎么处理',
      '<div class="card-d">矿石可以直接卖给铁匠铺的收购商，也可以熔成锭再卖，通常更划算。' +
      ' 新矿层需要完成对应献祭包或推进剧情才会开。</div>', 'dark');
  },

  registerActions(){
    const A = UI.actions;

    // 家园
    A.homeBuild = (id) => Home.build(id);
    A.homeDecor = (id) => Home.buyDecor(id);
    A.homeMat   = (id) => Home.buyMat(id, 5);

    // 矿市
    A.oreSell    = (id) => OreMarket.sell(id, 1);
    A.oreSellAll = (id) => OreMarket.sell(id, 999);
    A.oreSellBag = () => OreMarket.sellAll();

    // 陪伴
    A.compPet       = (id) => { const pid = id || World.w().follower; if (pid) Companion.pet(pid); };
    A.compTalk      = (id) => { const pid = id || World.w().follower; if (pid) Companion.talk(pid); };
    A.compFeedOpen  = (id) => this.openFeedPicker(id || World.w().follower);
    A.compFeedPick  = (itemId, petId) => { Companion.feed(petId, itemId); hideSheets(); };
    A.compGearOpen  = (id) => this.openGearPicker(id || World.w().follower);
    A.compGearBuy   = (gearId, petId) => { Companion.buyGear(petId, gearId); this.openGearPicker(petId); };
    A.compGearOff   = (id) => { Companion.unequip(id); this.openGearPicker(id); };
    A.compFollow    = (id) => { Pets.setFollow(id); hideSheets(); this.updateCompanion(); };
    A.compDetail    = (id) => UI2.openPetDetail(id);
    A.compOpen      = () => this.openCompanion();

    // 村民
    A.vChat = (id) => Romance2.chat(id);
    A.vGift = (id) => UI.openGiftPicker(id);

    // 暂停 / 全屏
    A.pauseToggle = () => this.togglePause();
    A.fullToggle  = () => this.toggleFull();
  },

  registerHooks(){
    Hooks.on('loaded', () => {
      this.paused = false;
      document.body.classList.remove('game-paused');
      const veil = $('pauseVeil');
      if (veil) veil.classList.add('hidden');
      const btn = $('pauseBtn');
      if (btn) btn.textContent = '⏸';
      this.syncSettings();
      this.updateCompanion();
      if (window.petAPI && petAPI.setStatus){
        petAPI.setStatus({ day:state.day, coins:state.coins, paused:false });
      }
      // 主进程可能在窗口准备好之前就发过请求
      if (window.petAPI && petAPI.ready) petAPI.ready();
      // 上次退出时是全屏，这次也铺开
      if (state.settings && state.settings.full){
        setTimeout(() => { if (state && state.settings.full) this.setFull(true, true); }, 350);
      }
    });
    Hooks.on('render', () => { this.syncFullClass(); this.updateCompanion(); });
    Hooks.on('hud', () => { this.syncFullClass(); this.updateCompanion(); });
    Hooks.on('newDay', () => {
      // 睡觉会触发整轮 HUD 重绘，这里再兜一次全屏类，避免掉回小窗
      this.syncFullClass();
      this.updateCompanion();
      if (window.petAPI && petAPI.setStatus){
        petAPI.setStatus({ day:state.day, coins:state.coins, paused:this.paused });
      }
    });
    Hooks.on('pause', () => { /* Game 已经改完状态，DOM 在 setPaused 里处理 */ });
    Hooks.on('fullscreen', () => { /* 同上 */ });

    // 伙伴对收获 / 挖矿的反应
    if (typeof Companion !== 'undefined') Companion.onReact = (text) => this.showBubble(text, 4600);
  },

  registerKeys(){
    document.addEventListener('keydown', (e) => {
      const tag = (document.activeElement && document.activeElement.tagName) || '';
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (e.ctrlKey || e.altKey || e.metaKey) return;
      if (e.key === 'p' || e.key === 'P'){ e.preventDefault(); this.togglePause(); }
      else if (e.key === 'Escape'){
        if (this.paused){ e.preventDefault(); this.setPaused(false); }
        else if (this.full){ e.preventDefault(); this.setFull(false); }
      } else if (e.key === 'f' || e.key === 'F'){
        e.preventDefault(); this.toggleFull();
      }
    });
  }
};

UI4.init();
