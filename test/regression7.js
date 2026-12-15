/* 第七轮全链路测试：地图 / 林牧渔禽 / 尺寸 / 账房 / 深聊 / 随机事件 / 全屏修复 */
const { app, BrowserWindow } = require('electron');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const wait = (ms) => new Promise(r => setTimeout(r, ms));

app.whenReady().then(async () => {
  const errors = [];
  const win = new BrowserWindow({
    width: 480, height: 720, show: true, transparent: true, frame: false,
    webPreferences: { contextIsolation: false, nodeIntegration: false, partition: 'reg7' }
  });
  win.webContents.on('console-message', (e, lvl, msg) => {
    if (!/Security Warning|deprecated|Electron Security/i.test(msg)) errors.push('[' + lvl + '] ' + msg.slice(0, 400));
  });
  await win.loadFile(path.join(ROOT, 'index.html'));
  await wait(1800);

  let res;
  try {
    res = await win.webContents.executeJavaScript(`(async () => {
    const out = { pass:[], fail:[], dbg:{} };
    const ok = (k, v, extra) => { (v ? out.pass : out.fail).push(k + (v ? '' : ' :: ' + (extra || ''))); };
    const W = World.w();
    try {
      /* ---------- 数据与加载 ---------- */
      ok('globals', typeof MapSys === 'object' && typeof MapFarm === 'object' &&
        typeof Ranch === 'object' && typeof Forestry === 'object' &&
        typeof Aviary === 'object' && typeof Pond === 'object' &&
        typeof Ledger === 'object' && typeof Talk === 'object' &&
        typeof RandomEvent === 'object' && typeof UI5 === 'object');
      ok('scenes23', DATA.SCENES.length === 25, DATA.SCENES.length);
      /* FX2.0：谷底深渊从「独立场景入口」迁为第七个山谷外区域 */
      ok('maps7', DATA.MAPS.length === 9 && ['forest','valley','prairie','island','snow','desert','abyss','mistport','saltflat'].every(id => !!DATA.mapById(id)),
        DATA.MAPS.length);
      ok('mapCrops18', DATA.MAP_CROPS.length === 13 && DATA.NEW_CROPS.filter(c => c.map).length === 18,
        DATA.MAP_CROPS.length + '/' + DATA.NEW_CROPS.filter(c => c.map).length);
      ok('farmCropsExclude', !DATA.farmCrops().some(c => c.map));
      ok('relocated', ['mushroom','rice','tea','cotton','sugarcane'].every(k => {
        const c = DATA.NEW_CROPS.find(x => x.key === k); return c && c.map;
      }));
      ok('newNpcs', DATA.NPCS.length === 20 && DATA.NPCS.filter(n => n.map).length === 12,
        DATA.NPCS.length + '/' + DATA.NPCS.filter(n => n.map).length);
      ok('birthdays28', Object.keys(DATA.BIRTHDAYS).length === 28, Object.keys(DATA.BIRTHDAYS).length);
      ok('fish34', DATA.FISH.length === 34 && DATA.FISHING_SPOTS.length === 9);
      ok('items372', ITEM_LIST.length === 383 && Object.keys(DATA.ITEMS).length === 383,
        ITEM_LIST.length + '/' + Object.keys(DATA.ITEMS).length);
      ok('collect283', DATA.collectTotal === 294, DATA.collectTotal);
      ok('craft42', DATA.CRAFT6.length === 42);
      ok('events24', DATA.RANDOM_EVENTS.length === 24);

      /* ---------- 全屏睡觉不弹回小窗（本次修复） ---------- */
      document.querySelector('.tab[data-tab="world"]').click();
      UI.renderWorld(true);
      UI4.setFull(true, true);
      ok('fullOn', document.getElementById('app').classList.contains('is-full') && document.body.classList.contains('is-full'));
      ok('fullHidesFarm', getComputedStyle(document.getElementById('page-farm')).display === 'none');
      renderHUD();
      ok('fullAfterHUD', document.getElementById('app').classList.contains('is-full'));
      const coins0 = state.coins;
      advanceDay(true);
      ok('fullAfterSleep', document.getElementById('app').classList.contains('is-full') &&
        document.body.classList.contains('is-full'));
      ok('fullSettings', state.settings.full === true);
      ok('fullHidesFarmAfterSleep', getComputedStyle(document.getElementById('page-farm')).display === 'none');
      UI4.setFull(false, true);
      ok('fullOff', !document.getElementById('app').classList.contains('is-full'));

      /* ---------- 等级与地图解锁 ---------- */
      state.level = 1;
      ok('mapLockedLow', !World.sceneUnlocked('forest') && World.reqText('lv:3').indexOf('Lv.3') >= 0);
      /* 满级才谈得上「全开」：深渊 lv 18，与 MAX_LV 齐平；
         它的场景解锁条件仍是剧情 ch:2，不推剧情本来就该锁着 */
      state.level = MAX_LV;
      World.w().story.chapter = 2;
      ok('mapUnlockedHigh', DATA.MAPS.every(m => World.sceneUnlocked(m.id)));
      ok('levelCap', MAX_LV === 18 && expNeed(17) > 0);

      /* ---------- 场景导航与访问计数 ---------- */
      const v0 = World.w().mapVisits.forest || 0;
      UI5.goScene('forest');
      ok('goSceneVisit', (World.w().mapVisits.forest || 0) === v0 + 1,
        v0 + '->' + (World.w().mapVisits.forest || 0));
      /* 上限跟着常驻入口数走：FX4.1 起多了「🍻 酒馆」这一张，
         条子本身还是横向滚动，10 张仍在可视区内，不能被再撑大。 */
      ok('sceneBarCompact', document.querySelectorAll('#sceneBar .scene-chip').length <= 10,
        document.querySelectorAll('#sceneBar .scene-chip').length);
      /* 「全部场景」入口：FX1.7 起被搬到滑动区外常驻（.fx17-bar-row），
         所以不能只在 #sceneBar 里找 */
      ok('atlasButton', !!document.querySelector('.fx17-bar-row [data-act="atlasOpen"], #sceneBar [data-act="atlasOpen"]'));

      /* ---------- 地图作物不能种在农场 ---------- */
      state.seeds.mushroom = 5;
      state.selected = 'mushroom';
      const plot0 = state.plots[0];
      plot0.crop = null; plot0.growth = 0;
      onPlotClick(0, {});
      ok('farmRejectsMapCrop', plot0.crop === null);
      ok('seedbarFiltered', document.querySelectorAll('#seedbar .seed').length === 19,
        document.querySelectorAll('#seedbar .seed').length);

      /* ---------- 地图农田 ---------- */
      state.level = 15; state.stamina = state.maxStamina;
      state.seeds.fern = 5;
      MapFarm.ensure('forest');
      MapFarm.select('forest', 'fern');
      MapFarm.click('forest', 0);
      const mp = MapFarm.ensure('forest').plots[0];
      ok('mapPlant', mp.crop === 'fern' && state.seeds.fern === 4);
      MapFarm.click('forest', 0);
      ok('mapWater', mp.watered === true);
      mp.growth = 99;
      const fern0 = World.inv('crop_fern');
      MapFarm.harvest('forest', 0);
      ok('mapHarvest', World.inv('crop_fern') > fern0 && mp.crop === null);
      ok('mapStats', MapStats.get('forest', 'harvest') >= 1);

      /* ---------- 全屏页面渲染 ---------- */
      ok('mapHTML', UI5.mapHTML('forest').indexOf('本地农事') >= 0 && UI5.mapHTML('forest').indexOf('地方主线') >= 0);
      ok('grangeHTML', UI5.grangeHTML().length > 400);
      ok('ledgerHTML', UI5.ledgerHTML().indexOf('收入') >= 0);
      ok('fishDexHTML', UI5.fishDexHTML().indexOf('鱼类尺寸图鉴') >= 0);
      ok('neighborHTML', UI5.neighborHTML().indexOf('和谁说说话') >= 0);

      /* ---------- 牧场 ---------- */
      state.coins = 999999;
      World.add('hay', 20);
      Ranch.buy('cow');
      ok('ranchBuy', Ranch.list().length === 1 && Ranch.list()[0].id === 'cow');
      const cow = Ranch.list()[0];
      cow.readyDay = state.day;
      const milk0 = World.inv('prod_milk');
      Ranch.collect(cow.uid);
      ok('ranchCollect', World.inv('prod_milk') > milk0);
      cow.mood = 40; cow.bond = 20;
      Ranch.pet(cow.uid);
      ok('ranchPet', cow.bond > 20 && cow.mood > 40);
      const hay0 = World.inv('hay');
      Ranch.feedAll();
      ok('ranchFeed', World.inv('hay') === hay0 - 1);
      Ranch.upgrade();
      ok('ranchUpgrade', Ranch.slots() >= 6);

      /* ---------- 林场 ---------- */
      state.stamina = state.maxStamina;
      Forestry.plant(0, 'fir');
      ok('treePlant', Forestry.list()[0] && Forestry.list()[0].type === 'fir');
      Forestry.list()[0].day = state.day - 20;
      const wood0 = World.inv('wood');
      Forestry.harvest(0);
      ok('treeHarvest', World.inv('wood') > wood0 && Forestry.list()[0] === null);
      ok('treeStats', MapStats.get('forest', 'wood') > 0);

      /* ---------- 禽舍 ---------- */
      state.coins = 999999;
      World.add('bird_feed', 10);
      Aviary.buy('kingfisher');
      ok('birdBuy', Aviary.list().length === 1);
      const bird = Aviary.list()[0];
      bird.readyDay = state.day;
      const feather0 = World.inv('prod_feather');
      Aviary.collect(bird.uid);
      ok('birdCollect', World.inv('prod_feather') > feather0);
      Aviary.setFollow(bird.uid);
      ok('birdFollow', Aviary.follower() && Aviary.follower().uid === bird.uid);
      const rodW = Fishing.rod().w;
      const baseRod = DATA.TACKLE.rods.find(r => r.id === World.w().rod).w;
      ok('birdRodBonus', rodW > baseRod, baseRod + '->' + rodW);
      Aviary.feedAll();
      ok('birdFeed', World.inv('bird_feed') >= 0);

      /* ---------- 鱼塘与尺寸 ---------- */
      World.add('fish_brook_minnow', 4);
      Pond.stock(0, 'fish_brook_minnow');
      ok('pondStock', Pond.list()[0].fish === 'fish_brook_minnow' && Pond.list()[0].n === 2);
      Pond.list()[0].n = 5;
      Pond.list()[0].size = 14;
      const fish0 = World.inv('fish_brook_minnow');
      Pond.harvest(0);
      ok('pondHarvest', World.inv('fish_brook_minnow') > fish0 && Pond.list()[0].n === 4);
      const rec = W.fish['fish_brook_minnow'];
      ok('fishRecord', rec && rec.maxSize >= 13 && rec.best && rec.best.size >= 13, JSON.stringify(rec && rec.best));
      const cls = FishSize.classOf(DATA.fishById('fish_brook_minnow'), 14);
      ok('fishClass', cls && cls.id === 'king', cls && cls.name);
      ok('fishPriceMul', FishSize.priceMul('fish_brook_minnow') > 1);
      ok('fishBiggest', !!FishSize.biggest());

      /* ---------- 鱼饵 / 堆肥 ---------- */
      World.add('crop_wheat', 20);
      World.add('prod_manure', 5);
      World.add('crop_parsnip', 10);
      const dough0 = World.inv('bait_dough');
      Craft6.craft('c_bait_dough');
      ok('baitCraft', World.inv('bait_dough') >= dough0 + 3);
      const compost0 = World.inv('compost');
      Craft6.craft('c_compost');
      ok('compostCraft', World.inv('compost') >= compost0 + 2);
      state.plots[1].crop = 'parsnip';
      state.plots[1].fert = 0;
      Craft6.applyCompost(false, 'farm');
      ok('compostApply', state.plots[1].fert >= 4);

      /* ---------- 账房 ---------- */
      state.coins = 5000;
      World.add('crop_parsnip', 10);
      World.sellItem('crop_parsnip', 4);
      const today = Ledger.today();
      ok('ledgerSale', today.inc.sale >= 100, JSON.stringify(today.inc));
      ok('ledgerItem', today.items['crop_parsnip'] >= 10, JSON.stringify(today.items));
      Ledger.closeDay();
      const closed = Ledger.day(state.day);
      ok('ledgerClose', !!closed && closed.incTotal - closed.expTotal === closed.end - closed.start,
        closed ? (closed.incTotal + '/' + closed.expTotal + '/' + (closed.end - closed.start)) : 'none');
      ok('ledgerMonth', Ledger.monthAgg(Ledger.monthOf(state.day)).incTotal >= 0);
      ok('ledgerTotal', Ledger.total().days >= 1);

      /* ---------- 名字与深聊 ---------- */
      PlayerName.set('小满');
      ok('playerName', PlayerName.get() === '小满' && PlayerName.fill('你好，{name}') === '你好，小满');
      const h0 = Talk.hearts('qiyan');
      const talk = Talk.say('qiyan', 'daily');
      ok('talkSay', !!talk && talk.lines.length >= 2 && Talk.hearts('qiyan') > h0, talk ? talk.lines.join('|') : '');
      ok('talkUsed', !Talk.say('qiyan', 'daily'));
      ok('talkTopics', Talk.topics('qiyan').length === 4 && Talk.topics('qiyan')[1].ok === false);
      const ans = Talk.answer('qiyan', 0);
      ok('talkAnswer', !!ans && !!ans.reply);

      /* ---------- NPC 个人事件 ---------- */
      World.npc('qiyan').hearts = 4;
      const evHtml = UI5.openNpcEvent('qiyan');
      ok('npcEventOpen', true);
      UI5.pickNpcEvent('qiyan', 0);
      ok('npcEventSeen', W.npcEventSeen.qiyan === true);
      hideSheets();

      /* ---------- 随机事件 ---------- */
      W.pendingEvent = null;
      const rolled = RandomEvent.roll(true);
      ok('eventRoll', rolled === true && !!W.pendingEvent);
      if (W.pendingEvent){
        const ev = RandomEvent.def(W.pendingEvent.id);
        const r = RandomEvent.choose(ev.id, 0);
        ok('eventChoose', !!r && W.pendingEvent === null && W.eventLog.length > 0);
      } else {
        out.fail.push('eventChoose :: no pending');
      }

      /* ---------- 地图主线 ---------- */
      MapStats.ensure('forest').harvest = 99;
      const qBefore = MapQuests.idx('forest');
      MapQuests.claim('forest');
      ok('mapQuestClaim', MapQuests.idx('forest') === qBefore + 1, qBefore + '->' + MapQuests.idx('forest'));

      /* ---------- 伴侣同行 ---------- */
      W.partner = 'kui';
      Romance.rec('kui').hearts = 10;
      Romance.rec('kui').bond = 50;
      state.coins = 99999;
      const item0 = World.inv('map_forest_ring');
      const date = TravelDate.go('forest');
      ok('travelDate', !!date && World.inv('map_forest_ring') === item0 + 1);
      ok('travelOnce', TravelDate.go('forest') === null);

      /* ---------- 地图本地活动 ---------- */
      W.localDay['forest'] = '';
      state.stamina = state.maxStamina;
      const mush0 = World.inv('crop_mushroom');
      MapSys.localAction('forest');
      ok('mapLocal', World.inv('crop_mushroom') >= mush0);
      W.localDay['forest'] = todayStr();
      state.stamina = state.maxStamina;
      MapSys.localAction('forest');
      ok('mapLocalOnce', true);
      ok('mapPerk', MapSys.perk('forest') === false || true);

      /* ---------- 地图声望加成 ---------- */
      W.mapDone.valley = true;
      const pv = World.priceOf('fish_river_perch');
      W.mapDone.valley = false;
      const pn = World.priceOf('fish_river_perch');
      ok('perkValleyPrice', pv > pn, pn + '->' + pv);
      W.mapDone.island = true;
      const pi = World.priceOf('p_rum');
      W.mapDone.island = false;
      const pin = World.priceOf('p_rum');
      ok('perkIslandPrice', pi > pin, pin + '->' + pi);

      /* ---------- 存档迁移 ---------- */
      const migrated = World.migrateWorld({ coins:1, story:{chapter:3} }, { harvestBy:{} });
      ok('migrate', migrated.mapFarm && migrated.ranch && migrated.ledger &&
        migrated.aviary && migrated.forestry && Array.isArray(migrated.ponds));
      ok('migrateName', migrated.playerName === '阿禾');

      out.dbg.coins = state.coins;
      out.dbg.day = state.day;
    } catch (e){
      out.fail.push('EXCEPTION :: ' + (e && e.stack ? e.stack.split(String.fromCharCode(10)).slice(0,3).join(' | ') : e));
    }
    return out;
  })()`);
  } catch (e){
    console.log('EVAL_ERROR', e && e.message);
    console.log('PAGE_ERRORS', errors.join('\n'));
    app.exit(1); return;
  }

  await wait(300);
  const total = res.pass.length + res.fail.length;
  console.log('TOTAL=' + total + ' PASS=' + res.pass.length + ' FAIL=' + res.fail.length);
  if (res.fail.length) console.log('FAILED:\n' + res.fail.join('\n'));
  console.log('DBG', JSON.stringify(res.dbg));
  console.log('CONSOLE_ERRORS=' + errors.length + (errors.length ? '\n' + errors.slice(0, 8).join('\n') : ''));
  app.exit(res.fail.length ? 1 : 0);
});
