/* =========================================================
   _smoke19.js —— FX1.9 深渊不确定性扩展冒烟
   ---------------------------------------------------------
   只验证「新东西能不能跑」：新效果注册、问号节点、商店、
   磨牌、诅咒结算、精英词缀。完整断言在 regression19.js。
   ========================================================= */
const { app, BrowserWindow } = require('electron');
const path = require('path');
const wait = ms => new Promise(r => setTimeout(r, ms));

app.whenReady().then(async () => {
  const errors = [];
  const win = new BrowserWindow({
    width: 480, height: 760, show: false,
    webPreferences: { contextIsolation: false, nodeIntegration: false, partition: 'smoke19' }
  });
  win.webContents.on('console-message', (e, lvl, msg) => {
    if (lvl >= 2 && !/Security Warning|deprecated|Electron Security|Autofill|GPU state/i.test(msg))
      errors.push(String(msg).slice(0, 300));
  });
  await win.loadFile(path.join(__dirname, '..', 'index.html'));
  await wait(2400);

  const out = await win.webContents.executeJavaScript(`(function(){
    const R = {};
    hideSheets();
    const tab = document.querySelector('.tab[data-tab="world"]'); if (tab) tab.click();

    World.w().story.chapter = 6;
    try { World.unlockScene('abyss'); } catch(e){}
    World.w().scene = 'abyss';
    if (FX14.abyss().inBattle){ try { UI.actions.fx14Flee(); } catch(e){} }
    World.w().fx18 = null;
    World.w().fx19 = null;
    FX18.ensure().relics = [];
    FX14.abyss().floor = 1;
    FX14.abyss().deck = null;
    FX14.abyss().deckPreset = 'balance';
    FX14.deck();
    UI.renderWorld(true);

    /* ---- 数据 ---- */
    R.cards = DATA.ABYSS.cards.length;
    R.curses = DATA.FX19_CURSE_IDS.length;
    R.rewardPool = DATA.FX19_REWARD_POOL.length;
    R.events = DATA.ABYSS_EVENTS.length;
    R.relics = DATA.ABYSS_RELICS.length;
    R.affix = DATA.FX19_AFFIX.length;
    R.hasFx19 = typeof FX19 !== 'undefined';

    /* ---- 新效果是否注册进引擎 ---- */
    const need = ['RANDOM_DAMAGE','RANDOM_HITS','DAMAGE_BY_BLOCK','DOUBLE_BLOCK','BLOCK_BY_HAND',
      'LOSE_HP','ADD_CARD_TO_HAND','DISCARD_RANDOM','DISCARD_ALL_DRAW','EXECUTE','RANDOM_BUFF','HEAL_PCT'];
    R.effectsMissing = need.filter(k => typeof CardBattle.EFFECT_HANDLERS[k] !== 'function');

    /* ---- 岔路里能出问号 / 商店 ---- */
    R.unknownChoice = FX18.makeChoice('unknown', 1);
    R.shopChoice = FX18.makeChoice('shop', 1);
    const seenTypes = {};
    for (let i = 0; i < 200; i++){
      const t = FX19.rollUnknownType();
      seenTypes[t] = (seenTypes[t] || 0) + 1;
    }
    R.unknownSpread = seenTypes;

    /* ---- 磨牌 ---- */
    FX14.abyss().deck = ['strike','strike','defend','defend','bash'];
    const up = FX19.upgradeAt(0);
    R.upgrade = { ok: up.ok, name: up.name, deck0: FX14.deck()[0] };
    const dd = FX14.deckData();
    R.deckDataName = dd[0] ? dd[0].name : null;
    R.deckDataEffects = dd[0] ? JSON.stringify(dd[0].effects) : null;
    R.upgradeAgain = FX19.upgradeAt(0);

    /* ---- 商店 ---- */
    FX18.beginRun();
    FX18.run().node = { type:'shop' };
    state.coins = 1000;
    const shop = FX19.stock();
    R.shopStock = { cards: shop.cards.length, relic: !!shop.relic, remove: shop.remove.price };
    const buy = FX19.buyCard(0);
    R.buyCard = { ok: buy.ok, text: buy.text, coins: state.coins };
    const brel = FX19.buyRelic();
    R.buyRelic = { ok: brel.ok, text: brel.text };
    const bpot = FX19.buyPotion();
    R.buyPotion = { ok: bpot.ok, text: bpot.text };
    R.shopNodes = document.querySelectorAll('.fx19-good').length;

    /* ---- 未知节点：四种落点都走一遍 ---- */
    const routes = {};
    ['event','battle','treasure','rest','shop'].forEach(t => {
      FX18.run().node = null;
      FX18.run().step = 1;
      FX18.beginRun();
      const orig = FX19.rollUnknownType;
      FX19.rollUnknownType = () => t;
      const res = FX18.pick(-1) || {};
      const rr = FX19.enterUnknown();
      routes[t] = { ok: !!rr.ok, panel: rr.panel || 'battle', revealed: rr.revealed };
      FX19.rollUnknownType = orig;
      if (FX14.abyss().inBattle){ FX18.finishRun('retreat'); }
      FX18.run().node = null;
    });
    R.unknownRoutes = routes;

    /* ---- 精英词缀 ---- */
    FX14.abyss().floor = 6;
    let afHit = 0, afSample = null;
    for (let i = 0; i < 40; i++){
      const c = FX18.makeChoice('elite', 6);
      if (c.affix){ afHit++; afSample = { title:c.title, buffs:c.foes[0].buffs, hp:c.foes[0].hp }; }
    }
    R.affixHit = afHit + '/40';
    R.affixSample = afSample;

    /* ---- 诅咒：手牌里有诅咒，回合结束要掉血 ---- */
    FX14.abyss().floor = 1;
    FX14.abyss().deck = ['strike','strike','defend','defend','bash'];
    FX18.run().active = true;
    FX18.run().hp = FX18.maxHp();
    FX18.run().node = { type:'battle', kind:'battle' };
    FX18.run().choices = [FX18.makeChoice('battle', 1)];
    FX18.pick(0);
    const bat = FX14.abyss().battle;
    R.battleStarted = !!bat;
    if (bat){
      const cur = DATA.ABYSS.cardById['cur_regret'];
      bat.hand = bat.hand.slice(0, 3);
      bat.hand.push(new CardBattle.Card(cur));
      const hpBefore = bat.player.hp;
      bat.player.block = 5;
      bat.endPlayerTurn();
      R.curseTick = { before: hpBefore, after: bat.player.hp, dropped: hpBefore - bat.player.hp };
      R.curseBlocked = (function(){
        const idx = bat.hand.findIndex(c => c.id === 'cur_regret');
        if (idx < 0) return 'no-card';
        const r = bat.playCard(idx, bat.enemies[0]);
        return r && r.ok === false ? r.reason : 'PLAYED';
      })();
    }

    /* ---- 新卡效果实战：把 12 张新牌全打一遍，看有没有 UNKNOWN / EXCEPTION ---- */
    FX14.abyss().deck = ['gamble','wildswing','bodyslam','entrench','shieldbash','bloodprice',
      'painfuel','scavenge','allin','executioner','chaosbless','secondwind','wisp'];
    FX14.abyss().floor = 3;
    FX18.run().node = { type:'battle', kind:'battle' };
    FX18.run().choices = [FX18.makeChoice('battle', 3)];
    const busBefore = (window.__CARD_UI_BUS__ || []).length;
    FX18.pick(0);
    const b2 = FX14.abyss().battle;
    R.handSizeB2 = b2 ? b2.hand.length : -1;
    if (b2){
      b2.player.energy = 99;
      b2.player.maxEnergy = 99;
      b2.energy = 99;
      let played = 0;
      for (let guard = 0; guard < 60; guard++){
        if (!b2.hand.length) break;
        const r = b2.playCard(0, b2.enemies[0]);
        if (r && r.ok === false) break;
        played++;
      }
      R.cardsPlayed = played;
      const bus = (window.__CARD_UI_BUS__ || []).slice(busBefore);
      R.busWarn = bus.filter(x => x.event === 'WARNING').map(x => x.code + ':' + (x.type || x.effect || '')).slice(0, 6);
      R.busErr = bus.filter(x => x.event === 'ERROR').map(x => x.code + ':' + (x.type || '')).slice(0, 6);
    }

    /* ---- 渲染 ---- */
    FX18.finishRun('retreat');
    FX18.run().node = null;
    FX18.beginRun();
    UI.renderWorld(true);
    R.domFork = document.querySelectorAll('.fx18-ch').length;
    R.overflow = (function(){
      const pg = document.getElementById('page-world');
      return pg ? { cw: pg.clientWidth, sw: pg.scrollWidth } : null;
    })();
    return R;
  })()`);

  console.log(JSON.stringify(out, null, 1));
  console.log('CONSOLE_ERRORS=' + errors.length);
  errors.slice(0, 8).forEach(e => console.log('  ! ' + e));
  app.quit();
});
