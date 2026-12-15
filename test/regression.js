/* 第五轮全链路测试：性能 / 节气天气 / 加工 / 饮食 / 商店 / 赌场 / 存档 / 截图 */
const { app, BrowserWindow } = require('electron');
const path = require('path');
const fs = require('fs');
const ROOT = path.join(__dirname, '..');   // 项目根目录（index.html 所在）
const OUT = __dirname;

app.whenReady().then(async () => {
  const errors = [];
  const win = new BrowserWindow({
    width: 480, height: 720, show: true, transparent: true, frame: false,
    webPreferences: { contextIsolation: false, nodeIntegration: false }
  });
  win.webContents.on('console-message', (e, lvl, msg) => {
    if (lvl >= 2 && !/Security Warning|deprecated/i.test(msg)) errors.push(msg.slice(0, 220));
  });
  win.webContents.on('page-title-updated', () => {});
  await win.loadFile(path.join(ROOT, 'index.html'));
  await new Promise(r => setTimeout(r, 1600));

  const testJS = `(async () => {
    const out = { c:{}, dbg:{}, errs:[] };
    const ok = (k,v) => { out.c[k] = !!v; };
    try {
      const W = World.w();
      // 测试存档可能跨轮残留，先强制重置按真实日期刷新的部分，保证从干净状态断言
      W.shop.day = ''; W.shop.boughtToday = {}; W.shop.member = false;
      W.diner.day = ''; W.diner.orders = [];
      W.casino.day = ''; W.casino.boughtToday = 0; W.casino.game = null; W.casino.last = null;
      W.casino.pityReady = false; W.casino.streak = 0; W.casino.chips = 0;
      W.workshops.lv = {}; W.workshops.queue = [];
      Market.refreshStock(); Diner.refreshOrders();
      // ---------- 加载与全局 ----------
      ok('globals', typeof Season==='object' && typeof Workshop==='object' &&
                    typeof Diner==='object' && typeof Food==='object' &&
                    typeof Market==='object' && typeof Casino==='object' &&
                    typeof UI3==='object' && typeof DATA==='object');
      ok('stateV6', state.v === 6);
      ok('dayMs', DAY_MS === 240000);
      ok('cropsExtended', CROPS.length === 37 && !!CROP_MAP['sugarcane'] && !!CROP_MAP['fern'] &&
                          !!CROP_MAP['tea'] && !!CROP_MAP['wheat'] && !!CROP_MAP['scallion']);
      ok('seedsExtended', Object.keys(state.seeds).length === CROPS.length);
      ok('scenes23', DATA.SCENES.length === 25);
      ok('collectTotal', DATA.collectTotal === 294 && ITEM_LIST.length === 383);
      out.dbg.counts = { crops:CROPS.length, items:ITEM_LIST.length, scenes:DATA.SCENES.length };

      // ---------- 故事文本重写 ----------
      ok('storyRenamed', DATA.NPCS.find(n=>n.id==='lewis').name === '孙叔' &&
                          DATA.NPCS.find(n=>n.id==='clint').name === '崔师傅');
      ok('romanceRenamed', DATA.ROMANCE.find(r=>r.id==='kui').name === '陈小满' &&
                            DATA.ROMANCE.find(r=>r.id==='lu').name === '胡三娘');
      ok('storyNoAICliché', (function(){
        const all = JSON.stringify(DATA.STORY) + JSON.stringify(DATA.ROMANCE) + JSON.stringify(DATA.BOND_SCENES);
        // 旧版高频 AI 腔
        return all.indexOf('后来才明白') < 0 && all.indexOf('这就够了') < 0 &&
               all.indexOf('不是被困住') < 0 && all.indexOf('山谷的春天回来了') < 0;
      })());
      ok('eventsIntact', DATA.ROMANCE.every(r => r.events.length === 5 &&
                          r.events.every(e => e.choices.length === 2 && typeof e.choices[0].delta === 'number')));
      ok('eventTextClean', DATA.ROMANCE.every(r => r.events.every(e =>
          typeof e.choices[0].t === 'string' && typeof e.choices[1].t === 'string' &&
          typeof e.choices[0].reply === 'string' && typeof e.choices[1].reply === 'string' &&
          e.choices[0].t.length > 0 && e.choices[1].t.length > 0 &&
          !Array.isArray(e.choices[0].t) &&
          e.lines.every(l => typeof l.text === 'string' && l.text.length > 0))));
      ok('bondScenes', Object.keys(DATA.BOND_SCENES).length === 8 &&
                        DATA.BOND_SCENES.li.length === 3);

      // ---------- 节气 / 天气 / 节日 ----------
      const t = Season.today();
      ok('termFound', !!Season.term() && DATA.SOLAR_TERMS.length === 24);
      ok('termByRealDate', (function(){
        const a = Season.termOn({m:11,d:7,y:2026});
        const b = Season.termOn({m:12,d:25,y:2026});
        const c = Season.termOn({m:2,d:10,y:2026});
        return a.id==='lidong' && b.id==='dongzhi' && c.id==='lichun';
      })());
      ok('weatherTable', DATA.WEATHERS.length === 11 && Season.isWet('rain') && !Season.isWet('sun'));
      ok('weatherWeighted', (function(){
        const ids = {}; for(let i=0;i<200;i++) ids[Season.pickWeather()] = 1;
        return Object.keys(ids).length >= 3 &&
               Object.keys(ids).every(x => !!DATA.weatherById(x)) &&
               Season.realSeason(Season.today()) === Season.term().season;
      })());
      ok('realFestival', (function(){
        const qm = Season.festivalOn({y:2026,m:4,d:5,md:'04-05'});
        const cj = Season.festivalOn({y:2026,m:2,d:17,md:'02-17'});
        const xmas = Season.festivalOn({y:2026,m:12,d:25,md:'12-25'});
        return qm && qm.id==='qingming' && cj && cj.id==='spring' && xmas && xmas.id==='christmas';
      })());
      ok('seasonInit', !!W.season.today && Object.keys(W.season.seen).length >= 1);
      ok('solarItemGranted', !!W.season.seen[Season.term().id] &&
                            (World.inv(Season.term().item) >= 1 || state.world.season.seen[Season.term().id] === 1));
      ok('seasonBarDom', !!document.getElementById('seasonBar') &&
                          document.getElementById('seasonBar').innerHTML.indexOf('农时') >= 0);
      // 加成可叠加且不炸
      ok('bonusesSane', isFinite(Season.saleMul()) && Season.saleMul() > 0.5 &&
                        isFinite(Season.growBonus()) && isFinite(Season.craftSpeed()) &&
                        isFinite(Season.staminaMul()));

      // ---------- 性能：renderAll 不应重建隐藏页 ----------
      ok('lazyWorld', (function(){
        const body = document.getElementById('sceneBody');
        const before = body.innerHTML.length;
        renderAll(); renderAll();
        return activeTab() === 'farm' && body.innerHTML.length === before;
      })());
      ok('setHTMLDiff', (function(){
        const e = document.createElement('div');
        setHTML(e, '<b>x</b>'); const n1 = e.innerHTML;
        setHTML(e, '<b>x</b>');
        return e.innerHTML === n1 && e._lastHTML === '<b>x</b>';
      })());
      ok('setTextDiff', (function(){
        const e = document.createElement('span');
        setText(e, 'abc'); return e._lastText === 'abc' && e.textContent === 'abc';
      })());
      ok('tickLayered', typeof pomoTick === 'function' && !P.running);

      // ---------- 加工作坊 ----------
      state.level = 10; state.stamina = 999; state.coins = 999999;
      W.story.chapter = 10; W.ending = true;
      W.flags['layer_deep'] = true;
      DATA.BUNDLES.forEach(b => { W.bundles[b.id] = {done:true}; });
      state.maxStamina = 999;
      World.add('crop_sugarcane', 20); World.add('crop_wheat', 20);
      World.add('crop_soybean', 20); World.add('prod_milk', 20);
      const c0 = World.inv('crop_sugarcane');
      Workshop.start('pr_sugar');
      ok('craftStart', World.inv('crop_sugarcane') === c0 - 2 && W.workshops.queue.length === 1);
      // 小麦 → 面粉这条链必须闭合（曾经引用了不存在的作物）
      ok('wheatChain', (function(){
        const r = DATA.processById('pr_flour');
        if (!r || !CROP_MAP['wheat'] || !DATA.ITEMS['crop_wheat']) return false;
        const needs = Object.keys(r.input);
        const sellWheat = DATA.item('crop_wheat').sell, sellFlour = DATA.item(r.out).sell;
        const qty = r.input['crop_wheat'] || 1;
        return needs.every(k => !!DATA.item(k)) &&     // 配方原料都有定义
               sellFlour > sellWheat * qty;            // 加工后确实增值
      })());
      // 提速断言必须先固定天气：节气 craft 加成随现实日期变化，
      // 冬季某几天为 0，旧断言会把「无加成」误判成公式失效。
      const wxBeforeCraft = state.weather;
      state.weather = 'wind';
      ok('craftSpeed', Workshop.minutes(DATA.processById('pr_sugar')) < DATA.processById('pr_sugar').min);
      state.weather = wxBeforeCraft;
      // 强制到期收料
      W.workshops.queue[0].startAt = Date.now() - 999999;
      Workshop.tick();
      ok('craftCollect', W.workshops.queue.length === 0 && World.inv('p_sugar') >= 1 &&
                        W.stats.craft >= 1);
      ok('craftSkill', W.skills.processing >= 1);
      const lv0 = W.workshops.lv.sugar || 0;
      World.add('wood', 40); World.add('stone', 40);
      Workshop.upgrade('sugar');
      ok('craftUpgrade', (W.workshops.lv.sugar || 0) === lv0 + 1 && Workshop.slots('sugar') >= 3);

      // ---------- 饮食与饭馆 ----------
      ['p_flour','p_rice','prod_egg','p_noodle','p_butter','p_sugar','p_bread','p_jam'].forEach(id => World.add(id, 10));
      Food.cook('food_noodle');
      ok('foodCook', World.inv('food_noodle') >= 1 && W.stats.cook >= 1);
      state.stamina = 10;
      Food.eat('food_noodle');
      ok('foodEat', state.stamina > 10 && Food.buffList().length >= 1 &&
                    !!W.buffs[0].until);
      ok('buffEffect', Season.buffVal('stamina') > 0);
      Diner.refreshOrders();
      ok('dinerOrders', W.diner.orders.length >= 2 && W.diner.orders.every(o => !!DATA.dishById(o.dish)));
      // 凑齐一道菜直接交付
      const o = W.diner.orders[0];
      World.add(o.dish, o.qty + 1);
      const coins0 = state.coins, rev0 = W.diner.rev || 0;
      out.dbg.dinerBefore = { dish:o.dish, qty:o.qty, have:World.inv(o.dish), done:o.done, orders:W.diner.orders.length };
      Diner.serve(0);
      out.dbg.dinerAfter = { done:W.diner.orders[0] && W.diner.orders[0].done, coins:state.coins, coins0:coins0, rev:W.diner.rev, rev0:rev0 };
      ok('dinerServe', W.diner.orders[0].done && state.coins > coins0 && (W.diner.rev||0) > rev0);
      ok('dinerLevel', Diner.level().lv >= 1);

      // ---------- 商店 ----------
      Market.refreshStock();
      ok('shopStock', W.shop.stock.length >= 6 && W.shop.stock.every(s => !!DATA.ITEMS[s.id]));
      const buyItem = W.shop.stock[0];
      const n0 = World.inv(buyItem.id);
      Market.buy(0);
      ok('shopBuy', World.inv(buyItem.id) === n0 + 1 && W.stats.shopBuy >= 1);
      ok('shopLimit', (function(){
        const s = W.shop.stock[0];
        const used = W.shop.boughtToday[0];
        return used === 1 && s.limit >= 1 &&
               (function(){ const day = W.shop.day; Market.refreshStock();
                 return W.shop.day === day; })();  // 同一天不重复换货架
      })());
      state.coins = 999999;
      Market.joinMember();
      ok('shopMember', W.shop.member === true && W.shop.stock.length >= 7);
      World.add('p_sugar', 3);
      const cc = state.coins;
      Market.sellAll();
      ok('shopSellAll', state.coins > cc && World.inv('p_sugar') === 0);

      // ---------- 赌场 ----------
      W.casino.day = ''; Casino.resetDaily();
      state.coins = 999999;
      const chips0 = Casino.chips();
      Casino.buyChips(20);
      ok('casBuy', Casino.chips() === chips0 + 20 && W.casino.boughtToday === 20);
      W.casino.gameId = 'slots';
      const c1 = Casino.chips(); Casino.slots(2);
      ok('casSlots', W.casino.last.kind === 'slots' && W.casino.last.reels.length === 3 &&
                     Casino.chips() !== c1);
      W.casino.gameId = 'dice'; Casino.dice(2,'big');
      ok('casDice', W.casino.last.kind === 'dice' && W.casino.last.sum >= 3 && W.casino.last.sum <= 18);
      W.casino.gameId = 'roulette'; Casino.roulette(2,'red',7);
      ok('casRoulette', W.casino.last.kind === 'roulette' && W.casino.last.n >= 0 && W.casino.last.n <= 36);
      W.casino.gameId = 'racing'; Casino.racing(2,0);
      ok('casRacing', W.casino.last.kind === 'racing' && W.casino.last.winIdx >= 0);
      // 21 点状态机
      W.casino.gameId = 'blackjack'; Casino.bjStart(2);
      const bjStarted = !!(W.casino.game && W.casino.game.kind === 'bj') ||
                        (W.casino.last && W.casino.last.kind === 'bj');
      ok('casBJStart', bjStarted);
      if (W.casino.game && W.casino.game.kind === 'bj') Casino.bjStand();
      ok('casBJSettle', W.casino.last.kind === 'bj' && typeof W.casino.last.pv === 'number');
      // 翻牌
      W.casino.gameId = 'memory'; Casino.memStart(2);
      ok('casMemStart', W.casino.game && W.casino.game.deck.length === 12);
      Casino.memFlip(0); Casino.memFlip(1);
      ok('casMemFlip', W.casino.game ? W.casino.game.flips === 2 : W.casino.last.kind === 'mem');
      // 保底：确定性验证「连输达阈值后标记就绪」与「下一次消费保底」
      W.casino.gameId = 'slots';
      W.casino.pityReady = false; W.casino.streak = DATA.CASINO.pityAt - 1;
      W.casino.chips = 50;
      Casino.settle(false, 2, 1, { kind:'slots', reels:['🍒','🍋','🔔'] });
      const pityFlagged = W.casino.pityReady === true;
      const pityConsumed = Casino.pity(false) === true && W.casino.pityReady === false;
      ok('casPity', pityFlagged && pityConsumed);
      // 兑换
      W.casino.chips = 200;
      const pr0 = W.casino.prizes.chip_lantern || 0;
      Casino.redeem('chip_lantern');
      ok('casRedeem', W.casino.chips === 192 && (W.casino.prizes.chip_lantern||0) === pr0+1 &&
                      World.inv('cas_lantern') >= 1);
      // 每日限额
      W.casino.boughtToday = DATA.CASINO.dailyBuyLimit;
      const c2 = Casino.chips();
      Casino.buyChips(5);
      ok('casDailyLimit', Casino.chips() === c2);
      // VIP：验证门槛映射本身，不依赖上面随机玩了几局
      ok('casVip', (function(){
        if (DATA.CASINO.vip.length !== 5) return false;
        const keep = W.casino.plays;
        const lvAt = n => { W.casino.plays = n; return Casino.vip().lv; };
        const r = lvAt(0) === 1 && lvAt(25) === 2 && lvAt(80) === 3 &&
                  lvAt(200) === 4 && lvAt(500) === 5 && lvAt(0) === 1;
        const grew = keep > 0;                 // 前面的玩法确实累加了局数
        W.casino.plays = keep;
        return r && grew;
      })());

      // ---------- 存档往返 ----------
      W.casino.boughtToday = 0;
      const txt = buildSaveText(), obj = JSON.parse(txt);
      ok('saveV6', obj.version === 6 && obj.summary.solarTerms >= 1 && obj.summary.crafts >= 1 &&
                   typeof obj.summary.chips === 'number');
      const snapshot = JSON.stringify(obj.data.world);
      localStorage.setItem(SAVE_KEY, txt);
      ok('exportImport', obj.data.world.workshops && obj.data.world.diner && obj.data.world.casino &&
                         obj.data.world.season && obj.data.world.shop);
      // 迁移老档（v5 无新字段）
      const old = JSON.parse(txt);
      delete old.data.world.season; delete old.data.world.workshops;
      delete old.data.world.diner; delete old.data.world.shop; delete old.data.world.casino;
      delete old.data.world.buffs;
      const mig = World.migrateWorld(old.data.world, old.data);
      ok('migrateOld', !!mig.season && !!mig.workshops && !!mig.diner && !!mig.shop &&
                       !!mig.casino && Array.isArray(mig.buffs) &&
                       typeof mig.stats.craft === 'number' && typeof mig.skills.processing === 'number' &&
                       Array.isArray(mig.workshops.queue) && Array.isArray(mig.diner.orders) &&
                       !!mig.season.seen && !!mig.shop.boughtToday);
      ok('migrateKeepsProgress', mig.inv && mig.story && mig.collection);

      // ---------- UI 场景可渲染 ----------
      ['workshop','diner','market','casino'].forEach(id => {
        const s = DATA.SCENES.find(x => x.id === id);
        W.unlockedScenes.push(id);
      });
      W.scene = 'workshop';
      ok('uiWorkshop', UI.sceneRenderers.workshop().indexOf('糖坊') >= 0);
      W.scene = 'diner';
      ok('uiDiner', UI.sceneRenderers.diner().indexOf('今日客单') >= 0);
      W.scene = 'market';
      ok('uiMarket', UI.sceneRenderers.market().indexOf('货架') >= 0);
      W.scene = 'casino';
      ok('uiCasino', UI.sceneRenderers.casino().indexOf('赌桌') >= 0);
      out.c.uiCalendar = (function(){ try{ UI3.openCalendar(); const h=$('pickerBody').innerHTML;
        hideSheets(); return h.indexOf('二十四节气') >= 0 && h.indexOf('立冬') >= 0; }catch(e){ return false; } })();
      // 天气雨雪粒子
      state.weather = 'snow'; updateEnvironment();
      ok('snowParticles', !!document.querySelector('.rain.snowy'));
      state.weather = 'sun'; updateEnvironment();
      ok('clearParticles', !document.querySelector('.rain'));
    } catch(e){ out.errs.push(String(e && e.stack || e).slice(0,400)); }
    return out;
  })()`;

  const r = await win.webContents.executeJavaScript(testJS);
  const checks = r.c;
  const keys = Object.keys(checks);
  const failed = keys.filter(k => !checks[k]);
  console.log('===== 断言结果 =====');
  keys.forEach(k => console.log((checks[k] ? 'PASS ' : 'FAIL ') + k));
  console.log('TOTAL=' + keys.length + ' PASS=' + (keys.length - failed.length) + ' FAIL=' + failed.length);
  console.log('FAILED=' + failed.join(','));
  console.log('DBG=' + JSON.stringify(r.dbg));
  console.log('TEST_ERRS=' + JSON.stringify(r.errs));
  console.log('CONSOLE_ERRORS=' + JSON.stringify(errors.slice(0, 12)));
  fs.writeFileSync(path.join(OUT, '_probe3_result.json'), JSON.stringify({ checks, failed, errors, dbg:r.dbg, errs:r.errs }, null, 2));

  // ---------- 截图 ----------
  async function shot(name, setup){
    await win.webContents.executeJavaScript(setup);
    await new Promise(r2 => setTimeout(r2, 420));
    await win.webContents.executeJavaScript(`$('toast').classList.remove('show'); $('toast').textContent=''; void document.body.offsetHeight;`);
    await win.webContents.capturePage();
    await new Promise(r2 => setTimeout(r2, 900));
    const img = await win.webContents.capturePage();
    fs.writeFileSync(path.join(OUT, '_' + name + '.png'), img.toPNG());
  }
  const goto = (tab, scene) => `
    document.querySelectorAll('.tab').forEach(x=>x.classList.remove('active'));
    document.querySelector('.tab[data-tab="${tab}"]').classList.add('active');
    ['farm','world','focus','notes'].forEach(k=>{ $('page-'+k).classList.toggle('hidden', k!=='${tab}'); });
    ${scene ? "World.w().scene='"+scene+"'; UI._resetScroll=true; UI.renderWorld(true);" : 'renderAll();'}
    hideSheets();`;

  await shot('farm5', goto('farm'));
  await shot('cal5', `UI3.openCalendar();`);
  await shot('workshop5', `hideSheets();` + goto('world', 'workshop'));
  await shot('diner5', goto('world', 'diner'));
  await shot('market5', goto('world', 'market'));
  await shot('casino5', goto('world', 'casino'));
  await shot('story5', `hideSheets(); UI3.openCalendar(); hideSheets(); UI.storyId='ch0'; UI.storyLine=0; UI.renderStory(); showSheet('story');`);
  await shot('event5', `hideSheets(); UI2.openEvent({npc:'kui',idx:0});`);

  console.log('SHOTS_DONE');
  setTimeout(() => app.exit(0), 600);
});
