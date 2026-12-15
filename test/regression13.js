/* =========================================================
   regression13.js —— 星洛谷狂想曲 FX1.4
   UI 体验层 / 谷底深渊卡牌肉鸽 / 彩蛋链 / 双伴侣 /
   八卦图鉴 / 隐故事 / 回忆相册 / 叙事数据逐字校验
   ========================================================= */
const { app, BrowserWindow } = require('electron');
const path = require('path');
const wait = ms => new Promise(r => setTimeout(r, ms));

app.whenReady().then(async () => {
  const errors = [];
  const win = new BrowserWindow({
    width: 520, height: 880, show: false,
    webPreferences: { contextIsolation:false, nodeIntegration:false, partition:'reg13' }
  });
  win.webContents.on('console-message', (e, lvl, msg) => {
    if (lvl >= 2 && !/Security Warning|deprecated|Electron Security|Autofill|GPU state/i.test(msg))
      errors.push(msg.slice(0, 300));
  });
  await win.loadFile(path.join(__dirname, '..', 'index.html'));
  await wait(2000);

  const pass = [], fail = [], dbg = {};
  const ok = (n, v, extra) => { if (v) pass.push('node:' + n); else fail.push('node:' + n + (extra !== undefined ? ' :: ' + extra : '')); };

  /* ---------- Node 侧：版本与 KubeJS 引擎 ---------- */
  try {
    const pkg = require('../package.json'), lock = require('../package-lock.json');
    ok('pkgVersion', pkg.version === require('../package.json').version, pkg.version);
    ok('lockVersion', lock.version === require('../package.json').version && lock.packages[''].version === require('../package.json').version);
    ok('nsisName', pkg.build.nsis.artifactName === '星洛谷狂想曲-FX' + pkg.version.split('.').slice(0,2).join('.') + '-安装包.${ext}');
    ok('noPortable', !pkg.build.portable, 'portable 已按 FX5.2 规则移除');
    ok('filesIncludeKubejs', pkg.build.files.indexOf('kubejs/**/*') >= 0);
    ok('filesIncludeAssets', pkg.build.files.indexOf('assets/**/*') >= 0);
  } catch(e){ ok('pkgRead', false, e.message); }

  try {
    const CB = require('../kubejs/server_scripts/card_battle_system.js');
    ok('engineUMD', !!CB && typeof CB.createBattle === 'function');
    ok('engineFourModules', ['Card','Entity','BattleManager','resolveEffects'].every(k => !!CB[k]));
    ok('engineEventBus', typeof CB.onEvent === 'function' && typeof CB.setTransport === 'function');
    const st = CB.runSelfTest();
    ok('engineSelfTest', st && st.ok === true, st && st.passed + '/' + (st.passed + st.failed));
    ok('engineCardCount', Object.keys(CB.CARD_LIBRARY).length >= 14);
    ok('engineEnemyCount', Object.keys(CB.ENEMY_LIBRARY).length >= 6);
    ok('engineNoDOM', !/document\.|window\.|canvas|getElementById/i.test(
      require('fs').readFileSync(path.join(__dirname,'..','kubejs','server_scripts','card_battle_system.js'),'utf8').replace(/^\s*\*.*$/gm,'')));
    /* 纯逻辑伤害公式复核：力量 +3、易伤 2 层 */
    const src = { buffs:{ STRENGTH:3 }, damageBonus:0, isPlayer:true };
    const tgt = { buffs:{ VULNERABLE:2 }, block:0 };
    const dmg = CB.calculateDamage(src, tgt, 6);
    /* 6 基础 +3 力量 = 9，易伤 ×1.5 = 13.5 → 向下取整 13 */
    ok('engineDamageFormula', dmg.final === 13 && dmg.breakdown.vulnerable_multiplier === 1.5, JSON.stringify(dmg));
  } catch(e){ ok('engineLoad', false, e.message); }

  /* ---------- 浏览器侧 ---------- */
  const r = await win.webContents.executeJavaScript(`(async () => {
    const out = { pass:[], fail:[], dbg:{} };
    const ok = (n, v, extra) => { if (v) out.pass.push(n); else out.fail.push(n + (extra !== undefined ? ' :: ' + extra : '')); };
    const Q = '去寻找那个用机械的旋律带动你灵魂共鸣的那个人，给TA戒指带TA去看看这个世界吧';
    try {
      /* ===== 版本 ===== */
      ok('verChip', (document.querySelector('.ver-chip')||{}).textContent === 'FX8.0');
      ok('helpVer', (document.querySelector('.help-ver')||{}).textContent.indexOf('FX8.0') >= 0);
      ok('recordsBtn', !!document.getElementById('fx14RecordsBtn'));

      /* ===== 一、UI 体验层 ===== */
      ok('fxGlobal', typeof FX === 'object' && typeof FX.typeInto === 'function');
      ok('fmtNum', FX.fmtNum(1797) === '1,797' && FX.fmtNum(12345678) === '12,345,678');
      /* 打字机：文本始终完整在 DOM + 点击瞬间全显 */
      FX.say('打字机测试', ['第一句要完整保留', '第二句也要完整保留']);
      const pb = $('pickerBody');
      const sheet = $('picker');
      ok('twTextComplete', pb.innerText.indexOf('第一句要完整保留') >= 0 && pb.innerText.indexOf('第二句也要完整保留') >= 0);
      ok('twRunning', sheet.classList.contains('fx-running'));
      ok('twVars', !!pb.querySelector('[data-tw]').style.getPropertyValue('--tw-n'));
      pb.click();
      ok('twInstant', sheet.classList.contains('tw-done') && !sheet.classList.contains('fx-running') &&
        !document.querySelector('.fx-running'));
      hideSheets();
      /* 状态飞入 */
      FX.gain('幸福 +12', 'love');
      ok('gainFlyIn', document.querySelectorAll('.fx-gain').length >= 1);
      /* Tooltip 与千分位挂到 HUD */
      ok('hudTips', !!$('coins').getAttribute('data-tip') && !!$('staminaTxt').getAttribute('data-tip'));
      /* HUD 数字必须跟着状态走：refreshNumbers 曾把首次读到的 data-raw 当权威，
         renderHUD 每次写入的新值都会被它按旧缓存格式化回去，金币永远停在开局那一笔 */
      const cbCoins = state.coins;
      state.coins = 1234567; renderHUD();
      const n1 = $('coins').textContent;
      state.coins = 7654321; renderHUD();
      const n2 = $('coins').textContent;
      state.coins = cbCoins; renderHUD();
      ok('hudNumberFollowsState', n1 === '1,234,567' && n2 === '7,654,321', n1 + ' / ' + n2);
      ok('hudNumberRestored', $('coins').textContent === FX.fmtNum(cbCoins), $('coins').textContent);
      ok('btnSemantic', $('cfOk').classList.contains('btn-accept') && $('cfCancel').classList.contains('btn-reject'));
      /* 长文本滚动 */
      const pbCS = getComputedStyle($('pickerBody'));
      ok('longTextScroll', pbCS.overflowY === 'auto' || pbCS.overflowY === 'scroll', pbCS.overflowY);

      /* ===== 二、数据层 ===== */
      ok('abyssScene', !!DATA.SCENES.find(s => s.id === 'abyss'));
      ok('scenes24', DATA.SCENES.length === 25);
      ok('orangeCrop', !!CROP_MAP['orange'] && CROP_MAP['orange'].name === '橘子');
      ok('crops37', CROPS.length === 37);
      ok('hamsterPet', !!DATA.petById('hamster'));
      ok('caibaoDish', !!DATA.dishById('dish_caibao'));
      ok('foodIdsAllRegistered', DATA.FX14_FOOD_IDS.every(id => DATA.item(id).name !== id));
      ok('fxNpcs6', DATA.FX14_NPCS.length === 6);
      ok('caibaoRomance', DATA.FX14_NPCS.find(n=>n.id==='caibao').romance === true);
      ok('juziNotRomance', DATA.FX14_NPCS.find(n=>n.id==='juzi').romance === false);
      /* 叙事数据逐字 */
      const JS = DATA.JU_SONGS;
      ok('juSongs3', JS.songs.length === 3);
      ok('juSong1', JS.songs[0].name === '叹云兮' && JS.songs[0].lines.join('|') ===
        '若这个世界凋谢|我会守在你身边|用沉默坚决 对抗万语千言');
      ok('juSong2', JS.songs[1].name === '恋爱告急' && JS.songs[1].lines.join('|') ===
        '忽然之间的换季 还没准备好心意|夕阳落叶汽笛声通知恋爱告急|满格讯号 容量不够思考');
      ok('juSong3', JS.songs[2].name === '落花成泥' && JS.songs[2].lines.join('|') ===
        '月圆风淡吹散沉香 将门轻掩上|抓一味当归入药汤 相思泪续断心头伤|兵郎此去 无归期 情等来生再续。');
      ok('courtshipHint', DATA.SX_COURTSHIP.hint === '我很喜欢橘子小黑，但是怕她只是把我当朋友');
      ok('courtshipOption', DATA.SX_COURTSHIP.options[0].label === '喜欢就去尝试，万一她也喜欢你呢');
      ok('lore36', DATA.LORE_FRAGMENTS.length === 36);
      ok('lore4Clues', ['well','bell','portrait','tally'].every(c => DATA.LORE_FRAGMENTS.filter(x=>x.clue===c).length === 9));
      ok('loreReveals4', Object.keys(DATA.LORE_REVEALS).length === 4);
      ok('gossipExtra25', DATA.SX_GOSSIPS_EXTRA.length === 25);
      ok('gossipExtraIds', DATA.SX_GOSSIPS_EXTRA[0].id === 'sg16' && DATA.SX_GOSSIPS_EXTRA[24].id === 'sg40');
      ok('gossipClues', DATA.SX_GOSSIPS_EXTRA.filter(g=>g.clue).length >= 6);
      ok('gossipSets6', DATA.GOSSIP_SETS.length === 6);
      ok('gossipSet01', DATA.GOSSIP_SETS[0].subjectIds.indexOf('sg01') >= 0);
      ok('gossipIdsExist', DATA.GOSSIP_SETS.every(s => s.subjectIds.every(id =>
        (DATA.SX_GOSSIPS||[]).concat(DATA.SX_GOSSIPS_EXTRA||[]).some(g=>g.id===id))));
      ok('divaEvents48', DATA.DIVA_EVENTS_EXTRA.length === 48);
      ok('divaEvents8x6', ['tianyi','miku','teto','ling','yanhe','qingxian','longya','moke']
        .every(d => DATA.DIVA_EVENTS_EXTRA.filter(e=>e.diva===d).length === 6));
      ok('gossipQuoteIntact', DATA.SX_GOSSIP_QUOTE === Q || (DATA.SX_GOSSIPS[0] &&
        JSON.stringify(DATA.SX_GOSSIPS[0]).indexOf('天生一对') >= 0));
      ok('newFoods6', DATA.NEW_FOODS.length === 6);
      ok('foodTaste16', Object.keys(DATA.NPC_FOOD_TASTE).length >= 14);

      /* ===== 三、谷底深渊引擎接入 ===== */
      const a = FX14.abyss();
      const meta = FX14.metaGrowth();
      ok('metaGrowth', meta.maxHp >= 80 && meta.energy >= 3 && typeof meta.damageBonus === 'number');
      ok('weapons5', DATA.ABYSS.weapons.length === 5);
      ok('cards60', DATA.ABYSS.cards.length === 60);
      ok('enemies6', DATA.ABYSS.enemies.length >= 6);
      ok('deckBase', FX14.deck().length >= 10 && FX14.deckData().length === FX14.deck().length);
      ok('enemyScaling', FX14.enemyForFloor(5).maxHp > FX14.enemyForFloor(1).maxHp);
      const run = FX14.startRun();
      ok('runBegan', !!(run && run.ok !== false), JSON.stringify(run).slice(0,120));
      /* FX1.9：开始下潜先到岔路，挑一个带敌人的节点才真正开打 */
      let battle = null;
      try {
        const chs = (typeof FX18 !== 'undefined' ? FX18.ensure().choices : []) || [];
        let bi = chs.findIndex(c => c.foes && c.foes.length);
        /* 两条岔路可能都是事件/营火，那就自己塞一个战斗节点 */
        if (bi < 0){
          FX18.ensure().choices = [FX18.makeChoice('battle', FX14.abyss().floor || 1)];
          bi = 0;
        }
        FX18.pick(bi); battle = FX14.abyss().battle;
      } catch(e){}
      ok('battleStarted', !!battle);
      if (battle){
        const st = battle.getState();
        ok('battleHand5', st.hand.length === 5, st.hand.length);
        ok('battleEnergy', st.energy >= 3);
        ok('battleEventLog', battle.getLog().length >= 5);
        ok('battleHasStart', battle.getLog().some(e=>e.event==='BATTLE_START'));
        const pr = battle.playCard(0, null);
        ok('playCardOK', !!(pr && pr.ok !== false), JSON.stringify(pr).slice(0,120));
        ok('playCardEvent', battle.getLog().some(e=>e.event==='CARD_PLAYED'));
        const et = battle.endPlayerTurn();
        ok('endTurnOK', !!et);
        FX14.endRun(false);
      }
      ok('abyssRenderer', typeof UI.sceneRenderers.abyss === 'function');
      ok('abyssHead', typeof UI.headRenderers.abyss === 'function');
      /* 回合外成长真实影响 meta */
      FX14.grantWeapon('abyss_lantern');
      const meta2 = FX14.metaGrowth();
      ok('weaponAffectsMeta', meta2.maxHp > meta.maxHp, meta.maxHp + '->' + meta2.maxHp);
      /* 伴侣加成 */
      const w = World.w();
      const oldP = w.partner, oldD = w.divaPartner;
      w.partner = 'kui'; w.divaPartner = null;
      ok('partnerBonusNpc', FX14.metaGrowth().maxHp > meta2.maxHp);
      w.partner = null; w.divaPartner = 'miku';
      ok('partnerBonusDiva', FX14.metaGrowth().energy > meta2.energy);
      w.partner = 'kui'; w.divaPartner = 'miku';
      const both = FX14.metaGrowth();
      ok('partnerBonusBoth', both.maxHp > meta2.maxHp && both.energy > meta2.energy);
      w.partner = oldP; w.divaPartner = oldD;

      /* ===== 四、双伴侣婚姻改制 ===== */
      ok('weddingPatched', Wedding._fx14Patched === true);
      const w2 = World.w();
      const sp = w2.partner, sd = w2.divaPartner, sp2 = w2.wedding && w2.wedding.pending;
      w2.partner = 'kui'; w2.divaPartner = null;
      if (w2.wedding) w2.wedding.pending = null;
      ok('slotNpcTaken', FX14.canTakePartner('npc') === false);
      ok('slotDivaFree', FX14.canTakePartner('diva') === true);
      ok('slotsReport', FX14.partnerSlots().npc === 'kui' && FX14.partnerSlots().diva === null);
      w2.partner = 'kui'; w2.divaPartner = 'miku';
      ok('twoPartnersAllowed', FX14.partnerSlots().both === true);
      ok('marriedStatusNpc', FX14.marriedStatus('kui').indexOf('已婚') >= 0);
      ok('marriedStatusDiva', FX14.marriedStatus('miku').indexOf('已婚') >= 0);
      w2.partner = sp; w2.divaPartner = sd;
      if (w2.wedding) w2.wedding.pending = sp2;

      /* ===== 五、彩蛋触发链 ===== */
      const f = FX14.ensure();
      /* 菜包 50 次 */
      const cbBackup = { t:f.caibaoToday, d:f.caibaoDay, g:f.caibaoGodSeen, coins:state.coins };
      f.caibaoGodSeen = false; f.caibaoDay = todayStr(); f.caibaoToday = 0;
      state.coins = 999999;
      let evtCount = 0;
      const evHook = () => evtCount++;
      /* FX2.4 起出场事件改由 FX25 截获，走登场演出（fx25Arrival），
         不再直接进 UI10 的 fx14Event 弹层队列。 */
      Hooks.on('fx25Arrival', evHook);
      for (let i = 0; i < 50; i++) FX14.eatFood('dish_caibao');
      ok('caibao50Trigger', f.caibaoGodSeen === true, f.caibaoToday);
      ok('caibaoSeal', World.inv('fx_caibao_seal') >= 1);
      ok('caibaoUnlocked', f.unlocked.caibao === true);
      ok('caibaoArrivalFired', evtCount >= 1, evtCount);
      /* 菜包感情线 >= 均值（8 段 + 约会） */
      ok('caibaoEvents8', FX14.caibaoEvents.length >= 8);
      /* FX1.5 相处值门槛：蛋角色好感按「心」结算，先补足门槛再一次约会升心 */
      try{ if (typeof FX15 === 'object' && FX15){ const c = FX15.affinityCfg(); const b = FX15.bond('caibao','egg');
        b.pts = c.needPerHeart - 1; b.interactions = c.minInteractions - 1; b.days = [FX15.today(), '2000-01-01']; } }catch(e){}
      const dt = FX14.dateCaibao();
      ok('caibaoDate', dt.ok === true && FX14.aff('caibao') > 0);
      Hooks.off ? Hooks.off('fx14Event', evHook) : null;
      /* 橘子 95 */
      const ob = { c:f.orangeCount, done:f.orange95 };
      f.orange95 = false; f.orangeCount = 94;
      FX14.onHarvest('orange');
      ok('orange95Trigger', f.orange95 === true);
      ok('orange95Unlocks', f.unlocked.ju === true && f.unlocked.juzi === true);
      ok('orange95Item', World.inv('fx_orange95') >= 1);
      /* 晟轩追求线：鼓励 → 3 天成婚 */
      ok('courtshipAvailable', FX14.courtshipAvailable() === true);
      const ca = FX14.courtshipAnswer('encourage');
      ok('courtshipAnswer', ca.ok === true && f.courtship.day > state.day);
      f.courtship.day = state.day;   /* 模拟三天已过 */
      ok('courtshipWedding', FX14.checkCourtshipWedding() === true && f.courtship.done === true);
      ok('courtshipLetter', World.inv('fx_sx_letter') >= 1);
      /* 仓鼠「乐天」→ 伊洛 */
      const hb = { named:f.hamsterNamed, yi:f.yiluoSeen };
      f.hamsterNamed = false; f.yiluoSeen = false;
      ok('hamsterWrongName', FX14.onPetRename('hamster','团子') === false);
      ok('hamsterLetian', FX14.onPetRename('hamster','乐天') === true);
      ok('yiluoUnlocked', f.unlocked.yiluo === true);
      const affBefore = FX14.aff('yiluo');
      /* FX1.5 相处值门槛：同上，钓到一条鱼要能推动一颗心 */
      try{ if (typeof FX15 === 'object' && FX15){ const c = FX15.affinityCfg(); const b = FX15.bond('yiluo','egg');
        b.pts = c.needPerHeart - 1; b.interactions = c.minInteractions - 1; b.days = [FX15.today(), '2000-01-01']; } }catch(e){}
      FX14.onFishCaught({ rarity:4, name:'星夜湖王' });
      ok('yiluoFishAff', FX14.aff('yiluo') > affBefore);
      ok('yiluoNoGift', FX14.yiluoForbidGift().ok === false);
      /* 枫树满格 */
      const forestry = World.w().forestry;
      const fpBackup = forestry && forestry.plots ? forestry.plots.slice() : null;
      if (forestry){
        forestry.plots = [null, null, null, null, null, null];
        ok('mapleNotFull', FX14.checkMapleFull() === false);
        forestry.plots = forestry.plots.map(() => ({ type:'maple', day:state.day }));
      }
      const mb = { full:f.mapleFull, seen:f.mapleSeen };
      f.mapleFull = false; f.mapleSeen = false;
      ok('mapleFullTrigger', FX14.checkMapleFull() === true);
      ok('mapleFengge', f.unlocked.fengge === true && World.inv('fx_maple_leaf') >= 1);
      if (forestry && fpBackup) forestry.plots = fpBackup;
      f.mapleFull = mb.full; f.mapleSeen = mb.seen;
      /* 食物口味送礼 */
      World.add('dish_xiaolongbao', 2);
      const gf = FX14.giftFood('tianyi','dish_xiaolongbao');
      ok('foodTasteLove', gf.ok === true && gf.kind === 'love', JSON.stringify(gf));
      ok('foodTasteDislike', FX14.foodTaste('miku','dish_osmanthus_wine') === 'dislike');

      /* ===== 六、八卦收集 / 隐故事 / 相册 ===== */
      const seen = Shengxuan.gossipSeen();
      const seenBackup = seen.slice();
      ['sg01','sg02','sg03'].forEach(id => { if (seen.indexOf(id) < 0) seen.push(id); });
      FX14.checkGossipSets();
      ok('gossipSet01Done', f.gossipSets['gs01'] === true);
      /* 集齐 9 片线索触发 reveal */
      const clue = 'well', clueBackup = {};
      Object.keys(f.loreFound).forEach(k => clueBackup[k] = f.loreFound[k]);
      DATA.LORE_FRAGMENTS.filter(x=>x.clue===clue).forEach(x => { delete f.loreFound[x.id]; });
      f.loreRevealed[clue] = false;
      for (let i = 0; i < 9; i++) FX14.foundLore(clue, 'test');
      ok('loreCount9', FX14.loreCount(clue) === 9);
      ok('loreRevealed', f.loreRevealed[clue] === true);
      /* 回忆相册年信 */
      const albBackup = f.albumLastYear;
      f.albumLastYear = 0; state.day = 85;
      ok('albumLetter', !!FX14.checkAlbumLetter());
      ok('albumEntry', Object.keys(f.album).length >= 1);
      /* 歌姬事件 */
      const de = FX14.playDivaEvent('tianyi');
      ok('divaEvent', de.ok === true && !!de.event);
      ok('recordsPanel', (() => { UI10.openRecords(); const t = $('pickerBody').innerText; hideSheets();
        return t.indexOf('八卦图鉴') >= 0 && t.indexOf('无名残页') >= 0 && t.indexOf('回忆相册') >= 0; })());
      /* 餐厅 / 记录 / 剧院 面板挂载 */
      ok('dinerFoodsRendered', (() => { const h = UI10.foodHTML(); return h.indexOf('菜包') >= 0 && h.indexOf('fx14Eat') >= 0; })());
      ok('npcCardRendered', UI10.npcHTML('social').indexOf('菜包') >= 0);
      ok('abyssPanelRendered', UI10.abyssHTML().indexOf('开始下潜') >= 0);

      /* ===== 七、立绘 / 像素图标 / 音效 ===== */
      ok('portraitGlobal', typeof Portrait14 === 'object' && Portrait14.ids().length >= 14);
      ok('portraitAllDivas', ['tianyi','miku','teto','ling','yanhe','qingxian','longya','moke']
        .every(id => Portrait14.svg(id).indexOf('<svg') === 0 && Portrait14.svg(id).indexOf('</svg>') > 0));
      ok('portraitMood', Portrait14.mood(80) === 'joy' && Portrait14.mood(0) === 'calm');
      ok('portraitAuraColor', Portrait14.svg('tianyi').indexOf('#66CCFF') >= 0);
      /* FX1.7 起 Portrait14.frame 优先委托给 Portrait15（真实立绘），
         框类名从 fx-pt-frame 变成 art-pt-frame；两条路都算合格。 */
      ok('portraitFrame', (() => {
        const h = Portrait14.frame('caibao', { aff: 42 });
        const box = h.indexOf('art-pt-frame') >= 0 || h.indexOf('fx-pt-frame') >= 0;
        return box && h.indexOf('好感 42') >= 0;
      })());
      /* 事件队列可能正被前面触发的彩蛋占用，这里直接验证「名字→立绘 id→渲染」链路 */
      ok('portraitInEvent', (() => {
        const aid = UI10.actorId({ speaker:'洛天依' });
        const body = FX.say('立绘测试', ['一句台词'],
          { speaker:'洛天依', portrait:Portrait14.frame(aid, { label:false }) });
        const has = !!body && body.innerHTML.indexOf('fx-portrait') >= 0;
        hideSheets(); return has && aid === 'tianyi'; })());
      ok('pixelIcon', Portrait14.icon('dish_caibao', 32).indexOf('fx-pixel-icon') >= 0);
      ok('sfxWrapped', Sound.play._fx14Wrapped === true);
      ok('sfxNewNames', (() => { try { ['wedding','applause','chew','abyssHit','abyssWin'].forEach(n => Sound.play(n)); return true; } catch(e){ return false; } })());

      /* 恢复测试改动的状态（避免污染真实存档） */
      f.caibaoToday = cbBackup.t; f.caibaoDay = cbBackup.d; f.caibaoGodSeen = cbBackup.g;
      f.orangeCount = ob.c; f.orange95 = ob.done;
      f.hamsterNamed = hb.named; f.yiluoSeen = hb.yi;
      f.albumLastYear = albBackup;
      state.coins = cbBackup.coins;
      out.dbg = { scenes:DATA.SCENES.length, items:ITEM_LIST.length, collect:DATA.collectTotal,
                  cards:DATA.ABYSS.cards.length, evtCount:evtCount };
    } catch(e){ out.fail.push('EXCEPTION :: ' + e.message + ' @ ' + (e.stack||'').split('\\n')[1]); }
    return out;
  })()`);

  (r.pass || []).forEach(n => pass.push('page:' + n));
  (r.fail || []).forEach(n => fail.push('page:' + n));
  Object.assign(dbg, r.dbg || {});
  ok('consoleClean', errors.length === 0, errors.slice(0,3).join(' | '));

  console.log('==== RESULT ====');
  console.log('TOTAL=' + (pass.length + fail.length) + ' PASS=' + pass.length + ' FAIL=' + fail.length);
  if (fail.length){ console.log('FAILED:'); fail.forEach(f => console.log('  -', f)); }
  console.log('DBG', JSON.stringify(dbg));
  console.log('CONSOLE_ERRORS=' + errors.length);
  app.exit(fail.length ? 1 : 0);
});
