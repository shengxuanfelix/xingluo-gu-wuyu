/* 第六轮全链路测试：暂停 / 全屏 / 矿市 / 家园 / 陪伴 / 角色 / 存档 */
const { app, BrowserWindow } = require('electron');
const path = require('path');
const fs = require('fs');
const ROOT = path.join(__dirname, '..');
const OUT = __dirname;

const wait = (ms) => new Promise(r => setTimeout(r, ms));

app.whenReady().then(async () => {
  const errors = [];
  const win = new BrowserWindow({
    width: 480, height: 720, show: true, transparent: true, frame: false,
    webPreferences: { contextIsolation: false, nodeIntegration: false, partition: 'reg6' }
  });
  win.webContents.on('console-message', (e, lvl, msg) => {
    if (lvl >= 2 && !/Security Warning|deprecated|Electron Security/i.test(msg)) errors.push(msg.slice(0, 240));
  });
  await win.loadFile(path.join(ROOT, 'index.html'));
  await wait(1800);

  const res = await win.webContents.executeJavaScript(`(async () => {
    const out = { pass:[], fail:[], dbg:{}, errs:[] };
    const ok = (k, v, extra) => { (v ? out.pass : out.fail).push(k + (v ? '' : ' :: ' + (extra || ''))); };
    const W = World.w();
    try {
      // ---------- 加载 ----------
      ok('globals', typeof Game === 'object' && typeof Home === 'object' &&
        typeof OreMarket === 'object' && typeof Companion === 'object' &&
        typeof Romance2 === 'object' && typeof UI4 === 'object');
      ok('scenes23', DATA.SCENES.length === 25 && !!DATA.SCENES.find(s => s.id === 'homestead'));
      ok('items372', ITEM_LIST.length === 383 && DATA.collectTotal === 294,
        ITEM_LIST.length + '/' + DATA.collectTotal);
      ok('mineLayers6', DATA.MINE_LAYERS.length === 6 &&
        !!DATA.MINE_LAYERS.find(l => l.id === 'starfall'));
      ok('ores', !!DATA.ITEMS.ore_tin && !!DATA.ITEMS.bar_starfall && !!DATA.ITEMS.gem_moonstone);
      ok('smelt8', DATA.SMELT.length === 8 && DATA.SMELT.some(r => r.id === 'bar_mythril'));
      ok('forge15', DATA.FORGE.length === 15 && DATA.FORGE.some(f => f.id === 'tool_pick3'));
      ok('pets15', DATA.PETS.length === 16 && !!DATA.PETS.find(p => p.id === 'deer'));
      ok('romance8', DATA.ROMANCE.length === 8 &&
        ['suhe','jiangchi'].every(id => {
          const r = DATA.ROMANCE.find(x => x.id === id);
          return r && r.events.length === 5 && r.confess && r.married.length >= 3;
        }));
      ok('birthday', Object.keys(DATA.BIRTHDAYS).length === 28 &&
        DATA.isBirthday('suhe', 28) === true);

      // ---------- 家园 ----------
      ok('homeInit', !!World.w().home && typeof World.w().home.lv === 'object');
      state.coins = 99999;
      World.add('wood', 200); World.add('stone', 200);
      World.add('bar_copper', 20); World.add('bar_bronze', 20);
      World.add('bar_iron', 20); World.add('bar_silver', 20);
      World.add('prod_wool', 10); World.add('flower_spring', 10);
      const beforeMax = state.maxStamina;
      Home.build('house');
      ok('homeBuild', Home.lv('house') === 1 && Home.totalLevels() === 1);
      World.ensureMaxStamina();
      ok('homeStamina', state.maxStamina >= beforeMax + 10, beforeMax + '->' + state.maxStamina);
      Home.build('greenhouse');
      ok('homeGreenhouse', Home.growBonus() >= 1);
      Home.build('barn');
      ok('homeSale', Home.saleMul() > 1);
      const green = DATA.HOME_BUILDINGS.find(b => b.id === 'greenhouse');
      ok('homeCanBuildNext', Home.canBuild(green), 'copper=' + World.inv('bar_copper') + ' can=' + Home.canBuild(green));
      const mineB0 = Season.mineBonus();
      Home.build('observatory');
      ok('homeMineBonus', Season.mineBonus() > mineB0, mineB0 + '->' + Season.mineBonus());
      Home.buyDecor('deco_lantern');
      ok('homeDecor', Home.hasDecor('deco_lantern') && Home.comfort() > 0);
      const hcost = Home.cost(DATA.HOME_BUILDINGS.find(b => b.id === 'house'));
      ok('homeCost', hcost.coins > 0 && Object.keys(hcost.items).length > 0);
      ok('homeTitle', !!Home.title().name);

      // ---------- 矿市 ----------
      World.add('ore_tin', 5);
      World.add('ore_silver', 3);
      const p1 = OreMarket.price('ore_tin');
      ok('orePrice', p1 >= 20 && p1 <= 45, p1);
      const coinsBefore = state.coins;
      OreMarket.sell('ore_tin', 2);
      ok('oreSell', World.inv('ore_tin') === 3 && state.coins > coinsBefore);
      const all = OreMarket.sellAll();
      ok('oreSellAll', all > 0 && World.inv('ore_silver') === 0);
      ok('oreHTML', OreMarket.html().indexOf('矿石收购') >= 0);

      // ---------- 宠物陪伴 ----------
      World.w().petHouse = 9;
      World.w().petCoins = 500;
      if (!World.w().pets.cat_ginger) Pets.obtain('cat_ginger', true);
      const petId = 'cat_ginger';
      World.w().follower = petId;
      const cr = Companion.rec(petId);
      cr.bond = 10; cr.talkDay = ''; cr.petDay = ''; cr.giftDay = '';
      ok('trait2', Array.isArray(cr.traits) && cr.traits.length === 2);
      const bond0 = cr.bond;
      Companion.pet(petId);
      ok('petTouch', Companion.rec(petId).bond > bond0);
      const bond1 = Companion.rec(petId).bond;
      Companion.talk(petId);
      ok('petTalk', Companion.rec(petId).bond >= bond1);
      const b2 = Companion.rec(petId).bond;
      Companion.talk(petId);
      ok('petTalkOnce', Companion.rec(petId).bond === b2);
      Companion.buyGear(petId, 'pet_bell');
      ok('petGear', Companion.gear(petId).id === 'pet_bell');
      cr.bond = 65;
      World.ensureMaxStamina();
      ok('followStamina', Companion.followStamina() >= 10, Companion.followStamina());
      ok('bondName', Companion.bondName(65) === '默契');
      ok('companionHTML', UI4.companionHomeHTML().indexOf('身边的伙伴') >= 0);

      // ---------- 角色 ----------
      World.npc('lewis').hearts = 0; World.npc('lewis').lastChatDay = '';
      World.npc('lewis').lastGiftDay = '';
      const vBefore = World.npc('lewis').hearts;
      Romance2.chat('lewis');
      ok('villagerChat', World.npc('lewis').hearts > vBefore);
      Romance.rec('suhe').hearts = 0; Romance.rec('suhe').lastGiftDay = '';
      const rBefore = Romance.rec('suhe').hearts;
      World.add('prod_honey', 2);
      /* FX1.5 相处值门槛：单次送礼不再直接升心，先补足「隔天 + 互动次数」，
         验证门槛满足后一次送礼升 1 心（而非放宽断言） */
      try{ if (typeof FX15 === 'object' && FX15){ const c = FX15.affinityCfg(); const b = FX15.bond('suhe','npc');
        b.pts = c.needPerHeart - 1; b.interactions = c.minInteractions - 1; b.days = [FX15.today(), '2000-01-01']; } }catch(e){}
      World.gift('suhe', 'prod_honey');
      ok('newRomanceGift', Romance.rec('suhe').hearts > rBefore,
        rBefore + '->' + Romance.rec('suhe').hearts);
      ok('birthdayBook', Romance2.upcoming(4).length === 4);
      ok('socialHTML', Romance2.html().indexOf('村里的人') >= 0);

      // ---------- 暂停 / 时间轴 ----------
      state.clockMin = 360;
      const dayStart0 = state.dayStart;
      const petAt0 = Pets.rec(petId).produceAt;
      UI4.setPaused(true, true);
      await new Promise(r => setTimeout(r, 1200));
      const frozenClock = state.clockMin;
      await new Promise(r => setTimeout(r, 900));
      ok('pauseFreezeClock', state.clockMin === frozenClock, frozenClock + '/' + state.clockMin);
      ok('pauseState', Game.isPaused() && document.body.classList.contains('game-paused'));
      UI4.setPaused(false, true);
      await new Promise(r => setTimeout(r, 120));
      ok('resumeShiftDay', state.dayStart > dayStart0 + 1800, (state.dayStart - dayStart0));
      ok('resumeShiftPet', Pets.rec(petId).produceAt > petAt0 + 1800);
      ok('resumeState', !Game.isPaused() && !document.body.classList.contains('game-paused'));

      // ---------- 全屏 ----------
      UI4.applyFullUI(true);
      ok('fullClass', document.body.classList.contains('is-full') && document.getElementById('app').classList.contains('is-full'));
      UI4.applyFullUI(false);
      ok('fullOff', !document.body.classList.contains('is-full'));

      // ---------- 场景渲染 ----------
      const sceneIds = ['homestead','social','pethome','forge','mine','town','workshop','diner','market','casino','cellar','museum','fishing'];
      let renderFail = [];
      sceneIds.forEach(id => {
        try {
          World.w().scene = id;
          World.unlockScene(id);
          UI.renderWorld(true);
          const body = document.getElementById('sceneBody');
          if (!body || body.textContent.length < 10) renderFail.push(id + ':empty');
        } catch (e) { renderFail.push(id + ':' + e.message); }
      });
      ok('renderAllScenes', renderFail.length === 0, renderFail.join(','));

      // ---------- 存档迁移 ----------
      const mig = World.migrateWorld({ inv:{ ore_tin:1 }, scene:'town' }, { harvestBy:{} });
      ok('migrateHome', !!mig.home && typeof mig.home.lv === 'object');
      ok('migrateKeep', mig.inv.ore_tin === 1);
      const json = JSON.stringify(state);
      ok('saveBig', json.length > 2000);
      ok('saveHome', json.indexOf('"home"') >= 0);

      // ---------- 数据完整性：所有引用都存在 ----------
      const missing = [];
      DATA.SMELT.forEach(r => {
        Object.keys(r.input).forEach(id => { if (!DATA.ITEMS[id]) missing.push('smelt:' + id); });
        if (!DATA.ITEMS[r.id]) missing.push('smelt-out:' + r.id);
      });
      DATA.FORGE.forEach(r => {
        Object.keys(r.input || {}).forEach(id => { if (!DATA.ITEMS[id]) missing.push('forge:' + id); });
      });
      DATA.MINE_LAYERS.forEach(l => l.loot.forEach(e => { if (!DATA.ITEMS[e.id]) missing.push('loot:' + e.id); }));
      DATA.HOME_BUILDINGS.forEach(b => Object.keys(b.base.items).forEach(id => {
        if (!DATA.ITEMS[id]) missing.push('home:' + id);
      }));
      ok('noDanglingItems', missing.length === 0, missing.join(','));

      out.dbg = {
        scenes: DATA.SCENES.length, items: ITEM_LIST.length, collect: DATA.collectTotal,
        pets: DATA.PETS.length, romance: DATA.ROMANCE.length,
        homeLv: Home.totalLevels(), comfort: Home.comfort(),
        orePrice: p1, stamina: state.maxStamina,
        clock: Math.round(state.clockMin), petBond: Companion.rec(petId).bond
      };
    } catch (e) {
      out.errs.push(String(e && e.stack ? e.stack : e).slice(0, 600));
    }
    return out;
  })()`);

  await wait(400);
  console.log('==== RESULT ====');
  console.log('PASS ' + res.pass.length + ' / FAIL ' + res.fail.length);
  if (res.fail.length) console.log('FAILED: ' + res.fail.join('\n         '));
  console.log('DBG ' + JSON.stringify(res.dbg));
  console.log('PAGE ERRORS ' + (errors.length ? JSON.stringify(errors.slice(0, 8)) : 'none'));
  if (res.errs.length) console.log('EXEC ERRORS ' + res.errs.join('\n'));

  // 截图：家园 + 全屏
  try {
    await win.webContents.executeJavaScript(`(function(){
      hideSheets();
      state.coins = 99999; World.add('wood',50); World.add('stone',50);
      World.w().scene='homestead'; World.unlockScene('homestead'); UI.renderWorld(true);
      const t=document.querySelector('.tab[data-tab="world"]'); if(t) t.click();
      return 1;
    })()`);
    await wait(700);
    await win.webContents.executeJavaScript('hideSheets(); 1');
    const img = await win.capturePage();
    fs.writeFileSync(path.join(OUT, '_home.png'), img.toPNG());
    await win.webContents.executeJavaScript(`UI4.setFull(true, true); UI.renderWorld(true); 1`);
    await wait(700);
    const img2 = await win.capturePage();
    fs.writeFileSync(path.join(OUT, '_full.png'), img2.toPNG());
  } catch (e) { console.log('SHOT ERR ' + e.message); }

  app.quit();
});
