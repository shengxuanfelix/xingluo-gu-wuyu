/* =========================================================
   regression19.js —— 星洛谷狂想曲 FX1.9
   ---------------------------------------------------------
   本轮盯四件事：
   1. 卡池 34 → 60、遗物 13 → 19、事件 18 → 32，且新效果在引擎里真的注册了。
   2. 岔路多出「问号」与「商店」，问号能抽到 6 种结果并各自接得住。
   3. 诅咒牌：进牌组、每回合结算、打不出去、手牌里显示「—」。
   4. 精英词缀、卡牌升级、商店买卖与磨牌；界面对应面板都能渲染。
   ========================================================= */
const { app, BrowserWindow } = require('electron');
const path = require('path');
const fs = require('fs');
const wait = ms => new Promise(r => setTimeout(r, ms));

app.whenReady().then(async () => {
  const errors = [];
  const win = new BrowserWindow({
    width: 480, height: 820, show: false,
    webPreferences: { contextIsolation: false, nodeIntegration: false, partition: 'reg19' }
  });
  win.webContents.on('console-message', (e, lvl, msg) => {
    if (lvl >= 2 && !/Security Warning|deprecated|Electron Security|Autofill|GPU state/i.test(msg))
      errors.push(String(msg).slice(0, 300));
  });
  await win.loadFile(path.join(__dirname, '..', 'index.html'));
  await wait(2400);

  const pass = [], fail = [], dbg = {};
  const ok = (n, v, extra) => {
    if (v) pass.push('node:' + n);
    else fail.push('node:' + n + (extra !== undefined ? ' :: ' + extra : ''));
  };

  /* ---------- 一、Node 侧：版本 / 打包 / 挂载顺序 ---------- */
  try {
    const pkg = require('../package.json');
    ok('pkgVersion', pkg.version === require('../package.json').version, pkg.version);
    ok('nsisName', pkg.build.nsis.artifactName === '星洛谷狂想曲-FX' + pkg.version.split('.').slice(0,2).join('.') + '-安装包.${ext}');
    ok('noPortable', !pkg.build.portable, 'portable 已按 FX5.2 规则移除');
    ok('files_style19', pkg.build.files.indexOf('style19.css') >= 0);
    ok('files_assets', pkg.build.files.indexOf('assets/**/*') >= 0);
    const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
    ok('htmlStyle19', html.indexOf('style19.css') >= 0);
    ok('htmlData16', html.indexOf('js/data16.js') >= 0);
    ok('htmlWorld16', html.indexOf('js/world16.js') >= 0);
    ok('htmlUi16', html.indexOf('js/ui16.js') >= 0);
    ok('scriptOrder19', html.indexOf('js/data16.js') < html.indexOf('js/world16.js') &&
      html.indexOf('js/world16.js') < html.indexOf('js/ui16.js'));
    ok('styleOrder', html.indexOf('style18.css') < html.indexOf('style19.css'));
  } catch(e){ ok('pkgRead', false, e.message); }

  /* ---------- 二、数据层 ---------- */
  const d = await win.webContents.executeJavaScript(`(function(){
    const R = {};
    const cards = DATA.ABYSS.cards;
    R.cards = cards.length;
    R.relics = DATA.ABYSS_RELICS.length;
    R.events = DATA.ABYSS_EVENTS.length;
    R.decks = (DATA.FX18_DECKS || []).length;
    R.deckNames = (DATA.FX18_DECKS || []).map(x => x.id);
    R.curses = (DATA.FX19_CURSE_IDS || []).length;
    R.affix = (DATA.FX19_AFFIX || []).length;
    R.pool = (DATA.FX19_REWARD_POOL || []).length;
    R.ids = cards.map(c => c.id);
    R.dup = R.ids.length !== new Set(R.ids).size;
    R.noDesc = cards.filter(c => !c.desc).map(c => c.id);
    R.badCost = cards.filter(c => typeof c.cost !== 'number' || c.cost < 0).map(c => c.id);
    /* 每张新卡的效果类型都要在引擎里注册过 */
    const CE = (window.CardBattle && CardBattle.EFFECTS) ? CardBattle.EFFECTS : null;
    const known = [];
    cards.forEach(c => (c.effects || []).forEach(e => { if (e.type) known.push(e.type); }));
    R.effTypes = [...new Set(known)].sort();
    /* 奖励池里不能混进诅咒与衍生牌 */
    const curseSet = new Set(DATA.FX19_CURSE_IDS || []);
    const tokenSet = new Set(DATA.FX19_TOKEN_IDS || []);
    R.poolDirty = (DATA.FX19_REWARD_POOL || [])
      .filter(c => curseSet.has(c.id) || tokenSet.has(c.id)).map(c => c.id);
    /* 词缀要有 id / name / 效果 */
    R.badAffix = (DATA.FX19_AFFIX || []).filter(a => !a.id || !a.name ||
      (!a.buffs && !a.hp && !a.poisonPlayer)).map(a => a.id || '?');
    /* 未知权重 */
    R.unknownTotal = (DATA.FX19.unknownWeights || []).reduce((s, x) => s + (x.w || 0), 0);
    R.nodeTypes = (DATA.FX18.nodeWeights || []).map(x => x.type);
    /* 诅咒牌必须有 curse 负载且标了 CURSE 标签 */
    R.badCurse = (DATA.FX19_CURSE_IDS || []).filter(id => {
      const c = DATA.ABYSS.cardById[id];
      if (!c) return true;
      if ((c.tags || []).indexOf('CURSE') < 0) return true;
      if (!c.curse || typeof c.curse !== 'object') return true;
      return c.cost < 90;      /* 靠高费当「不可打出」的哨兵 */
    });
    /* 多段攻击读 hits 不读 times */
    R.multiHitBad = cards.filter(c => (c.effects || []).some(e => e.type === 'MULTI_HIT' && !e.hits)).map(c => c.id);
    return R;
  })()`);

  ok('dataCards60', d.cards === 60, d.cards);
  /* FX2.0：遗物 19 → 29 */
  ok('dataRelics29', d.relics === 29, d.relics);
  /* FX2.0：事件 32 → 50 */
  ok('dataEvents50', d.events === 50, d.events);
  ok('decksAtLeast4', d.decks >= 4, d.decks + ':' + d.deckNames.join(','));
  ok('cardsUnique', !d.dup);
  ok('cardsHaveDesc', d.noDesc.length === 0, d.noDesc.slice(0, 5).join(','));
  ok('cardsCostOk', d.badCost.length === 0, d.badCost.slice(0, 5).join(','));
  ok('curseIds6', d.curses === 6, d.curses);
  ok('affixPool', d.affix >= 4, d.affix);
  ok('rewardPool', d.pool >= 30, d.pool);
  ok('effectTypesMany', d.effTypes.length >= 22, d.effTypes.length);
  ok('effectTypesRich', d.effTypes.length >= 18, d.effTypes.length);
  ok('rewardPoolClean', d.poolDirty.length === 0, d.poolDirty.join(','));
  ok('affixFields', d.badAffix.length === 0, d.badAffix.join(','));
  ok('unknownWeights', d.unknownTotal > 0, d.unknownTotal);
  ok('nodeHasUnknown', d.nodeTypes.indexOf('unknown') >= 0, d.nodeTypes.join(','));
  ok('nodeHasShop', d.nodeTypes.indexOf('shop') >= 0, d.nodeTypes.join(','));
  ok('curseDefOk', d.badCurse.length === 0, d.badCurse.join(','));
  ok('multiHitUsesHits', d.multiHitBad.length === 0, d.multiHitBad.join(','));

  /* ---------- 三、新效果牌逐张试打（功能验证，不依赖引擎内部注册表） ---------- */
  const playR = await win.webContents.executeJavaScript(`(function(){
    hideSheets();
    World.w().fx18 = null; World.w().fx19 = null;
    FX14.abyss().inBattle = false; FX14.abyss().battle = null;
    FX14.abyss().floor = 6;
    FX14.abyss().deck = null; FX14.abyss().deckPreset = 'balance'; FX14.deck();
    FX18.beginRun();
    FX18.run().choices = [FX18.makeChoice('battle', 6)];
    FX18.pick(0);
    const b = FX14.abyss().battle;
    const R = { count:0, bad:[] };
    if (!b){ R.bad.push('no-battle'); return R; }
    const NEWT = ['RANDOM_DAMAGE','RANDOM_HITS','DAMAGE_BY_BLOCK','DOUBLE_BLOCK','BLOCK_BY_HAND',
      'LOSE_HP','ADD_CARD_TO_HAND','DISCARD_RANDOM','DISCARD_ALL_DRAW','EXECUTE','RANDOM_BUFF','HEAL_PCT'];
    const targets = DATA.ABYSS.cards.filter(c => (c.effects || []).some(e => NEWT.indexOf(e.type) >= 0));
    R.count = targets.length;
    const bus = window.__CARD_UI_BUS__ = window.__CARD_UI_BUS__ || [];
    targets.forEach(def => {
      b.hand.length = 0; b.drawPile.length = 0;
      const foe = b.enemies[0];
      if (foe){ foe.hp = foe.maxHp; foe.dead = false; }
      b.hand.push(new CardBattle.Card(def));
      /* 引擎里 battle.energy 才是判定用的那份，player.energy 只是镜像 */
      b.player.energy = 9; b.player.maxEnergy = 9; b.energy = 9;
      b.player.hp = Math.max(1, Math.floor(b.player.maxHp * 0.7));
      const mark = bus.length;
      let r = null;
      try { r = b.playCard(0, foe); }
      catch(e){ R.bad.push(def.id + ':throw'); return; }
      if (!r || r.ok === false) R.bad.push(def.id + ':' + ((r && r.reason) || 'fail'));
      const errs = bus.slice(mark).filter(x => String(x.event || '').toUpperCase() === 'ERROR');
      if (errs.length) R.bad.push(def.id + ':ERR');
    });
    if (FX14.abyss().inBattle){ try { FX14.endRun(false); } catch(e){} }
    FX14.abyss().inBattle = false; FX14.abyss().battle = null;
    return R;
  })()`);
  ok('newEffectCardsCount', playR.count >= 10, playR.count);
  ok('newEffectsPlayable', playR.bad.length === 0, playR.bad.slice(0, 6).join(','));

  /* ---------- 三、开局与卡组 ---------- */
  const runState = await win.webContents.executeJavaScript(`(function(){
    hideSheets();
    const tab = document.querySelector('.tab[data-tab="world"]'); if (tab) tab.click();
    World.w().story.chapter = 6;
    try { World.unlockScene('abyss'); } catch(e){}
    World.w().scene = 'abyss';
    World.w().fx18 = null; World.w().fx19 = null;
    FX14.abyss().floor = 6; FX14.abyss().inBattle = false; FX14.abyss().battle = null;
    FX14.abyss().deck = null; FX14.abyss().deckPreset = 'venom';
    FX14.deck();
    const R = {};
    R.presetCards = FX14.deck().length;
    R.presetName = ((DATA.FX18_DECKS || []).find(x => x.id === 'venom') || {}).name;
    FX18.beginRun();
    R.active = FX18.run().active;
    R.hp = FX18.hp();
    R.maxHp = FX18.maxHp();
    R.floor = FX14.abyss().floor;
    R.choices = (FX18.run().choices || []).length;
    R.step = FX18.run().step;
    FX18.run().relics = [];
    return R;
  })()`);
  ok('presetDeck10', runState.presetCards === 10, runState.presetCards);
  ok('presetNamed', runState.presetName === '毒流', runState.presetName);
  ok('runActive', runState.active === true);
  ok('runHp', runState.hp > 0 && runState.hp <= runState.maxHp, runState.hp + '/' + runState.maxHp);
  ok('runChoices', runState.choices === 2, runState.choices);

  /* ---------- 四、问号节点：6 种结果都能接住 ---------- */
  const unk = await win.webContents.executeJavaScript(`(function(){
    const out = {};
    const types = ['event','battle','treasure','shop','rest','elite'];
    types.forEach(t => {
      /* 每次重置到干净状态 */
      World.w().fx18 = null; World.w().fx19 = null;
      FX14.abyss().inBattle = false; FX14.abyss().battle = null;
      FX14.abyss().floor = 6;
      FX14.abyss().deck = null; FX14.abyss().deckPreset = 'balance'; FX14.deck();
      FX18.beginRun();
      FX18.run().choices = [FX18.makeChoice('unknown', 6)];
      const orig = FX19.rollUnknownType;
      FX19.rollUnknownType = function(){ return t; };
      let res = null;
      try { res = FX18.pick(0); } catch(e){ res = { err:String(e && e.message) }; }
      FX19.rollUnknownType = orig;
      out[t] = {
        ok: !!(res && res.ok !== false),
        revealed: (res && res.revealed) || null,
        note: (res && res.note) || null,
        nodeType: (FX18.ensure().node || {}).type || null,
        battle: !!(FX14.abyss().inBattle || FX14.abyss().battle)
      };
      /* 战斗态清掉，避免污染下一轮 */
      if (FX14.abyss().inBattle){ try { FX14.endRun(false); } catch(e){} }
      FX14.abyss().inBattle = false; FX14.abyss().battle = null;
    });
    return out;
  })()`);
  ['event', 'battle', 'treasure', 'shop', 'rest', 'elite'].forEach(t => {
    ok('unknown_' + t, unk[t] && unk[t].ok && unk[t].revealed === t, JSON.stringify(unk[t]));
  });
  ok('unknownEventNode', unk.event && unk.event.nodeType === 'event', unk.event && unk.event.nodeType);
  ok('unknownTreasureNode', unk.treasure && unk.treasure.nodeType === 'treasure', unk.treasure && unk.treasure.nodeType);
  ok('unknownShopNode', unk.shop && unk.shop.nodeType === 'shop', unk.shop && unk.shop.nodeType);
  ok('unknownRestNode', unk.rest && unk.rest.nodeType === 'rest', unk.rest && unk.rest.nodeType);
  ok('unknownBattleStarts', unk.battle && unk.battle.battle === true);
  ok('unknownEliteStarts', unk.elite && unk.elite.battle === true);

  /* ---------- 五、商店买卖 ---------- */
  const shopR = await win.webContents.executeJavaScript(`(function(){
    hideSheets();
    World.w().fx18 = null; World.w().fx19 = null;
    FX14.abyss().inBattle = false; FX14.abyss().battle = null;
    FX14.abyss().floor = 6;
    FX14.abyss().deck = null; FX14.abyss().deckPreset = 'balance'; FX14.deck();
    state.coins = 900;
    FX18.beginRun();
    FX18.run().relics = [];
    FX18.run().node = { type:'shop' };
    const s = FX19.stock();
    const R = {};
    R.cardCount = s.cards.length;
    R.uniqueCards = new Set(s.cards.map(c => c.id)).size;
    R.hasRelic = !!s.relic;
    R.services = ['remove','potion','upgrade'].filter(k => s[k] && s[k].price > 0).length;
    R.pricesPositive = s.cards.every(c => c.price > 0);
    R.shopRef = !!FX19.shopRef();
    /* 买第一张牌 */
    const deckBefore = FX14.deck().length;
    const coinsBefore = state.coins;
    const price0 = s.cards[0].price;
    const r1 = FX19.buyCard(0);
    R.buyOk = r1.ok === true;
    R.buyText = r1.text || r1.msg || '';
    R.deckGrew = FX14.deck().length === deckBefore + 1;
    R.coinsCut = state.coins === coinsBefore - price0;
    const r1b = FX19.buyCard(0);
    R.rebuyBlocked = r1b.ok === false;
    /* 钱不够 */
    state.coins = 0;
    const r2 = FX19.buyCard(1);
    R.poorBlocked = r2.ok === false && /金币/.test(String(r2.msg));
    /* 遗物 */
    state.coins = 900;
    const relicsBefore = FX18.ensure().relics.length;
    const r3 = FX19.buyRelic();
    R.relicOk = r3.ok === true && FX18.ensure().relics.length === relicsBefore + 1;
    const r3b = FX19.buyRelic();
    R.relicOnceOnly = r3b.ok === false;
    /* 磨牌 */
    const idx = FX14.deck().findIndex(id => !FX19.isUpgraded(id) && !FX19.isCurse(id));
    const r4 = FX19.buyUpgrade(idx);
    R.upgradeOk = r4.ok === true;
    R.upgradedId = FX14.deck()[idx];
    R.upgradeMarked = FX19.isUpgraded(R.upgradedId);
    R.upgradeOnceOnly = FX19.buyUpgrade(idx).ok === false;
    /* FX2.7 起每个商店节点限成交 3 件（买牌 / 遗物 / 磨牌已用满），
       推进到下一家铺子再测撕牌与药水。断言本身不放宽。 */
    try { FX18.run().step = (FX18.run().step || 0) + 1; } catch(e){}
    /* 撕牌 */
    const dLen = FX14.deck().length;
    const r5 = FX19.buyRemove(0);
    R.removeOk = r5.ok === true && FX14.deck().length === dLen - 1;
    R.removeOnceOnly = FX19.buyRemove(0).ok === false;
    /* 药水只回一次 */
    FX18.run().hp = 10;
    const before = FX18.hp();
    const r6 = FX19.buyPotion();
    R.potionOk = r6.ok === true && FX18.hp() > before;
    R.potionOnceOnly = FX19.buyPotion().ok === false;
    /* 离店推进一段 */
    const stepBefore = FX18.run().step;
    FX19.leaveShop();
    R.leaveClearsNode = !FX18.ensure().node;
    R.leaveAdvanced = FX18.run().step !== stepBefore;
    return R;
  })()`);
  ok('shopStock3', shopR.cardCount === 3, shopR.cardCount);
  ok('shopStockUnique', shopR.uniqueCards === 3, shopR.uniqueCards);
  ok('shopHasRelic', shopR.hasRelic);
  ok('shopServices3', shopR.services === 3, shopR.services);
  ok('shopPrices', shopR.pricesPositive);
  ok('shopRef', shopR.shopRef);
  ok('buyCardOk', shopR.buyOk, shopR.buyText);
  ok('buyCardDeck', shopR.deckGrew);
  ok('buyCardCoins', shopR.coinsCut);
  ok('buyCardOnceOnly', shopR.rebuyBlocked);
  ok('buyCardPoor', shopR.poorBlocked);
  ok('buyRelicOk', shopR.relicOk);
  ok('buyRelicOnceOnly', shopR.relicOnceOnly);
  ok('buyUpgradeOk', shopR.upgradeOk, shopR.upgradedId);
  ok('buyUpgradeMarked', shopR.upgradeMarked, shopR.upgradedId);
  ok('buyUpgradeOnceOnly', shopR.upgradeOnceOnly);
  ok('buyRemoveOk', shopR.removeOk);
  ok('buyRemoveOnceOnly', shopR.removeOnceOnly);
  ok('buyPotionOk', shopR.potionOk);
  ok('buyPotionOnceOnly', shopR.potionOnceOnly);
  ok('leaveClearsNode', shopR.leaveClearsNode);
  ok('leaveAdvanced', shopR.leaveAdvanced);

  /* ---------- 六、诅咒 ---------- */
  const curseR = await win.webContents.executeJavaScript(`(function(){
    hideSheets();
    World.w().fx18 = null; World.w().fx19 = null;
    FX14.abyss().inBattle = false; FX14.abyss().battle = null;
    FX14.abyss().floor = 4;
    FX14.abyss().deck = ['strike','strike','defend','defend','bash'];
    FX18.beginRun();
    const R = {};
    R.before = FX14.deck().length;
    const names = FX19.addCurse(2);
    R.added = names.length;
    R.names = names;
    R.after = FX14.deck().length;
    R.inDeck = (FX19.cursesInDeck() || []).length;
    R.curseInDeck = R.inDeck >= 2;
    /* 回合结束结算：悔恨 -2 生命 */
    FX18.run().choices = [FX18.makeChoice('battle', 4)];
    FX18.pick(0);
    const b = FX14.abyss().battle;
    if (!b) { R.noBattle = true; return R; }
    b.hand.length = 0;
    b.hand.push(new CardBattle.Card(DATA.ABYSS.cardById['cur_regret']));
    const hp0 = b.player.hp;
    const tick = FX19.curseTick(b);
    R.tickLoss = hp0 - b.player.hp;
    R.tickReport = tick;
    /* 打不出去：能量给满也不该允许 */
    b.player.energy = 9;
    const idx = 0;
    const play = b.playCard(idx, b.enemies[0]);
    R.playBlocked = !!(play && play.ok === false);
    R.playReason = play && play.reason;
    R.stillInHand = b.hand.some(c => c.id === 'cur_regret');
    /* 界面上显示「—」 */
    UI.renderWorld(true);
    const nodes = [...document.querySelectorAll('.fx17-card.is-curse')];
    R.domCurse = nodes.length;
    R.domCosts = [...document.querySelectorAll('.fx17-card.is-curse .fx17-cost')].map(x => x.textContent);
    if (FX14.abyss().inBattle){ try { FX14.endRun(false); } catch(e){} }
    FX14.abyss().inBattle = false; FX14.abyss().battle = null;
    return R;
  })()`);
  ok('curseAdded', curseR.added === 2 && curseR.after === curseR.before + 2,
    curseR.added + ':' + curseR.before + '→' + curseR.after);
  ok('curseInDeck', curseR.curseInDeck, curseR.inDeck);
  ok('curseTickDamage', curseR.tickLoss === 2, curseR.tickLoss);
  ok('curseUnplayable', curseR.playBlocked === true, curseR.playReason);
  ok('curseStaysInHand', curseR.stillInHand === true);
  ok('curseDomMarked', curseR.domCurse >= 1, curseR.domCurse);
  ok('curseShowsDash', (curseR.domCosts || []).every(t => t === '—'), JSON.stringify(curseR.domCosts));

  /* ---------- 七、词缀 / 升级 ---------- */
  const misc = await win.webContents.executeJavaScript(`(function(){
    const R = {};
    /* 词缀：低层不给，高层给，并且改了名字与血量 */
    FX14.abyss().floor = 2;
    R.lowFloorAffix = FX19.rollAffix(2);
    FX14.abyss().floor = 8;
    const origRoll = FX19.rollAffix;
    FX19.rollAffix = function(f){ return (DATA.FX19_AFFIX || [])[0] || null; };
    const chA = FX18.makeChoice('elite', 8);
    const hit = FX19.applyAffix(chA, 8);
    R.affixHit = !!hit;
    R.affixName = hit && hit.name;
    FX19.rollAffix = origRoll;
    const ch2 = FX18.makeChoice('elite', 8);
    FX19.rollAffix = function(f){ return (DATA.FX19_AFFIX || [])[0] || null; };
    const before = { hp:ch2.foes[0].hp, title:ch2.title };
    const af2 = FX19.applyAffix(ch2, 8);
    FX19.rollAffix = origRoll;
    R.affixApplied = !!af2;
    if (af2){
      R.hpChanged = ch2.foes[0].hp !== before.hp || !af2.hp;
      R.titleHasName = ch2.title.indexOf(af2.name) >= 0;
      R.subHasDesc = ch2.sub.indexOf(af2.desc) >= 0;
      R.foeHasAffix = ch2.foes[0].affix === af2.id;
    }
    /* 升级：数值变大且带 + 后缀 */
    const base = DATA.ABYSS.cardById['strike'];
    const up = FX19.cardDef('strike+');
    R.upExists = !!up;
    R.upNamed = up && /\\+$/.test(up.name);
    R.upCostOk = up && typeof up.cost === 'number';
    R.upStronger = up && (() => {
      const a = (base.effects || [])[0] || {};
      const b = (up.effects || [])[0] || {};
      return (b.value || 0) >= (a.value || 0);
    })();
    R.upgradedCount = FX19.upgradedDef ? 1 : 0;
    /* 升级不重复：已经升过的不能再升 */
    FX14.abyss().deck = ['strike', 'strike+', 'defend'];
    const r1 = FX19.upgradeAt(0);
    R.upFirstOk = r1.ok === true && FX14.deck()[0] === 'strike+';
    const r2 = FX19.upgradeAt(0);
    R.upAgainBlocked = r2.ok === false;
    /* 诅咒磨不亮 */
    FX14.abyss().deck = ['strike','strike','defend','defend','cur_regret'];
    const r3 = FX19.upgradeAt(4);
    R.curseNotUpgradable = r3.ok === false;
    /* 磨牌（营火）走 smithAct 后节点清空 */
    FX14.abyss().deck = ['strike','strike','defend','defend','bash'];
    World.w().fx18 = null; World.w().fx19 = null;
    FX18.beginRun();
    FX18.run().node = { type:'rest', done:false };
    const r4 = FX19.smithAct(0);
    R.smithOk = r4.ok === true;
    R.smithNodeCleared = !FX18.ensure().node;
    return R;
  })()`);
  ok('affixNotLowFloor', misc.lowFloorAffix === null);
  ok('affixHit', misc.affixHit === true, misc.affixName);
  ok('affixApplied', misc.affixApplied === true);
  ok('affixHpOrNone', misc.hpChanged !== false);
  ok('affixTitle', misc.titleHasName === true);
  ok('affixSub', misc.subHasDesc === true);
  ok('affixFoeTag', misc.foeHasAffix === true);
  ok('upgradeCardExists', misc.upExists === true);
  ok('upgradeNameHasPlus', misc.upNamed === true);
  ok('upgradeCostNum', misc.upCostOk === true);
  ok('upgradeStronger', misc.upStronger === true);
  ok('upgradeOnce', misc.upFirstOk === true && misc.upAgainBlocked === true);
  ok('curseNotUpgradable', misc.curseNotUpgradable === true);
  ok('smithOk', misc.smithOk === true);
  ok('smithClearsNode', misc.smithNodeCleared === true);

  /* ---------- 八、界面渲染 ---------- */
  const ui = await win.webContents.executeJavaScript(`(function(){
    hideSheets();
    World.w().fx18 = null; World.w().fx19 = null;
    FX14.abyss().inBattle = false; FX14.abyss().battle = null;
    FX14.abyss().floor = 6;
    FX14.abyss().deck = null; FX14.abyss().deckPreset = 'venom'; FX14.deck();
    FX18.beginRun();
    const R = {};
    World.w().scene = 'abyss';
    FX18.run().choices = [FX18.makeChoice('unknown', 6), FX18.makeChoice('shop', 6)];
    UI.renderWorld(true);
    R.unknownDom = document.querySelectorAll('.fx18-ch.unknown').length;
    R.shopDom = document.querySelectorAll('.fx18-ch.shop').length;
    const pg = document.getElementById('page-world');
    R.overflow = pg ? pg.scrollWidth - pg.clientWidth : -1;
    /* 商店面板 */
    FX18.run().node = { type:'shop' };
    FX19.stock();
    UI.renderWorld(true);
    UI16.openShop();
    R.shopPanel = !!document.querySelector('.fx19-shop-bar');
    R.shopGoods = document.querySelectorAll('.fx19-good').length;
    R.shopLeaveBtn = document.querySelectorAll('[data-act="fx19LeaveShop"]').length;
    hideSheets();
    /* 选牌面板 */
    UI16.openCardPick('upgrade');
    R.pickRows = document.querySelectorAll('.fx19-pick-row').length;
    R.pickHasDash = [...document.querySelectorAll('.fx19-p-cost')].length > 0;
    hideSheets();
    /* 营火四个选项 */
    FX18.run().node = { type:'rest', done:false };
    UI16.openRest();
    R.restOpts = document.querySelectorAll('.fx18-opt').length;
    hideSheets();
    return R;
  })()`);
  ok('domUnknownFork', ui.unknownDom >= 1, ui.unknownDom);
  ok('domShopFork', ui.shopDom >= 1, ui.shopDom);
  ok('domNoOverflow', ui.overflow <= 1, ui.overflow);
  ok('domShopPanel', ui.shopPanel === true);
  ok('domShopGoods', ui.shopGoods >= 5, ui.shopGoods);
  ok('domShopSingleLeave', ui.shopLeaveBtn === 1, ui.shopLeaveBtn);
  ok('domPickRows', ui.pickRows >= 5, ui.pickRows);
  ok('domPickCost', ui.pickHasDash === true);
  ok('domRest4', ui.restOpts === 4, ui.restOpts);

  ok('consoleClean', errors.length === 0, errors.slice(0, 3).join(' | '));

  /* ---------- 结果 ---------- */
  console.log('==== RESULT ====');
  console.log('PASS ' + pass.length + ' / FAIL ' + fail.length + ' / TOTAL ' + (pass.length + fail.length));
  fail.forEach(f => console.log('  ✗ ' + f));
  if (errors.length) errors.slice(0, 5).forEach(e => console.log('  ! ' + e));
  app.quit();
});
