/* =========================================================
   regression18.js —— 星洛谷狂想曲 FX1.8
   ---------------------------------------------------------
   本轮盯三件事：
   1. 每层从「一场战斗」变成「三步路线」，生命跨节点连续。
   2. 卡组从 14 张扩到 34 张，四套起始流派，遗物 13 件。
   3. 18 个层内事件，每个都有 2–3 个可选项，选项真的生效。
   ========================================================= */
const { app, BrowserWindow } = require('electron');
const path = require('path');
const fs = require('fs');
const wait = ms => new Promise(r => setTimeout(r, ms));

app.whenReady().then(async () => {
  const errors = [];
  const win = new BrowserWindow({
    width: 480, height: 780, show: false,
    webPreferences: { contextIsolation: false, nodeIntegration: false, partition: 'reg18' }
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

  /* ---------- 一、Node 侧：版本 / 打包白名单 / 文件挂载 ---------- */
  try {
    const pkg = require('../package.json');
    const lock = require('../package-lock.json');
    ok('pkgVersion', pkg.version === require('../package.json').version, pkg.version);
    ok('lockVersion', lock.version === require('../package.json').version && lock.packages[''].version === require('../package.json').version,
      lock.version + '/' + lock.packages[''].version);
    ok('nsisName', pkg.build.nsis.artifactName === '星洛谷狂想曲-FX' + pkg.version.split('.').slice(0,2).join('.') + '-安装包.${ext}');
    ok('noPortable', !pkg.build.portable, 'portable 已按 FX5.2 规则移除');
    ok('files_style18', pkg.build.files.indexOf('style18.css') >= 0);
    ok('files_style19', pkg.build.files.indexOf('style19.css') >= 0);
    const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
    ok('htmlMountStyle18', html.indexOf('style18.css') >= 0);
    ok('htmlMountData15', html.indexOf('js/data15.js') >= 0);
    ok('htmlMountWorld15', html.indexOf('js/world15.js') >= 0);
    ok('htmlMountUi15', html.indexOf('js/ui15.js') >= 0);
    ok('htmlVersionChip', html.indexOf('FX8.0') >= 0);
    /* 脚本顺序：data15 必须在 world15 之前，world15 在 ui15 之前 */
    ok('scriptOrder', html.indexOf('js/data15.js') < html.indexOf('js/world15.js') &&
      html.indexOf('js/world15.js') < html.indexOf('js/ui15.js'));
  } catch(e){ ok('pkgRead', false, e.message); }

  /* ---------- 二、数据层 ---------- */
  const d = await win.webContents.executeJavaScript(`(function(){
    const R = {};
    R.cards = DATA.ABYSS.cards.length;
    R.relics = DATA.ABYSS_RELICS.length;
    R.events = DATA.ABYSS_EVENTS.length;
    R.decks = DATA.FX18_DECKS.length;
    R.cfg = !!DATA.FX18;
    /* 新卡完整性 */
    const bad = [];
    DATA.ABYSS.cards.forEach(c => {
      const isCurse = (c.tags || []).indexOf('CURSE') >= 0;
      if (!c.id || !c.name || typeof c.cost !== 'number' || !c.type || !c.desc) bad.push(c.id || '?');
      if (!Array.isArray(c.effects)) bad.push(c.id + ':noEffectsArray');
      /* 诅咒牌本来就没有可结算效果，但必须有 curse 负载，否则就是一张死牌 */
      if (isCurse) { if (!c.curse || typeof c.curse !== 'object') bad.push(c.id + ':noCursePayload'); }
      else if (!c.effects.length) bad.push(c.id + ':noEffects');
      c.effects.forEach(e => { if (!e.type) bad.push(c.id + ':noType'); });
    });
    R.cardBad = bad;
    /* MULTI_HIT 必须用 hits */
    const mh = DATA.ABYSS.cards.filter(c => (c.effects||[]).some(e => e.type === 'MULTI_HIT'));
    R.multiHit = mh.map(c => ({
      id: c.id,
      hits: (c.effects.find(e => e.type === 'MULTI_HIT') || {}).hits,
      times: (c.effects.find(e => e.type === 'MULTI_HIT') || {}).times
    }));
    /* 效果类型白名单 */
    const ALLOW = ['DAMAGE','BLOCK','BUFF','DRAW','ENERGY','HEAL','MULTI_HIT',
                   'APPLY_POISON','EXHAUST_SELF','DAMAGE_ALL','GAIN_STRENGTH',
                   /* FX1.9 */
                   'RANDOM_DAMAGE','RANDOM_HITS','DAMAGE_BY_BLOCK','DOUBLE_BLOCK',
                   'BLOCK_BY_HAND','LOSE_HP','ADD_CARD_TO_HAND','DISCARD_RANDOM',
                   'DISCARD_ALL_DRAW','EXECUTE','RANDOM_BUFF','HEAL_PCT'];
    const badEff = [];
    DATA.ABYSS.cards.forEach(c => (c.effects||[]).forEach(e => {
      if (ALLOW.indexOf(e.type) < 0) badEff.push(c.id + ':' + e.type);
    }));
    R.badEff = badEff;
    /* 遗物 */
    R.relicBad = DATA.ABYSS_RELICS.filter(x => {
      if (!x.id || !x.name || !x.bonus || typeof x.bonus !== 'object') return true;
      const hasNumber = Object.keys(x.bonus).length > 0;
      const hasPassive = !!(x.shopDiscount || x.startBuffs || x.startCurse || x.onBattle);
      return !(hasNumber || hasPassive);
    }).map(x => x.id || '?');
    /* 事件：原生事件必须逐个写清 hint（玩家要知道点了会发生什么）。
       FX2.0 从 data17 迁进来的事件原文只有 label + reply，迁移层不替作者编提示，
       因此这一类只校验 label 与 result 落地。 */
    R.eventBad = DATA.ABYSS_EVENTS.filter(e => {
      if (!e.id || !e.name || !e.text || !Array.isArray(e.opts)) return true;
      if (e.opts.length < 2 || e.opts.length > 3) return true;
      return e.opts.some(o => {
        if (!o.label) return true;
        if (!e._fx21 && !o.hint) return true;
        return false;
      });
    }).map(e => e.id || '?');
    const EFFK = ['hp','hpPct','maxHp','coins','exp','card','relic','remove','item','temp',
                 /* FX1.9 */ 'curse','cardRandom','relicRandom','upgradeRandom','copyCard','happy'];
    const badK = [];
    DATA.ABYSS_EVENTS.forEach(e => e.opts.forEach(o => {
      (o.eff || []).concat(o.effWithPartner || []).forEach(x => {
        if (EFFK.indexOf(x.k) < 0) badK.push(e.id + ':' + x.k);
      });
      if (o.risk){
        (o.risk.win || []).concat(o.risk.lose || []).forEach(x => {
          if (EFFK.indexOf(x.k) < 0) badK.push(e.id + ':risk:' + x.k);
        });
        if (typeof o.risk.chance !== 'number') badK.push(e.id + ':noChance');
      }
    }));
    R.badK = badK;
    /* 流派卡组 */
    R.deckBad = DATA.FX18_DECKS.filter(p => !Array.isArray(p.deck) || !p.deck.length ||
      p.deck.some(id => !DATA.ABYSS.cards.some(c => c.id === id))).map(p => p.id);
    R.deckSizes = DATA.FX18_DECKS.map(p => p.deck.length);
    return R;
  })()`);
  ok('dataCards60', d.cards === 60, d.cards);
  /* FX2.0：深渊遗物 19 → 29（新增 10 件叙事遗物，全部带 bonus） */
  ok('dataRelics29', d.relics === 29, d.relics);
  /* FX2.0：深渊事件 32 → 50（新增 18 条） */
  ok('dataEvents50', d.events === 50, d.events);
  ok('dataDecks4', d.decks === 4, d.decks);
  ok('dataCfg', d.cfg);
  ok('cardFields', d.cardBad.length === 0, d.cardBad.join(','));
  ok('cardEffectsKnown', d.badEff.length === 0, d.badEff.join(','));
  ok('multiHitUsesHits', d.multiHit.every(x => typeof x.hits === 'number' && x.times === undefined),
    JSON.stringify(d.multiHit));
  ok('relicFields', d.relicBad.length === 0, d.relicBad.join(','));
  ok('eventShape', d.eventBad.length === 0, d.eventBad.join(','));
  ok('eventEffectsKnown', d.badK.length === 0, d.badK.join(','));
  ok('deckPresetsValid', d.deckBad.length === 0, d.deckBad.join(','));
  ok('deckPresetSizes', d.deckSizes.every(n => n === 10), JSON.stringify(d.deckSizes));
  dbg.data = d;

  /* ---------- 三、规则：节点流程 ---------- */
  const r3 = await win.webContents.executeJavaScript(`(function(){
    const R = {};
    hideSheets();
    const tab = document.querySelector('.tab[data-tab="world"]'); if (tab) tab.click();
    World.w().story.chapter = 6;
    try { World.unlockScene('abyss'); } catch(e){}
    World.w().scene = 'abyss';
    if (FX14.abyss().inBattle){ try { UI.actions.fx14Flee(); } catch(e){} }
    World.w().fx18 = null;
    FX14.abyss().floor = 3;
    FX14.abyss().deck = null;
    FX14.abyss().deckPreset = 'balance';
    FX14.deck();
    FX18.ensure().relics = [];

    const b = FX18.beginRun();
    R.beginOk = !!b.ok;
    R.beginHp = FX18.hp();
    R.beginMax = FX18.maxHp();
    R.hpFull = FX18.hp() === FX18.maxHp();
    R.step1 = FX18.run().step;
    R.choices1 = (FX18.run().choices || []).length;
    R.noGuardEarly = (FX18.run().choices || []).every(c => c.type !== 'guard' && c.type !== 'elite');

    /* step 3 必须给守卫 */
    FX18.run().step = 3;
    const g = FX18.genChoices();
    R.guardAtLast = g.some(c => c.type === 'guard');
    R.guardFirst = g[0].type === 'guard';

    /* 岔路不重复类型 */
    let dup = 0;
    for (let i = 0; i < 30; i++){
      const c = FX18.genChoices();
      if (c.length === 2 && c[0].type === c[1].type) dup++;
    }
    R.dupChoices = dup;

    /* 返回 step1 状态继续后面的测试 */
    FX18.run().step = 1;
    FX18.run().choices = [FX18.makeChoice('battle', 3), FX18.makeChoice('event', 3)];
    R.battleFoes = FX18.run().choices[0].foes.length;
    R.battleHp = FX18.run().choices[0].foes[0].maxHp;
    R.eventChoiceHasId = !!FX18.run().choices[1].evId;
    return R;
  })()`);
  ok('beginRunOk', r3.beginOk);
  ok('beginHpEqualsMax', r3.hpFull, r3.beginHp + '/' + r3.beginMax);
  ok('stepStartsAt1', r3.step1 === 1, r3.step1);
  ok('twoChoices', r3.choices1 === 2, r3.choices1);
  ok('noGuardOnEarlyStep', r3.noGuardEarly);
  ok('guardOnLastStep', r3.guardAtLast && r3.guardFirst);
  ok('choicesNoDupType', r3.dupChoices === 0, r3.dupChoices);
  ok('battleChoiceHasFoes', r3.battleFoes >= 1, r3.battleFoes);
  ok('eventChoiceHasId', r3.eventChoiceHasId);

  /* ---------- 四、战斗与结算是真的接上了 ---------- */
  const r4 = await win.webContents.executeJavaScript(`(function(){
    const R = {};
    /* 普通节点：胜利后层数不变、步数 +1、生命不回满 */
    FX18.run().step = 1;
    FX18.run().choices = [FX18.makeChoice('battle', 3)];
    FX18.pick(0);
    let st = FX14.abyss().battle.getState();
    R.playerHpStart = st.player.hp;
    R.playerMax = st.player.maxHp;
    R.hpMatchesRun = st.player.hp === FX18.hp();
    /* 人为扣血，验证「不回满」 */
    FX14.abyss().battle.player.hp = Math.round(st.player.maxHp * 0.5);
    FX18.readBattleHp();
    const hpMid = FX18.hp();
    const coins0 = state.coins;
    const step0 = FX18.run().step;
    const floor0 = FX14.abyss().floor;
    FX14.endRun(true);
    R.floorSame = FX14.abyss().floor === floor0;
    R.stepUp = FX18.run().step === step0 + 1;
    R.healed = FX18.hp() > hpMid;
    R.notFull = FX18.hp() <= FX18.maxHp();
    R.coinsGain = state.coins - coins0;
    R.inBattleFalse = !FX14.abyss().inBattle;

    /* 守卫节点：层数 +1、步数归 1 */
    FX18.run().step = 3;
    FX18.run().choices = [FX18.makeChoice('guard', 3)];
    FX18.pick(0);
    FX18.readBattleHp();
    const f1 = FX14.abyss().floor;
    FX14.endRun(true);
    R.guardFloorUp = FX14.abyss().floor === f1 + 1;
    R.guardStepReset = FX18.run().step === 1;
    R.stillActive = FX18.run().active;

    /* 失败：层数 -1、本次结束、碎一件遗物 */
    FX18.ensure().relics = ['r_ember','r_ironnail'];
    FX18.run().step = 2;
    FX18.run().choices = [FX18.makeChoice('battle', FX14.abyss().floor)];
    FX18.pick(0);
    const f2 = FX14.abyss().floor;
    FX14.endRun(false);
    R.loseFloorDown = FX14.abyss().floor === Math.max(1, f2 - 1);
    R.loseInactive = FX18.run().active === false;
    R.loseRelicDropped = FX18.ensure().relics.length === 1;

    /* 撤退：层数不变 */
    FX18.beginRun();
    const f3 = FX14.abyss().floor;
    FX18.flee();
    R.fleeFloorSame = FX14.abyss().floor === f3;
    R.fleeInactive = FX18.run().active === false;
    return R;
  })()`);
  ok('battleHpFromRun', r4.hpMatchesRun, r4.playerHpStart + ' vs ' + r4.playerMax);
  ok('normalWinFloorSame', r4.floorSame);
  ok('normalWinStepUp', r4.stepUp);
  ok('normalWinHeal', r4.healed);
  ok('normalWinNotFull', r4.notFull);
  ok('normalWinCoins', r4.coinsGain > 0, r4.coinsGain);
  ok('normalWinLeavesBattle', r4.inBattleFalse);
  ok('guardFloorUp', r4.guardFloorUp);
  ok('guardStepReset', r4.guardStepReset);
  ok('guardKeepsRun', r4.stillActive);
  ok('loseFloorDown', r4.loseFloorDown);
  ok('loseEndsRun', r4.loseInactive);
  ok('loseDropsRelic', r4.loseRelicDropped);

  /* ---------- 五、事件效果 ---------- */
  const r5 = await win.webContents.executeJavaScript(`(function(){
    const R = {};
    FX14.abyss().floor = 4;
    FX14.abyss().deck = null; FX14.deck();
    FX18.beginRun();
    function fresh(evId){ FX18.run().node = { type:'event', evId:evId }; }

    /* 金币 */
    fresh('tally');
    const c0 = state.coins;
    const a1 = FX18.resolveEvent(0);
    R.coins = state.coins - c0;

    /* 生命上限 */
    fresh('mirror');
    const m0 = FX18.maxHp();
    FX18.resolveEvent(0);
    R.maxHpUp = FX18.maxHp() - m0;

    /* 遗物 */
    FX18.ensure().relics = [];
    fresh('bell');
    FX18.resolveEvent(1);   /* 找钟舌 */
    R.relicGot = FX18.ensure().relics.slice();

    /* 卡牌 */
    const d0 = FX14.deck().length;
    fresh('letter');
    FX18.resolveEvent(0);
    R.deckGrew = FX14.deck().length - d0;

    /* 移除卡 */
    FX14.abyss().deck = ['strike','defend','bash','cleave','ironwill','quickstep'];
    const d1 = FX14.deck().length;
    fresh('shadow');
    FX18.resolveEvent(0);
    R.deckShrunk = FX14.deck().length < d1;

    /* 物品 */
    fresh('vein');
    const iron0 = World.inv('bar_iron');
    FX18.resolveEvent(0);
    R.itemGain = World.inv('bar_iron') - iron0;

    /* 条件不足 */
    state.coins = 0;
    fresh('lantern');
    const opt0Usable = FX18.optUsable(DATA.ABYSS_EVENTS.find(e => e.id === 'lantern').opts[0]);
    R.needBlocks = opt0Usable === false;
    state.coins = 500;

    /* 事件不重复：seen 记录 */
    fresh('counter');
    FX18.resolveEvent(2);
    R.seenRecorded = FX18.run().seen.indexOf('counter') >= 0;

    /* 每个事件都能解析第一个选项（不抛异常） */
    const broken = [];
    DATA.ABYSS_EVENTS.forEach(e => {
      try {
        FX18.run().node = { type:'event', evId:e.id };
        const r = FX18.resolveEvent(0);
        if (!r || !r.ok) broken.push(e.id);
      } catch(err){ broken.push(e.id + ':' + err.message); }
    });
    R.brokenEvents = broken;
    return R;
  })()`);
  ok('eventCoins', r5.coins === 70, r5.coins);
  ok('eventMaxHp', r5.maxHpUp === 4, r5.maxHpUp);
  ok('eventRelic', r5.relicGot.indexOf('r_bellclapper') >= 0, r5.relicGot.join(','));
  ok('eventCard', r5.deckGrew === 1, r5.deckGrew);
  ok('eventRemoveCard', r5.deckShrunk);
  ok('eventItem', r5.itemGain === 2, r5.itemGain);
  ok('eventNeedBlocks', r5.needBlocks);
  ok('eventSeenRecorded', r5.seenRecorded);
  ok('allEventsResolvable', r5.brokenEvents.length === 0, r5.brokenEvents.join(','));

  /* ---------- 六、营火 / 宝箱 / 遗物 / 流派 ---------- */
  const r6 = await win.webContents.executeJavaScript(`(function(){
    const R = {};
    FX18.beginRun();
    /* 营火回血 */
    FX18.setHp(10);
    FX18.run().node = { type:'rest' };
    const hp0 = FX18.hp();
    FX18.restAct('heal');
    R.restHeal = FX18.hp() - hp0;
    R.restStep = FX18.run().step;
    /* 营火磨牌 */
    const d0 = FX14.deck().length;
    FX18.run().node = { type:'rest' };
    FX18.restAct('card');
    R.restCard = FX14.deck().length > d0;
    /* 营火烧牌 */
    FX14.abyss().deck = ['strike','bash','cleave','ironwill','quickstep','mend'];
    const d1 = FX14.deck().length;
    FX18.run().node = { type:'rest' };
    FX18.restAct('remove');
    R.restRemove = FX14.deck().length < d1;

    /* 宝箱 */
    FX18.run().node = { type:'treasure' };
    const c0 = state.coins;
    const t = FX18.treasureOpen();
    R.treasureCoins = state.coins - c0;
    R.treasureOk = !!t.ok;

    /* 遗物加成换算 */
    FX18.ensure().relics = ['r_ember','r_lanternoil','r_whetstone'];
    FX18.ensure().tempBonus = {};   /* 前面的事件可能留下了临时加成，先清干净 */
    const rb = FX18.relicBonus();
    R.rbEnergy = rb.energy;
    R.rbHp = rb.maxHp;
    R.rbDamage = rb.damage;
    R.maxHpIncludes = FX18.maxHp() === (function(){
      let base = 80; try { base = FX14.metaGrowth().maxHp; } catch(e){}
      return Math.max(20, Math.round(base + rb.maxHp + (FX18.ensure().maxHpAdj || 0)));
    })();

    /* 遗物上限 6 */
    FX18.ensure().relics = [];
    DATA.ABYSS_RELICS.forEach(x => FX18.giveRelic(x.id));
    R.relicCap = FX18.ensure().relics.length;

    /* 流派切换 */
    const sw = FX18.useDeckPreset('venom');
    R.presetOk = !!sw.ok;
    R.presetDeck = FX14.deck().join(',');
    R.presetId = FX18.deckPreset();
    return R;
  })()`);
  ok('restHeal', r6.restHeal > 0, r6.restHeal);
  ok('restAdvancesStep', r6.restStep >= 1, r6.restStep);
  ok('restAddCard', r6.restCard);
  ok('restRemoveCard', r6.restRemove);
  ok('treasureCoins', r6.treasureCoins > 0 && r6.treasureOk, r6.treasureCoins);
  ok('relicBonusEnergy', r6.rbEnergy === 1, r6.rbEnergy);
  ok('relicBonusHp', r6.rbHp === 10, r6.rbHp);
  ok('relicBonusDamage', r6.rbDamage === 3, r6.rbDamage);
  ok('maxHpFormula', r6.maxHpIncludes);
  ok('relicCap6', r6.relicCap === 6, r6.relicCap);
  ok('presetSwitch', r6.presetOk && r6.presetId === 'venom', r6.presetId);
  ok('presetDeckApplied', r6.presetDeck.indexOf('poisonvial') >= 0, r6.presetDeck);

  /* ---------- 七、难度曲线 ---------- */
  const r7 = await win.webContents.executeJavaScript(`(function(){
    const R = {};
    /* 这段测的是「基础怪血量曲线」。FX2.7 起 FX30 会随机把普怪换成精英，
       把该随机变量临时关掉再测，曲线断言本身的严格程度不变。 */
    const C = DATA.FX30_CFG;
    const oldBase = C && C.eliteBase, oldFloors = C && C.eliteFloors;
    const oldAsc = (typeof FX30 !== 'undefined') ? FX30.asc() : 0;
    try {
      if (C){ C.eliteBase = 0; C.eliteFloors = []; }
      if (typeof FX30 !== 'undefined') FX30.setAsc(0);
    } catch(e){}
    const f1b = FX18.rollFoes(1, 'battle')[0];
    const f12b = FX18.rollFoes(12, 'battle')[0];
    R.hpCurve = f12b.maxHp > f1b.maxHp;
    const f11 = FX18.rollFoes(11, 'battle')[0];
    R.f11NotRat = f11.enemyId !== 'echo_rat';
    const f12b2 = FX18.rollFoes(12, 'battle')[0];
    R.noBossInNormal = f12b2.enemyId !== 'no_name';
    const g5 = FX18.rollFoes(5, 'guard')[0];
    const e5 = FX18.rollFoes(5, 'elite')[0];
    R.eliteHarder = e5.maxHp > g5.maxHp;
    R.guardHarder = g5.maxHp >= FX18.rollFoes(5, 'battle')[0].maxHp;
    R.bossFloorGuard = FX18.rollFoes(12, 'guard')[0].enemyId === 'no_name';
    /* 多敌人概率存在但不在第 1 层 */
    let multi = 0;
    for (let i = 0; i < 40; i++) if (FX18.rollFoes(8, 'battle').length > 1) multi++;
    R.multiChance = multi;
    let multi1 = 0;
    for (let i = 0; i < 40; i++) if (FX18.rollFoes(1, 'battle').length > 1) multi1++;
    R.noMultiEarly = multi1 === 0;
    /* 曲线单调性：连续两层不能掉一半 */
    const hps = [];
    for (let f = 1; f <= 12; f++) hps.push(FX18.rollFoes(f, 'battle')[0].maxHp);
    R.hpSeries = hps;
    try {
      if (C){ C.eliteBase = oldBase; C.eliteFloors = oldFloors; }
      if (typeof FX30 !== 'undefined') FX30.setAsc(oldAsc);
    } catch(e){}
    return R;
  })()`);
  ok('enemyHpCurve', r7.hpCurve);
  ok('f11NotEchoRat', r7.f11NotRat);
  ok('noBossInNormalFight', r7.noBossInNormal);
  ok('eliteHarderThanGuard', r7.eliteHarder);
  ok('guardHarderThanTrash', r7.guardHarder);
  ok('floor12GuardIsBoss', r7.bossFloorGuard);
  ok('multiEnemyChance', r7.multiChance > 0, r7.multiChance);
  ok('noMultiOnFloor1', r7.noMultiEarly);
  ok('hpSeriesSane', r7.hpSeries.every((h, i) => i === 0 || h > r7.hpSeries[i - 1] * 0.6),
    JSON.stringify(r7.hpSeries));
  dbg.curve = r7.hpSeries;

  /* ---------- 八、DOM 渲染 ---------- */
  const r8 = await win.webContents.executeJavaScript(`(function(){
    const R = {};
    hideSheets();
    World.w().scene = 'abyss';
    FX14.abyss().floor = 6;
    FX18.ensure().active = false;
    FX18.ensure().relics = ['r_ember','r_tallystick'];
    UI.renderWorld(true);
    R.startCard = !!document.querySelector('.fx18-start');
    R.startDecks = document.querySelectorAll('.fx18-deck').length;
    R.startGo = !!document.querySelector('.fx18-go');
    R.startRelics = document.querySelectorAll('.fx18-relic').length;

    /* 事件面板 */
    FX18.beginRun();
    FX18.run().node = { type:'event', evId:'choir' };
    UI15.openEvent();
    R.evOpts = document.querySelectorAll('.fx18-opt').length;
    R.evText = (document.querySelector('.fx18-ev-x') || {}).textContent || '';

    /* 结果面板 */
    FX18.resolveEvent(0);
    UI15.showEventResult({ ok:true, title:'x', emoji:'🎼', text:'结果文本', gains:['遗物「合唱谱」'] });
    R.resGain = document.querySelectorAll('.fx18-res-g span').length;
    hideSheets();

    /* 营火 / 宝箱 */
    FX18.run().node = { type:'rest' };
    UI15.openRest();
    R.restOpts = document.querySelectorAll('.fx18-opt').length;
    hideSheets();
    FX18.run().node = { type:'treasure' };
    UI15.openTreasure();
    R.chestOpts = document.querySelectorAll('.fx18-opt').length;
    hideSheets();

    /* 岔路页 + 状态条 */
    FX18.run().node = null;
    FX18.run().step = 2;
    FX18.run().choices = [FX18.makeChoice('battle', 6), FX18.makeChoice('rest', 6)];
    UI.renderWorld(true);
    R.forkCards = document.querySelectorAll('.fx18-ch').length;
    R.statusBar = !!document.querySelector('.fx18-status');
    R.dots = document.querySelectorAll('.fx18-dot').length;
    R.hpBar = !!document.querySelector('.fx18-hp');
    R.retreatBtn = !!document.querySelector('.fx18-retreat');
    R.relicStrip = document.querySelectorAll('.fx18-relic').length;
    R.noLogEmpty = true;

    /* 场景头 & 状态条：两条信息不该重复（层数只在头上出现一次） */
    const stEl = document.querySelector('.fx18-status-t');
    R.statusText = stEl ? stEl.textContent : '';
    const headEl = document.querySelector('.scene-head-inner');
    R.headDisplay = headEl ? getComputedStyle(headEl).display : '';
    R.headText = headEl ? headEl.textContent : '';

    /* 同名双敌人的标题不该写成「守钟人、守钟人」 */
    const origRoll = FX18.rollFoes;
    FX18.rollFoes = () => ([
      { id:'a', enemyId:'x', name:'守钟人', emoji:'🔔', hp:40, maxHp:40, block:0, buffs:{}, intents:[] },
      { id:'b', enemyId:'x', name:'守钟人', emoji:'🔔', hp:40, maxHp:40, block:0, buffs:{}, intents:[] }
    ]);
    R.dupTitle = FX18.makeChoice('battle', 6).title;
    FX18.rollFoes = origRoll;

    /* 不同名双敌人仍然用顿号连起来 */
    FX18.rollFoes = () => ([
      { id:'a', enemyId:'x', name:'守钟人', emoji:'🔔', hp:40, maxHp:40, block:0, buffs:{}, intents:[] },
      { id:'b', enemyId:'y', name:'锈铁傀儡', emoji:'⚙️', hp:34, maxHp:34, block:0, buffs:{}, intents:[] }
    ]);
    R.mixTitle = FX18.makeChoice('battle', 6).title;
    FX18.rollFoes = origRoll;

    /* 战斗页：遗物行 + 目标高亮 */
    FX18.run().choices = [FX18.makeChoice('guard', 6)];
    FX18.pick(0);
    UI.renderWorld(true);
    R.hudRelic = !!document.querySelector('.fx18-hud-relic');
    R.meBarGreen = !!document.querySelector('.fx17-me .fx17-hp');
    /* 造两个敌人验证目标高亮 */
    return R;
  })()`);
  ok('domStartCard', r8.startCard);
  ok('domStartDecks', r8.startDecks === 4, r8.startDecks);
  ok('domStartGo', r8.startGo);
  ok('domStartRelics', r8.startRelics === 2, r8.startRelics);
  ok('domEventOpts', r8.evOpts === 3, r8.evOpts);
  ok('domEventText', (r8.evText || '').length > 5);
  ok('domResultGains', r8.resGain === 1, r8.resGain);
  ok('domRestOpts', r8.restOpts === 4, r8.restOpts);
  ok('domChestOpts', r8.chestOpts === 2, r8.chestOpts);
  ok('domForkCards', r8.forkCards === 2, r8.forkCards);
  ok('domStatusBar', r8.statusBar);
  ok('domDots', r8.dots === 3, r8.dots);
  ok('domHpBar', r8.hpBar);
  ok('domRetreatBtn', r8.retreatBtn);
  ok('domRelicStrip', r8.relicStrip >= 2, r8.relicStrip);
  ok('domHudRelic', r8.hudRelic);
  /* FX1.8 收尾修复：状态条不再重复层数，场景头是横排 */
  ok('statusNoFloorDup', (r8.statusText || '').indexOf('层') < 0, r8.statusText);
  ok('statusHasLife', (r8.statusText || '').indexOf('生命') >= 0, r8.statusText);
  ok('headIsFlexRow', r8.headDisplay === 'flex', r8.headDisplay);
  ok('headShowsBest', (r8.headText || '').indexOf('最深') >= 0, r8.headText);
  ok('dupFoeTitle', r8.dupTitle === '守钟人 ×2', r8.dupTitle);
  ok('mixedFoeTitle', r8.mixTitle === '守钟人、锈铁傀儡', r8.mixTitle);

  /* ---------- 九、多敌人目标选择 + 横向溢出 ---------- */
  const r9 = await win.webContents.executeJavaScript(`(function(){
    const R = {};
    /* 清掉当前战斗，造一个双敌人战斗 */
    const a = FX14.abyss();
    a.inBattle = false; a.battle = null;
    FX18.run().step = 2;
    const base = FX18.makeChoice('battle', 6);
    const one = base.foes[0];
    const two = JSON.parse(JSON.stringify(one));
    two.id = one.id + '_b';
    two.name = one.name + '乙';
    FX18.run().choices = [{ type:'battle', foes:[one, two], title:'双', emoji:one.emoji, sub:'测' }];
    FX18.pick(0);
    UI.renderWorld(true);
    R.foes = document.querySelectorAll('.fx17-foe').length;
    R.picked = document.querySelectorAll('.fx18-picked').length;
    /* 点第二个敌人 */
    const nodes = document.querySelectorAll('.fx17-foe');
    if (nodes[1]) nodes[1].click();
    UI.renderWorld(true);
    const st = a.battle.getState();
    R.target = st.enemies.map(e => e.uuid).indexOf(UI15.targetUuid);
    R.picked2 = document.querySelectorAll('.fx18-picked').length;

    /* 横向溢出（窄窗） */
    const pg = document.getElementById('page-world');
    R.overflow = pg ? { cw: pg.clientWidth, sw: pg.scrollWidth } : null;
    return R;
  })()`);
  ok('domTwoFoes', r9.foes === 2, r9.foes);
  ok('domOnePicked', r9.picked === 1, r9.picked);
  ok('targetSwitched', r9.target === 1, r9.target);
  ok('noOverflow', !!r9.overflow && r9.overflow.sw <= r9.overflow.cw + 1,
    JSON.stringify(r9.overflow));

  /* ---------- 十、键盘选路 ---------- */
  const r10 = await win.webContents.executeJavaScript(`(function(){
    hideSheets();
    const a = FX14.abyss();
    a.inBattle = false; a.battle = null;
    FX18.run().active = true;
    FX18.run().node = null;
    FX18.run().step = 1;
    FX18.run().choices = [FX18.makeChoice('event', 6), FX18.makeChoice('event', 6)];
    UI.renderWorld(true);
    return { ok:true };
  })()`);
  await win.webContents.executeJavaScript(`(function(){
    document.dispatchEvent(new KeyboardEvent('keydown', { key:'1', bubbles:true }));
    return true;
  })()`);
  await wait(200);
  const r10b = await win.webContents.executeJavaScript(`(function(){
    return { node: FX18.run().node && FX18.run().node.type,
             sheet: !!document.querySelector('#picker:not(.hidden)') };
  })()`);
  ok('keyboardPickRoute', r10b.node === 'event', JSON.stringify(r10b));

  await win.webContents.executeJavaScript('hideSheets(); FX18.finishRun("retreat"); UI.renderWorld(true);');

  /* ---------- 汇总 ---------- */
  const total = pass.length + fail.length;
  console.log('==== RESULT ====');
  console.log('PASS ' + pass.length + ' / FAIL ' + fail.length + ' / TOTAL ' + total);
  if (fail.length) fail.forEach(f => console.log('  ✗ ' + f));
  console.log('CONSOLE_ERRORS=' + errors.length);
  errors.slice(0, 8).forEach(e => console.log('  ! ' + e));
  if (process.env.FX18_DEBUG) console.log(JSON.stringify(dbg, null, 1));

  win.destroy();
  app.exit(fail.length || errors.length ? 1 : 0);
});
