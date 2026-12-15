/* =========================================================
   ui5.js —— 第七轮界面
   地图 / 农庄 / 账房 / 鱼尺寸 / 深聊 / 随机事件 / 名字
   通过 UI.sceneRenderers / UI.actions / UI.afterRender 注册
   ========================================================= */
'use strict';

const UI5 = {
  hsub: 'ranch',
  ledgerScope: 'month',
  mapSeed: {},
  _birdEl: null,

  init(){
    this.registerScenes();
    this.registerActions();
    this.registerHooks();
    this.bindName();
    this.buildBird();
    this.installSceneBar();
    this.patchItemDetail();
  },

  refresh(){ if (typeof UI !== 'undefined') UI.renderWorld(true); },

  /* =========================================================
     场景注册
     ========================================================= */
  registerScenes(){
    DATA.MAPS.forEach(m => {
      UI.sceneRenderers[m.id] = () => this.mapHTML(m.id);
      UI.headRenderers[m.id] = () => {
        const w = World.w();
        const rep = (w.mapRep && w.mapRep[m.id]) || 0;
        const quest = MapQuests.current(m.id);
        return '<span class="sh-em">' + m.emoji + '</span>' +
          '<div style="min-width:0;flex:1"><div class="sh-t">' + esc(m.name) +
          ' <span class="pill">Lv.' + m.lv + '</span></div>' +
          '<div class="sh-d">' + esc(m.climate) + ' · ' + esc(m.desc) + '</div></div>' +
          '<span class="sh-v">声望 ' + rep + (quest ? ' · ' + (MapQuests.idx(m.id) + 1) + '/3 章' : ' · 三章已完成') + '</span>';
      };
    });

    UI.sceneRenderers.grange = () => this.grangeHTML();
    UI.headRenderers.grange = () => {
      const a = Ranch.list().length, f = Forestry.list().filter(Boolean).length,
            b = Aviary.list().length, p = Pond.list().filter(x => x.fish).length;
      return '<span class="sh-em">🏡</span>' +
        '<div style="min-width:0;flex:1"><div class="sh-t">农庄</div>' +
        '<div class="sh-d">牧场 ' + a + ' · 林场 ' + f + ' · 禽舍 ' + b + ' · 鱼塘 ' + p + '</div></div>' +
        '<span class="sh-v">' + PlayerName.get() + ' 的农庄</span>';
    };

    UI.sceneRenderers.ledger = () => this.ledgerHTML();
    UI.headRenderers.ledger = () => {
      const t = Ledger.total();
      return '<span class="sh-em">📒</span>' +
        '<div style="min-width:0;flex:1"><div class="sh-t">账房</div>' +
        '<div class="sh-d">总/月收支、结余与物品流水</div></div>' +
        '<span class="sh-v">总结余 ' + (t.net >= 0 ? '+' : '') + t.net + '🪙</span>';
    };

    // 世界页追加：鱼尺寸图鉴 / 邻里深聊
    UI.afterRender.push(() => this.afterRender());
  },

  registerActions(){
    const A = UI.actions;
    // 地图农田
    A.mapSeed      = (map, key) => MapFarm.select(map, key);
    A.mapBuySeed   = (map, key) => MapFarm.buySeed(map, key, 5);
    A.mapPlot      = (map, i) => MapFarm.click(map, parseInt(i, 10));
    A.mapWaterAll  = (map) => MapFarm.waterAll(map);
    A.mapHarvestAll= (map) => MapFarm.harvestAll(map);
    A.mapUpgrade   = (map) => MapFarm.upgrade(map);
    A.mapFert      = (map) => MapFarm.applyCompost(map, false);
    A.mapFertRich  = (map) => MapFarm.applyCompost(map, true);
    A.mapLocal     = (map) => MapSys.localAction(map);
    A.mapQuest     = (map) => MapQuests.claim(map);
    A.goGrange     = (tab) => { this.hsub = tab || 'ranch'; World.w().scene = 'grange'; UI._resetScroll = true; UI.renderWorld(true); };
    // 农庄
    A.hsub        = (tab) => { this.hsub = tab; this.refresh(); };
    A.ranchBuy    = (id) => Ranch.buy(id);
    A.ranchFeed   = () => Ranch.feedAll();
    A.ranchHay    = () => Ranch.buyHay(10);
    A.ranchCollect= (uid) => Ranch.collect(parseInt(uid, 10));
    A.ranchPet    = (uid) => Ranch.pet(parseInt(uid, 10));
    A.ranchUp     = () => Ranch.upgrade();
    A.aviaryBuy   = (id) => Aviary.buy(id);
    A.aviaryFeed  = () => Aviary.feedAll();
    A.aviaryFeedBuy = () => Aviary.buyFeed(10);
    A.aviaryCollect = (uid) => Aviary.collect(parseInt(uid, 10));
    A.aviaryPet   = (uid) => Aviary.pet(parseInt(uid, 10));
    A.aviaryFollow= (uid) => Aviary.setFollow(parseInt(uid, 10));
    A.aviaryUp    = () => Aviary.upgrade();
    A.treePlant   = (i) => Forestry.plant(parseInt(i, 10), this._treeType || 'fir');
    A.treeType    = (t) => { this._treeType = t; this.refresh(); };
    A.treeHarvest = (i) => Forestry.harvest(parseInt(i, 10));
    A.treeAll     = () => Forestry.harvestAll();
    A.treeUp      = () => Forestry.upgrade();
    A.pondStockOpen = (i) => this.openPondStock(parseInt(i, 10));
    A.pondStockPick = (fishId, i) => { Pond.stock(parseInt(i, 10), fishId); hideSheets(); this.refresh(); };
    A.pondFeed    = (i) => Pond.feed(parseInt(i, 10));
    A.pondHarvest = (i) => Pond.harvest(parseInt(i, 10));
    A.pondUp      = (i) => Pond.upgrade(parseInt(i, 10));
    A.craft6      = (id) => Craft6.craft(id);
    A.compostFarm = (id) => { Craft6.applyCompost(id === '1', 'farm'); };
    A.compostMap  = (id) => { Craft6.applyCompost(id === '1', 'map'); };
    // 深聊 / NPC 事件
    A.deepTalk    = (id) => this.openTalk(id);
    A.talkTopic   = (id, topic) => this.openTalkResult(id, topic);
    A.talkAnswer  = (id, idx) => this.answerTalk(id, parseInt(idx, 10));
    A.talkBack    = (id) => this.openTalk(id);
    A.npcEvent    = (id) => this.openNpcEvent(id);
    A.npcEventPick= (id, idx) => this.pickNpcEvent(id, parseInt(idx, 10));
    // 随机事件
    A.revent       = (id, idx) => this.chooseEvent(id, parseInt(idx, 10));
    A.reventClose  = () => { hideSheets(); this.refresh(); };
    // 伴侣同行
    A.travelDate   = (map) => { const r = TravelDate.go(map); if (r) this.showDate(r); };
    // 账房
    A.ledgerScope  = (v) => { this.ledgerScope = v; this.refresh(); };
    A.atlasOpen    = () => this.openAtlas();
    A.goScene      = (id) => this.goScene(id);
    // 名字
    A.nameSave     = () => this.saveName();
  },

  /* 小窗里 25 个场景横向滚太深，改成「当前 + 快速入口 + 全部」。
     FX1.6 修：餐厅（diner）从只存在于图鉴变成快速入口常驻，
     并且每次重渲染都把当前 chip 滚进可视区——否则切到靠后的场景后
     场景栏还停在最左边，玩家会以为「这个场景根本进不去」。 */
  installSceneBar(){
    UI.renderSceneBar = () => {
      const bar = $('sceneBar');
      if (!bar) return;
      const cur = World.w().scene;
      /* 六个真正每天要去的门 + 全部；餐厅排第三，玩家一进世界页就看得见 */
      const quick = ['town','diner','social','theatre','fishing','homestead'];
      let ids = quick.slice();
      if (ids.indexOf(cur) < 0) ids.unshift(cur);
      const chip = (s) => {
        const ok = World.sceneUnlocked(s.id);
        return '<button class="scene-chip' + (cur === s.id ? ' active' : '') +
          (MapSys.isMap(s.id) && cur !== s.id ? ' current-map' : '') + (ok ? '' : ' locked') +
          '" data-act="goScene" data-id="' + s.id + '">' +
          (ok ? s.emoji : '🔒') + ' ' + esc(s.name) + '</button>';
      };
      const list = ids.map(id => DATA.SCENES.find(s => s.id === id)).filter(Boolean);
      let html = list.map(chip).join('');
      html += '<button class="scene-chip atlas" data-act="atlasOpen">🗺️ 全部场景</button>';
      setHTML(bar, html);
      /* 当前场景滚进可视区（setHTML 会把 scrollLeft 归零） */
      const act = bar.querySelector('.scene-chip.active');
      if (act){
        const left = act.offsetLeft, right = left + act.offsetWidth;
        if (left < bar.scrollLeft) bar.scrollLeft = Math.max(0, left - 4);
        else if (right > bar.scrollLeft + bar.clientWidth) bar.scrollLeft = right - bar.clientWidth + 6;
      }
      /* 还有藏起来的 chip 时右侧加一层渐隐，给一个「能往右滑」的暗示 */
      bar.classList.toggle('has-more', bar.scrollWidth > bar.clientWidth + 2);
    };
  },

  goScene(id){
    const s = DATA.SCENES.find(x => x.id === id);
    if (!s) return;
    if (!World.sceneUnlocked(id)){ toast('🔒 ' + World.reqText(s.unlock)); Sound.play('error'); return; }
    World.w().scene = id;
    // 通用访问标记交给 World.visit；地图到访次数由 sceneSwitch 钩子单独统计
    World.visit(id);
    Hooks.fire('sceneSwitch', { id:id });
    hideSheets();
    // 从别的页签跳过来时，先切到「山谷」页
    const tab = document.querySelector('.tab[data-tab="world"]');
    if (tab && !tab.classList.contains('active')) tab.click();
    UI._resetScroll = true;
    UI.renderWorld(true);
  },

  /* 场景分组：单点真相。openAtlas 与回归测试都用这一份，
     保证「DATA.SCENES 里的每个 id 都能在图鉴里被点到」。 */
  atlasGroups(){
    const groups = [
      { name:'村镇日常', ids:['town','social','pethome','fishing'] },
      { name:'吃喝与手艺', ids:['diner','workshop','market','casino'] },
      { name:'家与记录', ids:['homestead','grange','ledger','museum'] },
      { name:'村长家与社区', ids:['villagehome','community'] },
      { name:'舞台', ids:['theatre'] },
      { name:'山里与地下', ids:['mine','forge','cellar'] },
      /* 远方各地：DATA.MAPS 有几个就收几个，标题里的数字由 world32.js 按实际数量改写 */
      { name:'远方七地', ids:DATA.MAPS.map(m => m.id).concat(['abyss']) }
    ];
    const listed = {};
    groups.forEach(g => g.ids.forEach(id => { listed[id] = 1; }));
    const rest = DATA.SCENES.map(s => s.id).filter(id => !listed[id]);
    if (rest.length) groups.push({ name:'其他', ids:rest });
    return groups;
  },

  openAtlas(){
    const w = World.w();
    /* 分组必须覆盖 DATA.SCENES 里的每一个 id —— FX1.5 的 bug 就是
       饭馆（餐厅）、作坊街、集市、娱乐室根本没被任何一个分组收进来，
       于是「做了但前端看不到」。atlasGroups() 里有兜底。 */
    const groups = this.atlasGroups();

    let html = '<div class="card-d">选一个地方。锁定中的地方会写清楚需要什么。</div>';
    groups.forEach(g => {
      html += '<div class="atlas-group">' + g.name + '</div>';
      g.ids.forEach(id => {
        const s = DATA.SCENES.find(x => x.id === id); if (!s) return;
        const ok = World.sceneUnlocked(id);
        const m = MapSys.def(id);
        let d = s.desc || '';
        if (m){
          const seen = (w.mapVisits && w.mapVisits[id]) || 0;
          const qi = MapQuests.idx(id);
          d = m.climate + ' · 到访 ' + seen + ' 次 · 主线 ' + qi + '/3' + (MapSys.perk(id) ? ' · 已完成' : '');
        } else if (id === 'abyss'){
          let best = 0, cleared = false;
          try { best = FX14.abyss().best || 0; cleared = !!FX14.abyss().cleared; } catch(e){}
          d = (s.desc || '') + ' · 最深 ' + best + ' 层' + (cleared ? ' · 已抵谷底' : '');
          if (typeof FX16 !== 'undefined'){
            try { d += ' · 纪念品 ' + FX16.memCount() + '/' + FX16.memTotal(); } catch(e){}
          }
        } else if (id === 'diner'){
          d = (s.desc || '') + ' · 主厨香菱在这里';
        } else if (id === 'community'){
          if (typeof FX16 !== 'undefined'){
            try { d = (s.desc || '') + ' · ' + FX16.levelOf(FX16.counters().points).name; } catch(e){}
          }
        }
        html += '<div class="atlas-row' + (ok ? '' : ' locked') + '">' +
          '<span class="atlas-em">' + (ok ? s.emoji : '🔒') + '</span>' +
          '<div class="atlas-main"><div class="atlas-t">' + esc(s.name) +
          (w.scene === id ? ' <span class="pill">当前</span>' : '') +
          (m ? ' <span class="pill warn">Lv.' + m.lv + '</span>' : '') + '</div>' +
          '<div class="atlas-d">' + esc(ok ? d : World.reqText(s.unlock)) + '</div></div>' +
          (ok ? btn('goScene', '去', id, undefined, w.scene === id ? 'gray' : 'gold') : '<span class="pill warn">未解锁</span>') +
          '</div>';
      });
    });
    /* 深渊纪念柜：打通有纪念品，入口放在图鉴里，不用先下潜才找得到 */
    if (typeof FX16 !== 'undefined'){
      let mem = 0, tot = 0;
      try { mem = FX16.memCount(); tot = FX16.memTotal(); } catch(e){}
      if (tot) html += '<div class="atlas-group">纪念</div>' +
        '<div class="atlas-row"><span class="atlas-em">🎖</span>' +
        '<div class="atlas-main"><div class="atlas-t">深渊纪念柜</div>' +
        '<div class="atlas-d">打通层数会留下东西 · 已收 ' + mem + '/' + tot + '</div></div>' +
        btn('fx16Mem', '打开', undefined, undefined, 'gold') + '</div>';
    }
    UI.openPicker('🗺️ 去哪儿', html);
  },

  /* 陈列室里的鱼也显示尺寸纪录 */
  patchItemDetail(){
    const orig = UI.openItemDetail.bind(UI);
    UI.openItemDetail = function(id){
      orig(id);
      const f = DATA.fishById(id);
      if (!f) return;
      const rec = World.w().fish && World.w().fish[id];
      const size = rec ? (rec.best ? rec.best.size : rec.maxSize) : 0;
      const cls = size ? FishSize.classOf(f, size) : null;
      const body = $('pickerBody');
      if (!body) return;
      body.insertAdjacentHTML('beforeend',
        '<div class="card-d" style="margin-top:6px">📏 体长 ' + f.size[0] + '–' + f.size[1] + 'cm' +
        '　·　你的纪录 <b>' + (size ? size + 'cm（' + cls.name + '）' : '尚未记录') + '</b>' +
        '<br>最大纪录会提高这个鱼种的售价；鱼塘起塘也会记进去。</div>');
    };
  },

  registerHooks(){
    Hooks.on('render', () => { this.updateBird(); this.updateNameChip(); });
    Hooks.on('hud', () => { this.updateBird(); this.updateNameChip(); });
    Hooks.on('loaded', () => {
      this.updateBird(); this.updateNameChip();
      // 上次退出时有未处理的事件，下次进世界页再弹
      if (World.w().pendingEvent) setTimeout(() => this.showPendingEvent(), 1200);
    });
    Hooks.on('playerName', () => { this.updateNameChip(); this.refresh(); });
    Hooks.on('newDay', () => { setTimeout(() => this.updateBird(), 30); });
  },

  /* =========================================================
     地图页
     ========================================================= */
  mapHTML(mapId){
    const m = DATA.mapById(mapId); if (!m) return '';
    const w = World.w();
    let html = '';
    html += this.mapFarmCard(m);
    html += this.facilityCard(m);
    html += this.mapNpcCard(m);
    html += this.mapQuestCard(m);
    html += this.mapCraftCard(m);
    html += this.travelCard(m);
    html += this.mapLogCard(m);
    return html;
  },

  mapFarmCard(m){
    const s = MapFarm.ensure(m.id);
    const crops = MapFarm.crops(m.id);
    const selected = s.selected || (crops[0] || {}).key;
    let seeds = '<div class="mf-seedlist">';
    crops.forEach(c => {
      const n = state.seeds[c.key] || 0;
      seeds += '<div class="mf-seed' + (selected === c.key ? ' on' : '') + '">' +
        '<button class="mf-seed-pick" data-act="mapSeed" data-id="' + m.id + '" data-id2="' + c.key + '">' +
        c.emoji + ' ' + esc(c.name) + ' <b>×' + n + '</b></button>' +
        '<span class="mf-seed-price">' + c.seed + '🪙</span>' +
        btn('mapBuySeed', '买5', m.id, c.key, n > 0 ? 'gray' : 'gold') + '</div>';
    });
    seeds += '</div>';

    let grid = '<div class="mf-grid">';
    s.plots.forEach((p, i) => {
      let cls = 'mf-plot';
      let em = '＋';
      let meta = '空地';
      if (p.crop){
        const c = DATA.NEW_CROPS.find(x => x.key === p.crop);
        if (c){
          if (p.growth >= c.days){ cls += ' ready'; em = c.emoji; meta = '可收'; }
          else { cls += ' grow'; em = '🌱'; meta = p.growth + '/' + c.days; }
          if (p.watered) cls += ' wet';
          if (p.fert > 0) cls += ' fert';
        }
      } else if (selected){
        const c = DATA.NEW_CROPS.find(x => x.key === selected);
        if (c) em = c.emoji;
      }
      grid += '<button class="' + cls + '" data-act="mapPlot" data-id="' + m.id + '" data-id2="' + i + '" title="' +
        (p.crop ? esc(DATA.NEW_CROPS.find(x => x.key === p.crop).name) : '种下 ' + esc(crops.find(c => c.key === selected) ? crops.find(c => c.key === selected).name : '')) + '">' +
        '<span class="mf-em">' + em + '</span><span class="mf-meta">' + meta + '</span>' +
        (p.fert > 0 ? '<i class="mf-fert">✨' + p.fert + '</i>' : '') + '</button>';
    });
    grid += '</div>';

    let inner = '<div class="card-d">' + m.emoji + ' 本地田块 <b>' + s.slots + '</b> 块 · 只种' + m.name +
      '的作物，农场的种子栏里不会出现它们。<br>雨养：不浇水也长 1 天；浇水 +1 天；施堆肥再 +1 天。</div>' +
      seeds + grid +
      '<div class="mf-actions">' +
      btn('mapWaterAll', '💧 全浇', m.id) +
      btn('mapHarvestAll', '🧺 全收', m.id, undefined, 'gold') +
      btn('mapUpgrade', '🪚 开垦 +6', m.id, undefined, 'gray') +
      btn('mapFert', '🟫 堆肥', m.id, undefined, World.inv('compost') > 0 ? 'gray' : 'gray') +
      btn('mapFertRich', '✨ 沃土肥', m.id, undefined, 'gray') +
      '</div>' +
      '<div class="mf-note">背包：堆肥 ' + World.inv('compost') + ' · 沃土肥 ' + World.inv('compost_rich') +
      '　（可在农庄加工坊沤制）</div>';
    return card('🌱 本地农事', inner, 'map-farm');
  },

  facilityCard(m){
    const w = World.w();
    let inner = '';
    const localBtn = btn('mapLocal', m.emoji + ' ' + m.localName, m.id, undefined,
      MapSys.localUsed(m.id) ? 'gray' : 'gold', MapSys.localUsed(m.id));
    if (m.id === 'forest'){
      const f = Forestry.ensure();
      const ready = f.plots.filter(p => Forestry.ready(p)).length;
      inner = '<div class="card-d">林场在山脊背面，杉木、枫树、白桦和竹林都在那儿。砍下来的木材能锯板、烧炭、打家具。</div>' +
        '<div class="hz-stats">' +
        this.statBox(f.plots.length, '林地') + this.statBox(f.plots.filter(Boolean).length, '已种') +
        this.statBox(ready, '可砍') + this.statBox(World.inv('wood'), '木材') + '</div>' +
        '<div class="hz-actions">' + localBtn + btn('goGrange', '去林场', 'forestry', undefined, 'gray') + '</div>';
    } else if (m.id === 'valley'){
      const ponds = Pond.list();
      const stocked = ponds.filter(p => p.fish).length;
      inner = '<div class="card-d">河谷的水退下去是田，涨上来是塘。两口塘能养鱼，鱼会自己繁殖，也会慢慢长大。</div>' +
        '<div class="hz-stats">' + this.statBox(stocked + '/3', '鱼塘') +
        this.statBox(World.inv('fish_fry'), '鱼苗') + this.statBox(FishSize.caught(), '鱼种') +
        this.statBox(World.inv('bait_dough') + World.inv('bait_corn'), '作物饵') + '</div>' +
        '<div class="hz-actions">' + localBtn + btn('goGrange', '去鱼塘', 'pond', undefined, 'gray') +
        btn('switchScene', '🎣 去钓场', 'fishing', undefined, 'gray') + '</div>';
    } else if (m.id === 'prairie'){
      inner = '<div class="card-d">草原上风大，牲口比人沉得住气。牧场出奶出毛，禽舍出蛋出羽，都能进加工坊。</div>' +
        '<div class="hz-stats">' + this.statBox(Ranch.list().length + '/' + Ranch.slots(), '牲口') +
        this.statBox(World.inv('hay'), '干草') + this.statBox(Aviary.list().length + '/' + Aviary.slots(), '禽鸟') +
        this.statBox(World.inv('bird_feed'), '鸟食') + '</div>' +
        '<div class="hz-actions">' + localBtn + btn('goGrange', '去牧场', 'ranch', undefined, 'gray') +
        btn('goGrange', '去禽舍', 'aviary', undefined, 'gray') + '</div>';
    } else if (m.id === 'island'){
      inner = '<div class="card-d">退潮时礁盘全露出来，盐田就晒在石台上。海葡萄、椰子、甘蔗都能在岛上种。</div>' +
        '<div class="hz-stats">' + this.statBox(World.inv('p_sea_salt'), '海盐') +
        this.statBox(World.inv('crop_seagrape'), '海葡萄') + this.statBox(World.inv('pond_pearl'), '塘珠') +
        this.statBox(FishSize.caught(), '鱼种') + '</div>' +
        '<div class="hz-actions">' + localBtn + btn('craft6', '晒海盐', 'c_salt', undefined, 'gray') + '</div>';
    } else if (m.id === 'snow'){
      inner = '<div class="card-d">雪线以上的地只在中午化开一层。温泉是这附近唯一整夜亮灯的地方。</div>' +
        '<div class="hz-stats">' + this.statBox(World.inv('crop_iceberry'), '冰莓') +
        this.statBox(World.inv('crop_snowwheat'), '雪麦') + this.statBox(World.inv('p_ice_wine'), '冰酒') +
        this.statBox(World.inv('hay'), '干草') + '</div>' +
        '<div class="hz-actions">' + localBtn + btn('craft6', '酿冰酒', 'c_icewine', undefined, 'gray') + '</div>';
    } else if (m.id === 'desert'){
      inner = '<div class="card-d">商队沿着旧河道走，三天见一次水。香料、椰枣和陶器是这条路上的硬货。</div>' +
        '<div class="hz-stats">' + this.statBox(World.inv('crop_date'), '椰枣') +
        this.statBox(World.inv('crop_saffron'), '藏红花') + this.statBox(World.inv('p_spice'), '香料') +
        this.statBox(World.inv('p_date_syrup'), '糖浆') + '</div>' +
        '<div class="hz-actions">' + localBtn + btn('craft6', '配香料', 'c_spice', undefined, 'gray') + '</div>';
    }
    if (m.fishSpot){
      const sp = DATA.FISHING_SPOTS.find(x => x.id === m.fishSpot);
      if (sp){
        const ok = World.reqMet(sp.unlock);
        inner += '<div class="map-fish"><span class="mf-fish-em">' + sp.emoji + '</span>' +
          '<div class="mf-fish-main"><b>' + esc(sp.name) + '</b><span>' + esc(sp.desc) +
          ' · 当前可钓 ' + Fishing.pool(sp.id).length + ' 种</span></div>' +
          (ok ? btn('fishStart', '抛竿', sp.id, undefined, 'gold') : '<span class="pill warn">' + esc(World.reqText(sp.unlock)) + '</span>') +
          '</div>';
      }
    }
    return card(m.emoji + ' ' + m.name + ' · 地方营生', inner, 'map-facility');
  },

  statBox(v, l){ return '<div class="hzs"><b>' + v + '</b><span>' + l + '</span></div>'; },

  mapNpcCard(m){
    const list = DATA.NPCS.filter(n => n.map === m.id);
    if (!list.length) return '';
    const w = World.w();
    let rows = '';
    list.forEach(n => {
      const rec = World.npc(n.id);
      const hearts = '♥'.repeat(rec.hearts || 0) + '♡'.repeat(5 - (rec.hearts || 0));
      const ev = n.event && (rec.hearts || 0) >= n.event.h && !(w.npcEventSeen && w.npcEventSeen[n.id]);
      rows += '<div class="npc-card">' +
        '<div class="npc-head"><span class="npc-em">' + n.emoji + '</span>' +
        '<div class="npc-main"><div class="npc-t">' + esc(n.name) + ' <span class="pill">' + hearts + '</span></div>' +
        '<div class="npc-d">' + esc(n.role) + ' · 喜欢 ' + n.likes.map(id => DATA.item(id).emoji).join('') + '</div></div></div>' +
        '<div class="npc-acts">' +
        btn('deepTalk', '💬 交心', n.id, undefined, 'gold') +
        btn('vChat', '聊', n.id) + btn('vGift', '礼', n.id) +
        (ev ? btn('npcEvent', '💛 事件', n.id, undefined, 'gold') : '') +
        '</div></div>';
    });
    return card('👥 住在这儿的人 <span class="ct-x">' + list.length + ' 位</span>', rows, 'map-npc');
  },

  mapQuestCard(m){
    const q = MapQuests.current(m.id);
    const w = World.w();
    if (!q){
      return card('📜 地方主线', '<div class="card-d">三章都走完了。' + esc(m.perk.name) + ' 已经生效：' + esc(m.perk.desc) + '</div>', 'gold');
    }
    const p = MapQuests.progress(m.id, q.goal);
    let rows = '<div class="card-d">' + esc(q.title) + '　·　' + esc(q.desc) + '</div>' +
      '<div class="lg-kv"><span>进度</span><b>' + p.cur + ' / ' + p.need + '</b></div>' + progHTML(p.cur, p.need, 'blue');
    if (p.extra){
      rows += '<div class="lg-kv"><span>' + (q.goal.extra.type === 'craft' ? '加工次数' : q.goal.extra.type === 'local' ? '本地活动' :
        q.goal.extra.type === 'ranch' ? '牧场产出' : q.goal.extra.type) + '</span><b>' +
        p.extra.cur + ' / ' + p.extra.need + '</b></div>' + progHTML(p.extra.cur, p.extra.need, 'gold');
    }
    rows += '<div class="hz-actions" style="margin-top:6px">' +
      btn('mapQuest', p.done ? '📜 交任务' : '还没完成', m.id, undefined, p.done ? 'gold' : 'gray', !p.done) + '</div>';
    return card('📜 地方主线 <span class="ct-x">第 ' + (MapQuests.idx(m.id) + 1) + '/' + MapQuests.list(m.id).length + ' 章</span>', rows, 'map-quest');
  },

  mapCraftCard(m){
    const tag = { forest:'林场', valley:'河谷', prairie:'草原', island:'海岛', snow:'雪地', desert:'沙地' }[m.id];
    const list = DATA.CRAFT6.filter(r => r.tag === tag);
    if (!list.length) return '';
    let rows = '<div class="card-d">本地的原料最好就地加工，运回农场反而费事。</div>';
    list.forEach(r => {
      const can = World.has(r.input);
      rows += '<div class="craft-row">' +
        '<span class="craft-em">' + DATA.item(r.out).emoji + '</span>' +
        '<div class="craft-main"><div class="craft-t">' + esc(r.name) + ' <span class="pill">×' + r.qty + '</span></div>' +
        '<div class="craft-d">' + esc(World.costText(r.input)) + '</div></div>' +
        btn('craft6', '做', r.id, undefined, can ? 'gold' : 'gray', !can) + '</div>';
    });
    return card('⚗️ ' + tag + '加工', rows, 'map-craft');
  },

  travelCard(m){
    if (!PlayerName.hasPartner()){
      return card('💞 和谁一起来', '<div class="card-d">还没有伴侣。等山谷里有人愿意和你一起走，这里会多一张两个人的票。</div>', 'dark');
    }
    TravelDate.ensure();
    const n = (World.w().mapDateCount && World.w().mapDateCount[m.id]) || 0;
    return card('💞 和' + PlayerName.partnerName() + '一起来',
      '<div class="card-d">每天可以带伴侣来一次，路上会有一段只属于你们的事。' +
      ' 来过 ' + n + ' 次' + (n >= 3 ? '，第三次的回忆已经收进手记。' : '，第三次会多一段回忆。') + '</div>' +
      '<div class="hz-actions">' + btn('travelDate', '🚶 一起走走', m.id, undefined, 'gold') + '</div>', 'gold');
  },

  mapLogCard(m){
    const w = World.w();
    const visits = (w.mapVisits && w.mapVisits[m.id]) || 0;
    const rep = (w.mapRep && w.mapRep[m.id]) || 0;
    const st = MapStats.ensure(m.id);
    const perk = MapSys.perk(m.id);
    let rows = '<div class="hz-stats">' + this.statBox(visits, '到访') + this.statBox(rep, '声望') +
      this.statBox(st.harvest, '收成') + this.statBox(st.fish, '钓获') + '</div>' +
      '<div class="card-d">' + esc(m.desc) + '</div>' +
      '<div class="perk' + (perk ? ' on' : '') + '">' + (perk ? '✅ ' : '🔒 ') + esc(m.perk.name) + '：' + esc(m.perk.desc) + '</div>';
    const logs = (w.eventLog || []).slice(0, 3);
    if (logs.length){
      rows += '<div class="card-sep"></div>' + logs.map(l =>
        '<div class="diary">· 第 ' + l.day + ' 天 · ' + esc(l.text) + '</div>').join('');
    }
    return card('🧭 地图手记', rows, 'dark');
  },

  /* =========================================================
     农庄：牧场 / 禽舍 / 林场 / 鱼塘 / 加工坊
     ========================================================= */
  grangeHTML(){
    const tabs = [
      ['ranch','🐄 牧场'], ['aviary','🕊️ 禽舍'], ['forestry','🌲 林场'],
      ['pond','🐟 鱼塘'], ['craft','⚗️ 加工坊']
    ];
    let html = '<div class="gs-tabs">' + tabs.map(t =>
      '<button class="gs-tab' + (this.hsub === t[0] ? ' on' : '') + '" data-act="hsub" data-id="' + t[0] + '">' +
      t[1] + '</button>').join('') + '</div>';
    switch (this.hsub){
      case 'aviary':   html += this.aviaryHTML(); break;
      case 'forestry': html += this.forestryHTML(); break;
      case 'pond':     html += this.pondHTML(); break;
      case 'craft':    html += this.craftHTML(); break;
      default:         html += this.ranchHTML(); break;
    }
    return html;
  },

  ranchHTML(){
    const r = Ranch.ensure();
    const list = Ranch.list();
    let html = card('🐄 牲口棚 <span class="ct-x">' + list.length + '/' + Ranch.slots() + ' 个位置</span>',
      '<div class="card-d">每天自动消耗干草（每头 1 份）。吃饱了心情好、产得多；饿着就掉心情、产出推迟。</div>' +
      '<div class="hz-stats">' + this.statBox(World.inv('hay'), '干草') + this.statBox(World.inv('prod_milk'), '鲜奶') +
      this.statBox(World.inv('prod_wool'), '羊毛') + this.statBox(World.inv('prod_fiber'), '羊驼绒') + '</div>' +
      '<div class="hz-actions">' + btn('ranchFeed', '🌾 添草', undefined, undefined, 'gold') +
      btn('ranchHay', '买 10 捆干草', undefined, undefined, 'gray') +
      btn('ranchUp', '🪚 扩建', undefined, undefined, 'gray') + '</div>', 'gold');

    let rows = '';
    if (!list.length) rows = '<div class="p-empty">牧场还是空的。先买一头牲口吧。</div>';
    list.forEach(a => {
      const d = DATA.RANCH_ANIMALS_BY_ID[a.id];
      const left = Math.max(0, (a.readyDay || 0) - state.day);
      const ready = left <= 0 && d.prod;
      rows += '<div class="animal-row">' +
        '<span class="animal-em">' + d.emoji + '</span>' +
        '<div class="animal-main"><div class="animal-t">' + esc(a.name) + ' · ' + esc(d.name) +
        (ready ? ' <span class="pill hot">有产出</span>' : d.prod ? ' <span class="pill">' + left + ' 天后</span>' : ' <span class="pill">坐骑</span>') + '</div>' +
        '<div class="animal-bars"><span class="mini-bar">亲密 ' + Math.round(a.bond) + '</span>' + progHTML(a.bond, 100, 'heart') +
        '<span class="mini-bar">心情 ' + Math.round(a.mood) + '</span>' + progHTML(a.mood, 100, 'mood') + '</div>' +
        '<div class="animal-d">' + esc(d.desc) + '</div></div>' +
        '<div class="animal-acts">' +
        (d.prod ? btn('ranchCollect', '收', a.uid, undefined, ready ? 'gold' : 'gray', !ready) : '') +
        btn('ranchPet', '摸摸', a.uid, undefined, 'gray') + '</div></div>';
    });
    html += card('🐑 牲口', rows);

    let market = '<div class="card-d">买回来的牲口会自己挑名字。牧场越挤越要记得添草。</div>';
    DATA.RANCH_ANIMALS.forEach(d => {
      market += '<div class="craft-row"><span class="craft-em">' + d.emoji + '</span>' +
        '<div class="craft-main"><div class="craft-t">' + esc(d.name) + '</div>' +
        '<div class="craft-d">' + esc(d.desc) + '　产出 ' + (d.prod ? DATA.item(d.prod).emoji + DATA.item(d.prod).name : '无') + '</div></div>' +
        '<span class="r-price">' + d.cost + '🪙</span>' + btn('ranchBuy', '买', d.id, undefined, 'gold') + '</div>';
    });
    html += card('🛒 牲口市', market);
    return html;
  },

  aviaryHTML(){
    const a = Aviary.ensure();
    const list = Aviary.list();
    const fol = Aviary.follower();
    let html = card('🕊️ 禽舍 <span class="ct-x">' + list.length + '/' + Aviary.slots() + ' 个位置</span>',
      '<div class="card-d">鸟每天吃 1 份谷粒饲料。可以选一只跟着你去农场，它会真的出现在田边，并带来一条加成。</div>' +
      '<div class="hz-stats">' + this.statBox(World.inv('bird_feed'), '鸟食') +
      this.statBox(World.inv('prod_peacock'), '孔雀翎') + this.statBox(World.inv('prod_down'), '绒羽') +
      this.statBox(fol ? (DATA.BIRDS_BY_ID[fol.id] || {}).name : '无', '跟随') + '</div>' +
      '<div class="hz-actions">' + btn('aviaryFeed', '🥣 喂食', undefined, undefined, 'gold') +
      btn('aviaryFeedBuy', '买 10 份饲料', undefined, undefined, 'gray') +
      btn('aviaryUp', '🪚 扩建', undefined, undefined, 'gray') + '</div>', 'gold');

    let rows = '';
    if (!list.length) rows = '<div class="p-empty">禽舍还空着。买一只鸟，它会认你的手。</div>';
    list.forEach(b => {
      const d = DATA.BIRDS_BY_ID[b.id];
      const left = Math.max(0, (b.readyDay || 0) - state.day);
      const ready = left <= 0;
      rows += '<div class="animal-row">' +
        '<span class="animal-em">' + d.emoji + '</span>' +
        '<div class="animal-main"><div class="animal-t">' + esc(b.name) + ' · ' + esc(d.name) +
        (ready ? ' <span class="pill hot">有产出</span>' : ' <span class="pill">' + left + ' 天后</span>') +
        (a.follower === b.uid ? ' <span class="pill">跟随中</span>' : '') + '</div>' +
        '<div class="animal-bars"><span class="mini-bar">亲密 ' + Math.round(b.bond) + '</span>' + progHTML(b.bond, 100, 'heart') +
        '<span class="mini-bar">心情 ' + Math.round(b.mood) + '</span>' + progHTML(b.mood, 100, 'mood') + '</div>' +
        '<div class="animal-d">' + esc(d.perk || d.desc) + '</div></div>' +
        '<div class="animal-acts">' + btn('aviaryCollect', '收', b.uid, undefined, ready ? 'gold' : 'gray', !ready) +
        btn('aviaryPet', '摸摸', b.uid, undefined, 'gray') +
        btn('aviaryFollow', a.follower === b.uid ? '回舍' : '跟随', b.uid, undefined, a.follower === b.uid ? 'gold' : '') +
        '</div></div>';
    });
    html += card('🪶 鸟', rows);

    let market = '<div class="card-d">每只鸟都有自己的用处。翠鸟帮你钓鱼，雪鸮夜里看得清，天鹅让农产品卖得贵一点。</div>';
    DATA.BIRDS.forEach(d => {
      market += '<div class="craft-row"><span class="craft-em">' + d.emoji + '</span>' +
        '<div class="craft-main"><div class="craft-t">' + esc(d.name) + '</div>' +
        '<div class="craft-d">' + esc(d.perk) + '　产出 ' + DATA.item(d.prod).emoji + DATA.item(d.prod).name + '</div></div>' +
        '<span class="r-price">' + d.cost + '🪙</span>' + btn('aviaryBuy', '买', d.id, undefined, 'gold') + '</div>';
    });
    html += card('🛒 鸟市', market);
    return html;
  },

  forestryHTML(){
    const f = Forestry.ensure();
    const type = this._treeType || 'fir';
    let html = card('🌲 林地 <span class="ct-x">' + f.plots.filter(Boolean).length + '/' + f.plots.length + ' 个位置</span>',
      '<div class="card-d">种树要等，但一棵树能出木材和一味特产。杉木出松脂、枫树出糖浆、白桦出桦皮、竹林出竹材。</div>' +
      '<div class="hz-stats">' + this.statBox(World.inv('wood'), '木材') + this.statBox(World.inv('resin'), '松脂') +
      this.statBox(World.inv('maple_syrup'), '枫糖浆') + this.statBox(World.inv('bamboo'), '竹材') + '</div>' +
      '<div class="hz-actions">' + btn('treeAll', '🪓 全砍', undefined, undefined, 'gold') +
      btn('treeUp', '🪚 扩建', undefined, undefined, 'gray') + '</div>', 'gold');

    let grid = '<div class="tree-grid">';
    f.plots.forEach((p, i) => {
      if (!p){
        grid += '<button class="tree-plot empty" data-act="treePlant" data-id="' + i + '">' +
          '<span class="tree-em">＋</span><span class="tree-meta">种' + esc(DATA.TREES_BY_ID[type] ? DATA.TREES_BY_ID[type].name : '树') + '</span></button>';
      } else {
        const t = DATA.TREES_BY_ID[p.type];
        const ready = Forestry.ready(p);
        grid += '<button class="tree-plot' + (ready ? ' ready' : '') + '" data-act="treeHarvest" data-id="' + i + '">' +
          '<span class="tree-em">' + t.emoji + '</span>' +
          '<span class="tree-meta">' + (ready ? '可砍' : (t.days - (state.day - p.day)) + ' 天') + '</span></button>';
      }
    });
    grid += '</div>';
    let picker = '<div class="tree-shop">';
    DATA.TREES.forEach(t => {
      picker += '<button class="tree-chip' + (type === t.id ? ' on' : '') + '" data-act="treeType" data-id="' + t.id + '">' +
        t.emoji + ' ' + esc(t.name) + ' · ' + t.cost + '🪙 · ' + t.days + '天</button>';
    });
    picker += '</div>';
    html += card('🌱 苗木与地', grid + picker +
      '<div class="card-d">选好树种后点空位种下。砍掉后地会空出来，可以换别的树。</div>');
    return html;
  },

  pondHTML(){
    const ponds = Pond.list();
    let html = card('🐟 鱼塘 <span class="ct-x">' + ponds.filter(p => p.fish).length + '/3 口</span>',
      '<div class="card-d">投 2 条同样的鱼进塘，它们会自己繁殖，也会慢慢长大。起塘时按鱼的尺寸记进图鉴，越大的鱼卖得越贵。</div>' +
      '<div class="hz-stats">' + this.statBox(World.inv('fish_fry'), '鱼苗') + this.statBox(World.inv('pond_pearl'), '塘珠') +
      this.statBox(World.inv('bait_basic') + World.inv('bait_dough'), '饵料') + this.statBox(FishSize.caught(), '鱼种') + '</div>', 'gold');

    ponds.forEach((p, i) => {
      const f = p.fish ? DATA.fishById(p.fish) : null;
      const cap = Pond.cap(i);
      let body = '';
      if (!f){
        body = '<div class="pond-empty">空塘 · 投 2 条同种鱼开始养殖</div>';
      } else {
        const cls = FishSize.classOf(f, p.size);
        body = '<div class="pond-fish">' + f.emoji + ' <b>' + esc(f.name) + '</b> · ' + p.n + '/' + cap + ' 条' +
          ' · ' + p.size + 'cm <span class="pill" style="border-color:' + cls.color + ';color:' + cls.color + '">' + cls.name + '</span></div>' +
          '<div class="pond-bars"><span class="mini-bar">今日投饵</span>' + progHTML(p.feed, 3, 'food') + '</div>' +
          '<div class="pond-d">' + (state.day >= p.nextBreed ? '正在繁殖' : '下次繁殖还有 ' + (p.nextBreed - state.day) + ' 天') +
          '　·　塘里最多 ' + cap + ' 条</div>';
      }
      html += card('🪷 第 ' + (i + 1) + ' 口塘',
        body + '<div class="hz-actions" style="margin-top:5px">' +
        (f ? btn('pondFeed', '撒饵', i, undefined, 'gray') + btn('pondHarvest', '起塘', i, undefined, 'gold')
           : btn('pondStockOpen', '投鱼', i, undefined, 'gold')) +
        btn('pondUp', '扩塘', i, undefined, 'gray') + '</div>', 'pond-card');
    });
    return html;
  },

  craftHTML(){
    let html = card('⚗️ 加工坊',
      '<div class="card-d">把原料变成更值钱的东西。加工技能越高，越容易多出一份。</div>' +
      '<div class="hz-stats">' + this.statBox(World.inv('compost'), '堆肥') +
      this.statBox(World.inv('compost_rich'), '沃土肥') + this.statBox(World.inv('p_plank'), '木板') +
      this.statBox(World.inv('p_yarn'), '毛线') + '</div>' +
      '<div class="hz-actions">' + btn('compostFarm', '🟫 给农场施肥', '0', undefined, 'gray') +
      btn('compostFarm', '✨ 施沃土肥', '1', undefined, 'gray') + '</div>', 'gold');

    const tags = [];
    DATA.CRAFT6.forEach(r => { if (tags.indexOf(r.tag) < 0) tags.push(r.tag); });
    tags.forEach(tag => {
      const list = DATA.CRAFT6.filter(r => r.tag === tag);
      let rows = '';
      list.forEach(r => {
        const can = World.has(r.input);
        rows += '<div class="craft-row">' +
          '<span class="craft-em">' + DATA.item(r.out).emoji + '</span>' +
          '<div class="craft-main"><div class="craft-t">' + esc(r.name) + ' <span class="pill">×' + r.qty + '</span></div>' +
          '<div class="craft-d">' + esc(World.costText(r.input)) + '　→ ' + esc(DATA.item(r.out).name) + '</div></div>' +
          btn('craft6', '做', r.id, undefined, can ? 'gold' : 'gray', !can) + '</div>';
      });
      html += card('📦 ' + tag, rows, 'craft-card');
    });
    return html;
  },

  /* =========================================================
     账房
     ========================================================= */
  ledgerHTML(){
    const sc = this.ledgerScope || 'month';
    const agg = sc === 'total'
      ? Ledger.total()
      : Ledger.monthAgg(Ledger.monthOf(state.day));
    const months = Ledger.monthList(8);
    const maxM = Math.max(1, ...months.map(m => Math.max(m.incTotal, m.expTotal)));

    let html = '<div class="gs-tabs">' +
      '<button class="gs-tab' + (sc === 'month' ? ' on' : '') + '" data-act="ledgerScope" data-id="month">本月</button>' +
      '<button class="gs-tab' + (sc === 'total' ? ' on' : '') + '" data-act="ledgerScope" data-id="total">总账</button>' +
      '</div>';

    const itemQty = Object.keys(agg.items).reduce((s, k) => s + agg.items[k], 0);
    html += card('📒 ' + (sc === 'total' ? '总账' : '第 ' + Ledger.monthOf(state.day) + ' 月') +
      ' <span class="ct-x">' + PlayerName.get() + ' 的账本</span>',
      '<div class="lg-stats">' +
      '<div class="lgs in"><b>+' + agg.incTotal + '</b><span>收入</span></div>' +
      '<div class="lgs out"><b' + (agg.expTotal ? '' : ' class="zero"') + '>' + (agg.expTotal ? '-' + agg.expTotal : '0') + '</b><span>支出</span></div>' +
      '<div class="lgs net ' + (agg.net >= 0 ? 'pos' : 'neg') + '"><b>' + (agg.net >= 0 ? '+' : '') + agg.net + '</b><span>结余</span></div>' +
      '<div class="lgs"><b>' + itemQty + '</b><span>物品件数</span></div>' +
      '</div>' +
      '<div class="card-d">当前金币 <b>' + state.coins + '🪙</b>　·　记账 ' + agg.days + ' 天' +
      (sc === 'month' ? '　·　本月第 ' + (((state.day - 1) % 30) + 1) + ' 天' : '') + '</div>', 'gold');

    // 月度柱状图
    let chart = '<div class="lg-chart">';
    months.forEach(m => {
      const hi = Math.max(2, Math.round(m.incTotal / maxM * 100));
      const he = Math.max(2, Math.round(m.expTotal / maxM * 100));
      chart += '<div class="lg-col"><div class="lg-bars">' +
        '<i class="lg-bar in" style="height:' + hi + '%" title="收入 ' + m.incTotal + '"></i>' +
        '<i class="lg-bar out" style="height:' + he + '%" title="支出 ' + m.expTotal + '"></i>' +
        '</div><span class="lg-m">' + m.month + '月</span></div>';
    });
    chart += '</div><div class="lg-legend"><span><i class="dot in"></i>收入</span><span><i class="dot out"></i>支出</span></div>';
    html += card('📈 最近 8 个月', chart);

    html += this.ledgerCats('收入来源', agg.inc, agg.incTotal, DATA.LEDGER_INC, 'in');
    html += this.ledgerCats('支出去向', agg.exp, agg.expTotal, DATA.LEDGER_EXP, 'out');

    // 物品流水
    const items = Object.keys(agg.items).map(id => ({ id:id, n:agg.items[id], item:DATA.item(id) }))
      .sort((a, b) => b.n - a.n);
    let list = '';
    if (!items.length) list = '<div class="p-empty">这段时间还没有物品入库。</div>';
    items.slice(0, 16).forEach(x => {
      list += '<div class="lg-item"><span class="lg-em">' + x.item.emoji + '</span>' +
        '<span class="lg-name">' + esc(x.item.name) + '</span>' +
        '<span class="lg-qty">×' + x.n + '</span>' +
        '<span class="lg-val">' + (World.priceOf(x.id) * x.n) + '🪙</span></div>';
    });
    html += card('📦 获取物品 <span class="ct-x">' + items.length + ' 种 / ' + itemQty + ' 件</span>', list);

    // 最近几天
    const days = Ledger.dayList().slice(-7).reverse();
    if (days.length){
      let rows = '';
      days.forEach(d => {
        const s = Ledger.day(d); if (!s) return;
        rows += '<div class="lg-day"><b>第 ' + d + ' 天</b>' +
          '<span class="in">+' + s.incTotal + '</span>' +
          '<span class="out">-' + s.expTotal + '</span>' +
          '<span class="net ' + (s.net >= 0 ? 'pos' : 'neg') + '">' + (s.net >= 0 ? '+' : '') + s.net + '</span></div>';
      });
      html += card('🗓️ 最近 7 天', rows);
    }

    html += card('🧮 这个账怎么算的',
      '<div class="card-d">每一笔收支都按「操作前后金币差」记；万一有零钱没归类，就落到「其他」。' +
      '所以每天的「收入 − 支出」永远等于当天金币的实际变化，不会出现账对不上的情况。<br>' +
      '「月」按 30 个游戏日算，方便看阶段经营；「总账」从第一天记到现在。</div>', 'dark');
    return html;
  },

  ledgerCats(title, obj, total, names, cls){
    const keys = Object.keys(obj || {}).sort((a, b) => obj[b] - obj[a]);
    let rows = '';
    if (!keys.length) rows = '<div class="p-empty">这一栏还是空的</div>';
    keys.slice(0, 10).forEach(k => {
      const v = obj[k];
      const pct = total > 0 ? Math.round(v / total * 100) : 0;
      rows += '<div class="lg-cat"><div class="lg-cat-t"><span>' + esc(names[k] || k) + '</span>' +
        '<b>' + v + '🪙 · ' + pct + '%</b></div>' +
        '<div class="lg-cat-bar ' + cls + '" style="width:' + Math.max(2, pct) + '%"></div></div>';
    });
    return card((cls === 'in' ? '💰 ' : '💸 ') + title + ' <span class="ct-x">' + (total || 0) + '🪙</span>', rows);
  },

  /* =========================================================
     深聊
     ========================================================= */
  openTalk(id){
    const def = DATA.npcById(id); if (!def) return;
    const s = Talk.state(id);
    const hearts = Talk.hearts(id), max = Talk.maxHearts(id);
    let html = '<div class="detail-hero"><div class="dh-em">' + def.emoji + '</div>' +
      '<div class="dh-t">' + esc(def.name) + ' · ' + esc(def.role || def.place || '') + '</div>' +
      '<div class="dh-d">' + '♥'.repeat(hearts) + '♡'.repeat(Math.max(0, max - hearts)) +
      '　·　聊过 ' + (s.count || 0) + ' 次</div></div>';
    html += '<div class="talk-ctx">' + esc(Talk.timeLine() + '，' + Talk.weatherLine() + '。' +
      (def.map ? '这里是' + DATA.mapById(def.map).name + '。' : '')) + '</div>';
    const topics = Talk.topics(id);
    topics.forEach(t => {
      const used = Talk.used(id, t.id);
      html += '<button class="talk-topic' + (used ? ' used' : '') + (t.ok ? '' : ' locked') + '"' +
        ' data-act="talkTopic" data-id="' + id + '" data-id2="' + t.id + '"' + ((used || !t.ok) ? ' disabled' : '') + '>' +
        '<span class="tt-em">' + t.emoji + '</span>' +
        '<span class="tt-main"><b>' + t.name + '</b><span>' + esc(used ? '今天聊过了' : t.tip) + '</span></span></button>';
    });
    if (s.memory && s.memory.length){
      html += '<div class="card-sep"></div><div class="card-d">他/她记得：</div>' +
        s.memory.slice(0, 3).map(m => '<div class="diary">· 第 ' + m.day + ' 天，你说「' + esc(m.a) + '」</div>').join('');
    }
    html += '<div class="card-d" style="margin-top:6px">每天每个话题只能聊一次。说心事需要 2♥，回答会真的影响关系。</div>';
    UI.openPicker('💬 和' + def.name + '说说话', html);
  },

  openTalkResult(id, topic){
    const r = Talk.say(id, topic); if (!r) return;
    let html = '<div class="detail-hero"><div class="dh-em">' + r.def.emoji + '</div>' +
      '<div class="dh-t">' + esc(r.def.name) + '</div><div class="dh-d">' + esc(topic === 'heart' ? '说心事' : topic === 'gossip' ? '打听' : '聊家常') + '</div></div>';
    r.lines.forEach((l, i) => {
      html += '<div class="story-line"><span class="sl-em">' + (i === 0 ? '📜' : r.def.emoji) + '</span>' +
        '<div><span class="sl-who">' + esc(i === 0 ? '旁白' : r.def.name) + '</span>' +
        '<span class="sl-txt">' + esc(l) + '</span></div></div>';
    });
    if (r.gained) html += '<div class="story-goal">好感 +' + r.gained + '♥　·　现在 ' + Talk.hearts(id) + '♥</div>';
    if (r.ask){
      html += '<div class="card-sep"></div><div class="talk-q">' + esc(r.ask.q) + '</div>';
      r.ask.opts.forEach((o, i) => {
        html += '<button class="btn-m" data-act="talkAnswer" data-id="' + id + '" data-id2="' + i + '">' + esc(o.t) + '</button>';
      });
    } else {
      html += '<button class="btn-m gold" data-act="talkBack" data-id="' + id + '">再说一句</button>';
    }
    UI.openPicker('💬 ' + r.def.name, html);
  },

  answerTalk(id, idx){
    const def = DATA.npcById(id);
    const o = Talk.answer(id, idx);
    if (!o) return;
    UI.openPicker('💬 ' + def.name + ' 的回答',
      '<div class="story-line"><span class="sl-em">' + def.emoji + '</span>' +
      '<div><span class="sl-who">' + esc(def.name) + '</span><span class="sl-txt">' + esc(PlayerName.fill(o.reply)) + '</span></div></div>' +
      (o.d ? '<div class="story-goal">好感 ' + (o.d > 0 ? '+' : '') + o.d + '♥</div>' : '') +
      '<button class="btn-m gold" data-act="talkBack" data-id="' + id + '">再聊两句</button>');
  },

  /* =========================================================
     NPC 个人事件
     ========================================================= */
  openNpcEvent(id){
    const def = DATA.npcById(id); if (!def || !def.event) return;
    const e = def.event;
    let html = '<div class="detail-hero"><div class="dh-em">' + def.emoji + '</div>' +
      '<div class="dh-t">' + esc(def.name) + ' · ' + esc(e.title) + '</div>' +
      '<div class="dh-d">' + '♥'.repeat(e.h) + ' 解锁的个人事件</div></div>';
    e.lines.forEach(l => {
      html += '<div class="story-line"><span class="sl-em">📜</span>' +
        '<div><span class="sl-who">旁白</span><span class="sl-txt">' + esc(PlayerName.fill(l)) + '</span></div></div>';
    });
    html += '<div class="card-sep"></div>';
    e.choices.forEach((c, i) => {
      html += '<button class="btn-m" data-act="npcEventPick" data-id="' + id + '" data-id2="' + i + '">' + esc(c.t) + '</button>';
    });
    UI.openPicker('💛 个人事件', html);
  },

  pickNpcEvent(id, idx){
    const def = DATA.npcById(id); if (!def || !def.event) return;
    const c = def.event.choices[idx]; if (!c) return;
    const w = World.w();
    if (!w.npcEventSeen) w.npcEventSeen = {};
    w.npcEventSeen[id] = true;
    const rec = World.npc(id);
    rec.hearts = Math.min(5, (rec.hearts || 0) + (c.d || 0));
    rec.mem = rec.mem || [];
    rec.mem.unshift({ day:state.day, text:def.event.title });
    Sound.play('story');
    World.refresh();
    UI.openPicker('💛 ' + def.name,
      '<div class="story-line"><span class="sl-em">' + def.emoji + '</span>' +
      '<div><span class="sl-who">' + esc(def.name) + '</span><span class="sl-txt">' + esc(PlayerName.fill(c.reply)) + '</span></div></div>' +
      '<div class="story-goal">好感 ' + (c.d > 0 ? '+' : '') + (c.d || 0) + '♥　·　现在 ' + rec.hearts + '♥</div>' +
      '<button class="btn-m gold" data-act="reventClose">收好这一刻</button>');
  },

  /* =========================================================
     随机事件
     ========================================================= */
  showPendingEvent(){
    const w = World.w();
    if (!w.pendingEvent) return;
    const e = RandomEvent.def(w.pendingEvent.id);
    if (!e) { w.pendingEvent = null; return; }
    let html = '<div class="ev-hero">📰</div>' +
      '<div class="ev-title">' + esc(e.title) + '</div>' +
      '<div class="ev-text">' + esc(PlayerName.fill(e.text)) + '</div>';
    e.choices.forEach((c, i) => {
      html += '<button class="ev-choice" data-act="revent" data-id="' + e.id + '" data-id2="' + i + '">' +
        esc(PlayerName.fill(c.t)) + '</button>';
    });
    UI.openPicker('📰 今天有件事', html);
  },

  chooseEvent(id, idx){
    const r = RandomEvent.choose(id, idx);
    if (!r) return;
    let html = '<div class="ev-hero">' + (r.def.emoji || '📰') + '</div>' +
      '<div class="ev-title">' + esc(r.def.title) + '</div>' +
      '<div class="ev-text">' + esc(r.text) + '</div>';
    if (r.msgs.length) html += '<div class="ev-msgs">' + r.msgs.map(m => '<span class="pill">' + esc(m) + '</span>').join('') + '</div>';
    html += '<button class="btn-m gold" data-act="reventClose">就这样</button>';
    UI.openPicker('📰 结果', html);
  },

  /* =========================================================
     地图主线交任务
     ========================================================= */
  openQuestStory(map, q){
    const m = DATA.mapById(map);
    let html = '<div class="ev-hero">📜</div>' +
      '<div class="ev-title">' + esc(q.title) + '</div>';
    (q.story || []).forEach(l => {
      html += '<div class="story-line"><span class="sl-em">📜</span>' +
        '<div><span class="sl-who">旁白</span><span class="sl-txt">' + esc(PlayerName.fill(l)) + '</span></div></div>';
    });
    const r = q.reward || {};
    html += '<div class="story-goal">奖励：+' + (r.coins || 0) + '🪙 · +' + (r.exp || 0) + ' 经验' +
      (r.items ? ' · ' + World.costText(r.items) : '') + '</div>';
    if (MapQuests.idx(map) >= MapQuests.list(map).length){
      html += '<div class="story-goal">🗺️ ' + esc(m.name) + ' 三章走完 · ' + esc(m.perk.name) + ' 生效</div>';
    }
    html += '<button class="btn-m gold" data-act="reventClose">收好这段</button>';
    UI.openPicker('📜 ' + m.name, html);
  },

  /* =========================================================
     伴侣同行
     ========================================================= */
  showDate(r){
    let html = '<div class="ev-hero">💞</div>' +
      '<div class="ev-title">' + esc(r.def.name) + ' · ' + esc(r.date.title) + '</div>';
    r.lines.forEach(l => {
      html += '<div class="story-line"><span class="sl-em">' + (DATA.ROMANCE.find(x => x.id === World.w().partner) || {}).emoji + '</span>' +
        '<div><span class="sl-who">' + esc(PlayerName.partnerName()) + '</span><span class="sl-txt">' + esc(l) + '</span></div></div>';
    });
    if (r.third){
      html += '<div class="story-line"><span class="sl-em">📜</span>' +
        '<div><span class="sl-who">旁白</span><span class="sl-txt">' + esc(r.third) + '</span></div></div>';
    }
    html += '<div class="story-goal">亲密度 +5 · 好感 +2♥ · 带回 ' + DATA.item(r.date.item).emoji + DATA.item(r.date.item).name + '</div>' +
      '<button class="btn-m gold" data-act="reventClose">牵着手回去</button>';
    UI.openPicker('💞 两个人的' + r.def.name, html);
  },

  /* =========================================================
     鱼尺寸图鉴 / 邻里 / 名字
     ========================================================= */
  afterRender(){
    const w = World.w();
    const body = $('sceneBody');
    if (!body) return;
    body.classList.toggle('is-ledger', w.scene === 'ledger');
    body.classList.toggle('is-map7', !!(MapSys && MapSys.isMap(w.scene)));
    body.classList.toggle('is-village', w.scene === 'villagehome');
    if (w.scene === 'fishing' && !body.querySelector('[data-extra="fishdex"]')){
      const d = document.createElement('div');
      d.setAttribute('data-extra', 'fishdex');
      d.innerHTML = this.fishDexHTML();
      body.appendChild(d);
    }
    if (w.scene === 'social' && !body.querySelector('[data-extra="neighbors"]')){
      const d = document.createElement('div');
      d.setAttribute('data-extra', 'neighbors');
      d.innerHTML = this.neighborHTML();
      body.appendChild(d);
    }
  },

  fishDexHTML(){
    const w = World.w();
    const all = DATA.FISH.slice().sort((a, b) => a.size[1] - b.size[1]);
    const biggest = FishSize.biggest();
    let rows = '<div class="fdx-legend">尺寸分级：' +
      FishSize.classes.map(c => '<span style="color:' + c.color + '">' + c.name + '</span>').join(' · ') +
      '（按该鱼种最大体长的比例）<br>' +
      (biggest ? '目前最大的纪录：' + biggest.fish.emoji + esc(biggest.fish.name) + ' ' + biggest.size + 'cm' : '还没有任何尺寸纪录') +
      '　·　鱼种的最大纪录会提高这种鱼的售价</div>';
    all.forEach(f => {
      const rec = w.fish[f.id];
      const size = rec ? (rec.best && rec.best.size ? rec.best.size : rec.maxSize) : 0;
      const cls = size ? FishSize.classOf(f, size) : null;
      const spot = DATA.FISHING_SPOTS.find(s => f.spots.indexOf(s.id) >= 0);
      rows += '<div class="fdx-row' + (rec ? '' : ' none') + '">' +
        '<span class="fdx-em">' + f.emoji + '</span>' +
        '<div class="fdx-main"><div class="fdx-t">' + esc(f.name) +
        (f.legend ? ' <span class="pill rare">传说</span>' : '') + '</div>' +
        '<div class="fdx-d">' + esc(spot ? spot.name : '') + ' · 体长 ' + f.size[0] + '–' + f.size[1] + 'cm</div></div>' +
        '<div class="fdx-size">' + (size ? size + '<small>cm</small>' : '—') +
        (cls ? '<span style="color:' + cls.color + '">' + cls.name + '</span>' : '<span class="dim">未记录</span>') + '</div>' +
        '</div>';
    });
    return card('📏 鱼类尺寸图鉴 <span class="ct-x">' + FishSize.caught() + '/' + DATA.FISH.length + ' 种</span>', rows, 'fishdex');
  },

  neighborHTML(){
    let rows = '<div class="card-d">找谁说说话。深聊会记得你上次的回答，也会看天气、季节和你现在在哪儿。</div>';
    DATA.NPCS.forEach(n => {
      const h = Talk.hearts(n.id);
      rows += '<div class="row"><span class="r-em">' + n.emoji + '</span>' +
        '<div class="r-main"><div class="r-t">' + esc(n.name) + ' <span class="pill">' + '♥'.repeat(h) + '♡'.repeat(Math.max(0, 5 - h)) + '</span></div>' +
        '<div class="r-d">' + esc(n.role) + (n.map ? ' · ' + esc(DATA.mapById(n.map).name) : ' · 小镇') + '</div></div>' +
        btn('deepTalk', '💬 交心', n.id, undefined, 'gold') + '</div>';
    });
    DATA.ROMANCE.forEach(d => {
      const h = Romance.rec(d.id).hearts;
      rows += '<div class="row"><span class="r-em">' + d.emoji + '</span>' +
        '<div class="r-main"><div class="r-t">' + esc(d.name) + ' <span class="pill">' + '♥'.repeat(h) + '</span></div>' +
        '<div class="r-d">' + esc(d.role) + ' · 可攻略</div></div>' +
        btn('deepTalk', '💬 交心', d.id, undefined, 'gold') + '</div>';
    });
    return card('👥 和谁说说话 <span class="ct-x">' + (DATA.NPCS.length + DATA.ROMANCE.length) + ' 位</span>', rows);
  },

  bindName(){
    const btnEl = $('btnName');
    if (btnEl) btnEl.addEventListener('click', (e) => { e.preventDefault(); this.openName(); });
    const chip = $('playerName');
    if (chip) chip.addEventListener('click', (e) => { e.preventDefault(); this.openName(); });
    this.updateNameChip();
  },

  updateNameChip(){
    const el = $('playerName');
    if (el) el.textContent = '👤 ' + PlayerName.get();
    const btnEl = $('btnName');
    if (btnEl) btnEl.textContent = PlayerName.get();
  },

  openName(){
    const name = PlayerName.get();
    const html = '<div class="card-d">取一个 1–8 个字的名字。镇上的人、地图上的新邻居、随机事件和信里都会这样叫你。</div>' +
      '<input class="name-input" id="nameInput" maxlength="8" value="' + esc(name) + '" />' +
      '<div class="name-row"><button class="btn-m gold" data-act="nameSave">就叫这个</button>' +
      '<button class="btn-m" data-act="reventClose">再想想</button></div>' +
      '<div class="card-d">当前：' + esc(name) + '　·　第 ' + (World.w().nameSetDay || state.day) + ' 天改的名字</div>';
    UI.openPicker('👤 你的名字', html);
    setTimeout(() => {
      const inp = $('nameInput');
      if (inp){ inp.focus(); inp.select(); }
    }, 60);
  },

  saveName(){
    const inp = $('nameInput');
    if (!inp) return;
    if (PlayerName.set(inp.value)){ hideSheets(); this.updateNameChip(); this.refresh(); }
  },

  /* =========================================================
     鱼塘投鱼 / 跟随的鸟
     ========================================================= */
  openPondStock(i){
    const list = World.invList().filter(x => x.item.kind === 'fish' && x.n >= 2);
    let html = '<div class="card-d">投 2 条同种鱼进塘。鱼会自己繁殖，塘越大养得越多。</div>';
    if (!list.length) html += '<div class="p-empty">背包里没有成对的鱼。先去钓场钓两条。</div>';
    list.forEach(x => {
      html += '<div class="p-row"><span class="p-em">' + x.item.emoji + '</span>' +
        '<div class="p-main"><div class="p-t">' + esc(x.item.name) + ' ×' + x.n + '</div>' +
        '<div class="p-d">体长上限 ' + (DATA.fishById(x.id) ? DATA.fishById(x.id).size[1] : '?') + 'cm</div></div>' +
        btn('pondStockPick', '投 2 条', x.id, i, 'gold') + '</div>';
    });
    UI.openPicker('🐟 投鱼进第 ' + (i + 1) + ' 口塘', html);
  },

  buildBird(){
    const farm = $('farm');
    if (!farm || $('birdCompanion')) return;
    const el = document.createElement('div');
    el.id = 'birdCompanion';
    el.className = 'hidden';
    el.innerHTML = '<div class="bird-body" id="birdBody">🪶</div>';
    farm.appendChild(el);
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      Sound.play('click');
      this.hsub = 'aviary';
      World.w().scene = 'grange';
      UI._resetScroll = true;
      UI.renderWorld(true);
    });
  },

  updateBird(){
    const el = $('birdCompanion');
    if (!el || typeof state === 'undefined' || !state || !state.world) return;
    const b = Aviary.follower();
    if (!b){ el.classList.add('hidden'); return; }
    const d = DATA.BIRDS_BY_ID[b.id];
    el.classList.remove('hidden');
    const body = $('birdBody');
    if (body) body.textContent = d.emoji;
    el.title = b.name + ' · 亲密度 ' + Math.round(b.bond) + ' · 点它去禽舍';
    if (!el.dataset.pos){
      el.dataset.pos = '1';
      el.style.left = (58 + Math.random() * 24) + '%';
      el.style.top = (16 + Math.random() * 12) + '%';
    }
  }
};

UI5.init();
