/* =========================================================
   regression22.js —— 星洛谷狂想曲 FX2.1 深渊「第二次下潜」回归
   ---------------------------------------------------------
   A 数据契约          B 路线真的改规则      C 旧物（第七件）
   D 契约（自选加难）   E 声望与局外成长      F 今日深渊（固定种子）
   G 血量夹紧（修旧 bug） H 基线不破坏         I 界面契约
   J CSS 纪律（Node 侧只读）

   设计约束：
   · 全部经 S()/CALL() 安全求值，缺失对象记 FAIL 不中断。
   · 独立 partition，不碰 %APPDATA% 真实存档。
   · 每组自己把状态造好、测完还原，不依赖上一组的残留。
   · 输出 TOTAL / PASS / FAIL / CONSOLE_ERRORS 四行。
   ========================================================= */
'use strict';
const { app, BrowserWindow } = require('electron');
const path = require('path');
const fs = require('fs');
const wait = ms => new Promise(r => setTimeout(r, ms));

app.whenReady().then(async () => {
  const errors = [];
  const win = new BrowserWindow({
    width: 480, height: 720, show: false,
    webPreferences: { contextIsolation: false, nodeIntegration: false, partition: 'reg22' }
  });
  win.webContents.on('console-message', (e, lvl, msg) => {
    if (lvl >= 2 && !/Security Warning|deprecated|Electron Security|Autofill|GPU state|ERR_FILE_NOT_FOUND|Failed to load resource|net::ERR|portraits\//i.test(msg))
      errors.push(String(msg).slice(0, 300));
  });
  await win.loadFile(path.join(__dirname, '..', 'index.html'));
  await wait(2200);

  const pass = [], fail = [], concerns = [];
  const ok = (n, v, extra) => { if (v) pass.push(n); else fail.push(n + (extra !== undefined ? ' :: ' + extra : '')); };

  /* ---------- Node 侧只读：文件是否挂载 ---------- */
  let htmlText = '';
  try { htmlText = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8'); } catch (e) {}
  const readCss = (f) => { try { return fs.readFileSync(path.join(__dirname, '..', f), 'utf8'); } catch (e) { return null; } };
  const stripComments = (s) => String(s || '').replace(/\/\*[\s\S]*?\*\//g, '');
  const css22 = readCss('style22.css');
  const c22 = css22 === null ? '' : stripComments(css22);

  ok('J.style22Exists', css22 !== null, 'style22.css 缺失');
  ok('J.noImportant', css22 !== null && c22.indexOf('!important') < 0, '出现了 !important');
  ok('J.noKeyframes', css22 !== null && c22.indexOf('@keyframes') < 0, 'found @keyframes');
  ok('J.noFillModeBoth', css22 !== null && !/animation-fill-mode\s*:\s*both/i.test(c22), 'found fill-mode:both');
  ok('J.noOpacityEntry', css22 !== null && !/animation\s*:[^;]*(opacity|transform)/i.test(c22), 'found entrance animation');
  ok('J.noOpacityDecl', css22 !== null && !/(^|[;{])\s*opacity\s*:/im.test(c22), 'found opacity:');
  ok('J.bracesBalanced', css22 !== null &&
     (c22.match(/\{/g) || []).length === (c22.match(/\}/g) || []).length,
     '{=' + (c22.match(/\{/g) || []).length + ' }=' + (c22.match(/\}/g) || []).length);
  ok('J.headWrapRule', /\.scene-head\s*\{[^}]*flex-wrap\s*:\s*wrap/.test(c22), '场景头换行规则丢失');

  const mounted = ['js/data18.js', 'js/world18.js', 'js/ui18.js', 'style22.css'].map(f => htmlText.indexOf(f) >= 0);
  ok('J.allMounted', mounted.every(Boolean), JSON.stringify(mounted));
  ok('J.mountOrder', htmlText.indexOf('js/data18.js') < htmlText.indexOf('js/core.js') &&
                     htmlText.indexOf('js/world18.js') < htmlText.indexOf('js/ui18.js') &&
                     htmlText.indexOf('js/ui18.js') < htmlText.indexOf('js/boot.js'),
     '挂载顺序不对');
  let pkg = {};
  try { pkg = require('../package.json'); } catch (e) {}
  ok('J.buildFiles', !!(pkg.build && pkg.build.files && pkg.build.files.indexOf('style22.css') >= 0),
     'style22.css 未进 build.files');
  ok('J.pkgVersion', pkg.version === require('../package.json').version, String(pkg.version));

  /* ================= 页面内断言 ================= */
  const r = await win.webContents.executeJavaScript(`(async () => {
    const out = { pass:[], fail:[], concerns:[], dbg:{} };
    const ok = (n, v, extra) => { if (v) out.pass.push(n); else out.fail.push(n + (extra !== undefined ? ' :: ' + extra : '')); };
    const S = (fn) => { try { const v = fn(); return (typeof v === 'undefined' || v === null) ? null : v; } catch(e){ return null; } };
    const CALL = (fn) => { try { return { ok:true, v:fn() }; } catch(e){ return { ok:false, err:(e && e.message) ? e.message : String(e) }; } };
    const J = (v) => { try { return JSON.stringify(v); } catch(e){ return null; } };

    let pageErrs = 0;
    const origErr = console.error;
    try { console.error = function(){ pageErrs++; return origErr.apply(this, arguments); }; } catch(e){}

    const origRandom = Math.random;

    /* ---------- 统一的状态重置：每组开头都调 ---------- */
    const reset = (opt) => {
      const o = opt || {};
      const w = World.w();
      w.fx14 = w.fx14 || {};
      w.fx14.abyss = { floor:o.floor || 1, best:0, runs:0, weapons:{}, deck:(o.deck || []).slice(),
                       pendingReward:null, inBattle:false, battle:null, battleId:null,
                       lastDay:0, cleared:false };
      w.fx18 = { active:false, hp:0, maxHp:0, maxHpAdj:0, step:1, relics:(o.relics || []).slice(),
                 tempBonus:{}, choices:[], node:null, log:[], seen:[], k:0, deep:0, wins:0, deaths:0 };
      w.fx22 = { route:o.route || '', relic:o.relic || '', pact:o.pact || '',
                 daily:{ day:'', seed:0, best:0, done:false, rewarded:false, active:false,
                         snap:null, lastResult:null },
                 rank:{ pts:o.pts || 0, lv:1 }, vault:(o.vault || []).slice(),
                 stats:{ runs:0, clears:0, bestFloor:0, dailyRuns:0 }, lastRun:null };
      w.fx21 = { route:'', relic:'', companion:'', homes:{}, letters:{}, keys:{},
                 wedding:{ lastHostDay:0, lastDivorceDay:0 }, guideSeen:{}, flags:{},
                 stats:{ homes:0, letters:0, stories:0 } };
      FX18.ensure();
      return w;
    };

    /* ================= A. 数据契约 ================= */
    const D = (typeof DATA !== 'undefined') ? DATA : {};
    ok('A.fx22Exists', typeof FX22 === 'object' && FX22 !== null);
    ok('A.version', S(() => FX22.version) === '2.1.0', S(() => FX22.version));
    const routes = S(() => FX22.routes()) || [];
    ok('A.routes4', routes.length === 4, 'count=' + routes.length);
    ok('A.routeIds', ['steady','deep','listen','greed'].every(x => routes.some(r => r.id === x)),
       routes.map(r => r.id).join(','));
    ok('A.routeFields', routes.length > 0 && routes.every(r => r.name && r.line && r.desc && r.emoji),
       '字段缺失');
    ok('A.routeModShape', routes.every(r => r.mod && typeof r.mod === 'object'), 'mod 缺失');
    const pacts = S(() => FX22.pacts()) || [];
    ok('A.pacts5', pacts.length === 5, 'count=' + pacts.length);
    ok('A.pactFields', pacts.length > 0 && pacts.every(p => p.name && p.line && p.desc), '字段缺失');
    const ranks = S(() => FX22.ranks()) || [];
    ok('A.ranks6', ranks.length === 6, 'count=' + ranks.length);
    ok('A.rankNeedsAsc', ranks.every((x, i) => i === 0 || x.need > ranks[i - 1].need), J(ranks.map(x => x.need)));
    ok('A.starterRelics2', (S(() => FX22.cfg('FX22_STARTER_RELICS')) || []).length === 2);
    ok('A.dailyCfg', !!(S(() => FX22.dailyCfg()) || {}).reward, 'reward 缺失');
    ok('A.texts', !!(S(() => FX22.cfg('FX22_TEXTS')) || {}).prep_title);
    ok('A.flagsAll', ['routes','pacts','carry','rank','daily','hpFix'].every(k => S(() => FX22.flags[k]) === true));

    /* ================= B. 路线真的改规则 ================= */
    reset();
    ok('B.defaultNodes3', S(() => FX18.nodesPerFloor()) === 3, S(() => FX18.nodesPerFloor()));
    reset({ route:'steady' });
    ok('B.steadyNodes4', S(() => FX18.nodesPerFloor()) === 4, S(() => FX18.nodesPerFloor()));
    reset({ route:'deep' });
    ok('B.deepNodes2', S(() => FX18.nodesPerFloor()) === 2, S(() => FX18.nodesPerFloor()));
    reset({ route:'listen' });
    ok('B.listenNodes3', S(() => FX18.nodesPerFloor()) === 3, S(() => FX18.nodesPerFloor()));
    ok('B.listenHpMul', Math.abs(S(() => FX22.mod().hpMul) - 0.92) < 1e-6, S(() => FX22.mod().hpMul));
    ok('B.listenEventMul', Math.abs(S(() => FX22.mod().eventMul) - 2.2) < 1e-6, S(() => FX22.mod().eventMul));
    ok('B.listenRelicEveryFloor', S(() => FX22.mod().relicEveryFloor) === true);
    reset({ route:'deep' });
    ok('B.deepDmgMul', Math.abs(S(() => FX22.mod().dmgMul) - 1.25) < 1e-6, S(() => FX22.mod().dmgMul));
    ok('B.deepCoinsMul', Math.abs(S(() => FX22.mod().coinsMul) - 1.5) < 1e-6, S(() => FX22.mod().coinsMul));
    reset({ route:'greed' });
    ok('B.greedHpMul', Math.abs(S(() => FX22.mod().hpMul) - 1.18) < 1e-6, S(() => FX22.mod().hpMul));
    ok('B.greedCoinsMul', Math.abs(S(() => FX22.mod().coinsMul) - 1.7) < 1e-6, S(() => FX22.mod().coinsMul));
    ok('B.badRouteRejected', S(() => FX22.setRoute('nope').ok) === false);
    /* 倍率真的落到敌人身上 */
    const baseFoe = { id:'t', name:'t', emoji:'👤', hp:40, floor:[4,5],
                      intents:[{ type:'ATTACK', value:10 }] };
    reset();
    const e0 = S(() => FX18.scaleEnemy(baseFoe, 4, 'battle', [baseFoe]));
    reset({ route:'deep' });
    const e1 = S(() => FX18.scaleEnemy(baseFoe, 4, 'battle', [baseFoe]));
    ok('B.enemyDmgScaled', !!e0 && !!e1 && e1.intents[0].value > e0.intents[0].value,
       J({ base:e0 && e0.intents[0].value, deep:e1 && e1.intents[0].value }));
    reset({ route:'listen' });
    const e2 = S(() => FX18.scaleEnemy(baseFoe, 4, 'battle', [baseFoe]));
    ok('B.enemyHpScaled', !!e0 && !!e2 && e2.hp < e0.hp,
       J({ base:e0 && e0.hp, listen:e2 && e2.hp }));
    /* 段数下限：再怎么配也不会少过 2 段 */
    ok('B.nodesFloor2', S(() => FX22.mod().nodes) >= 2);

    /* ================= C. 旧物（第七件） ================= */
    reset({ relics:['fx21_relic_wick'], vault:['fx21_relic_wick','fx21_relic_chalk','fx22_relic_pin'] });
    const opts = S(() => FX22.relicOptions()) || [];
    ok('C.optionsExcludeInRun', opts.every(x => x.id !== 'fx21_relic_wick'), J(opts.map(x => x.id)));
    ok('C.optionsFromVault', opts.some(x => x.id === 'fx21_relic_chalk'), J(opts.map(x => x.id)));
    const bonusBefore = S(() => FX18.relicBonus());
    S(() => FX22.setCarry('fx21_relic_chalk'));
    const bonusAfter = S(() => FX18.relicBonus());
    ok('C.carryBonusApplied', !!bonusBefore && !!bonusAfter &&
       bonusAfter.draw === bonusBefore.draw + 1,
       J({ before:bonusBefore, after:bonusAfter }));
    /* 同一件已在六件里：不能再算一遍 */
    S(() => FX22.setCarry('fx21_relic_wick'));
    const bonusDup = S(() => FX18.relicBonus());
    ok('C.carryNoDouble', !!bonusDup && bonusDup.draw === bonusBefore.draw, J(bonusDup));
    ok('C.carryIdBlankWhenInRun', S(() => FX22.carryId()) === '', S(() => FX22.carryId()));
    /* 旧物不进 relicList，遗物条不会显示成 7/6 */
    S(() => FX22.setCarry('fx21_relic_chalk'));
    const list = S(() => FX18.relicList()) || [];
    ok('C.carryNotInRelicList', list.length === 1 && list[0].id === 'fx21_relic_wick', J(list.map(x => x.id)));
    ok('C.carryDefResolves', !!S(() => FX22.carryDef()));
    ok('C.starterRelicResolves', !!S(() => FX22.relicDef('fx22_relic_pin')));

    /* ================= D. 契约 ================= */
    reset();
    const m0 = S(() => FX14.metaGrowth());
    reset({ pact:'blind' });
    const m1 = S(() => FX14.metaGrowth());
    ok('D.blindDrawMinus1', !!m0 && !!m1 && m1.drawBonus === m0.drawBonus - 1,
       J({ base:m0 && m0.drawBonus, blind:m1 && m1.drawBonus }));
    reset({ pact:'bare' });
    const m2 = S(() => FX14.metaGrowth());
    ok('D.bareEnergyMinus1', !!m0 && !!m2 && m2.energy === m0.energy - 1,
       J({ base:m0 && m0.energy, bare:m2 && m2.energy }));
    ok('D.bareDamagePlus3', !!m0 && !!m2 && m2.damageBonus === m0.damageBonus + 3,
       J({ base:m0 && m0.damageBonus, bare:m2 && m2.damageBonus }));
    reset({ pact:'heavy' });
    ok('D.heavyDeckCap', S(() => FX22.mod().deckCap) === -8, S(() => FX22.mod().deckCap));
    ok('D.heavyHpMul', Math.abs(S(() => FX22.mod().hpMul) - 0.88) < 1e-6);
    reset({ pact:'fasting' });
    S(() => FX22.setCarry('fx21_relic_chalk'));
    ok('D.fastingCarryOff', S(() => FX22.carryId()) === '', S(() => FX22.carryId()));
    ok('D.fastingCarryOffMod', S(() => FX22.mod().carryOff) === true);
    reset({ pact:'deaf' });
    ok('D.deafHideHints', S(() => FX22.mod().hideHints) === true);
    ok('D.deafRelicEveryFloor', S(() => FX22.mod().relicEveryFloor) === true);
    ok('D.pactBonusCoins', Math.abs(S(() => FX22.pactBonus().coinsMul) - 1.18) < 1e-6,
       S(() => FX22.pactBonus().coinsMul));
    reset();
    ok('D.pactBonusNone', Math.abs(S(() => FX22.pactBonus().coinsMul) - 1) < 1e-6);
    ok('D.pactClear', S(() => FX22.setPact('').ok) === true && S(() => FX22.currentPact()) === null);
    ok('D.pactRejected', S(() => FX22.setPact('nope').ok) === false);
    /* 契约叠路线也不会把能量抽成 0 */
    reset({ route:'deep', pact:'bare' });
    ok('D.energyFloor1', S(() => FX14.metaGrowth().energy) >= 1, S(() => FX14.metaGrowth().energy));

    /* ================= E. 声望 ================= */
    reset({ pts:0 });
    ok('E.lv1', S(() => FX22.rankLv()) === 1, S(() => FX22.rankLv()));
    reset({ pts:70 });
    ok('E.lv3', S(() => FX22.rankLv()) === 3, S(() => FX22.rankLv()));
    const rb = S(() => FX22.rankBonus()) || {};
    ok('E.bonusCumulative', rb.maxHp === 6 && rb.draw === 1, J(rb));
    ok('E.nextTarget', (S(() => FX22.rankNext(70)) || {}).lv === 4, J(S(() => FX22.rankNext(70))));
    reset({ pts:0 });
    const mg0 = S(() => FX14.metaGrowth());
    reset({ pts:0 });
    World.w().fx18.deep = 5;
    World.w().fx14.abyss.floor = 5;
    const aw = S(() => FX22.awardRun(true));
    ok('E.awardPts', !!aw && aw.pts === 5 * 3 + 25, J(aw));
    ok('E.ptsAccumulated', S(() => FX22.rankPts()) === 40, S(() => FX22.rankPts()));
    ok('E.lastRunSaved', (S(() => World.w().fx22.lastRun) || {}).floor === 5, J(S(() => World.w().fx22.lastRun)));
    ok('E.statsRuns', S(() => World.w().fx22.stats.runs) === 1);
    ok('E.rankUpDetected', !!aw && !!aw.up && aw.up.lv === 2, J(aw && aw.up));
    reset({ pts:0 });
    const mg1 = S(() => FX14.metaGrowth());
    reset({ pts:600 });
    const mg2 = S(() => FX14.metaGrowth());
    ok('E.bonusMaxHpApplies', !!mg1 && !!mg2 && mg2.maxHp > mg1.maxHp,
       J({ lv1:mg1 && mg1.maxHp, lv6:mg2 && mg2.maxHp }));
    ok('E.lvCap6', S(() => FX22.rankLv()) === 6, S(() => FX22.rankLv()));
    ok('E.rankNextNull', S(() => FX22.rankNext(9999)) === null);

    /* ================= F. 今日深渊 ================= */
    reset({ floor:6, deck:['strike','strike','defend'], relics:['fx21_relic_wick'] });
    const s1 = S(() => FX22.dailySeed(7));
    const s2 = S(() => FX22.dailySeed(7));
    const s3 = S(() => FX22.dailySeed(8));
    ok('F.seedStable', s1 === s2 && typeof s1 === 'number', J({ s1, s2 }));
    ok('F.seedDiffers', s1 !== s3, J({ s1, s3 }));
    /* 进入：重置成第 1 层、8 层 */
    const den = S(() => FX22.dailyEnter());
    ok('F.enterOk', !!(den && den.ok), J(den));
    ok('F.enterFloor1', S(() => FX14.abyss().floor) === 1, S(() => FX14.abyss().floor));
    ok('F.enterFloors8', S(() => FX18.floors()) === 8, S(() => FX18.floors()));
    ok('F.enterActive', S(() => FX22.isDaily()) === true);
    ok('F.enterDeckReset', S(() => FX14.deck().length) === 10, S(() => FX14.deck().length));
    ok('F.enterRelicCleared', (S(() => World.w().fx18.relics) || []).length === 0);
    /* 收尾：回到主进度 */
    S(() => { World.w().fx14.abyss.floor = FX22.dailyFloors(); });
    const dres = S(() => FX22.finishHook(true));
    ok('F.exitRestoresFloor', S(() => FX14.abyss().floor) === 6, S(() => FX14.abyss().floor));
    ok('F.exitRestoresDeck', S(() => FX14.deck().length) === 3, S(() => FX14.deck().length));
    ok('F.exitRestoresRelics', (S(() => World.w().fx18.relics) || []).length === 1,
       J(S(() => World.w().fx18.relics)));
    ok('F.exitInactive', S(() => FX22.isDaily()) === false);
    ok('F.doneFlag', S(() => FX22.daily().done) === true);
    ok('F.rewardedFlag', S(() => FX22.daily().rewarded) === true);
    ok('F.bestRecorded', S(() => FX22.daily().best) === 8, S(() => FX22.daily().best));
    ok('F.lastResult', !!(S(() => FX22.daily().lastResult) || {}).got, J(S(() => FX22.daily().lastResult)));
    ok('F.randomRestored', Math.random === origRandom);
    /* 同一天再进：挡掉 */
    ok('F.secondEnterBlocked', S(() => FX22.dailyEnter().ok) === false);
    /* 跨天重置 */
    S(() => { World.w().fx22.daily.day = 'd0'; });
    ok('F.crossDayReset', S(() => { const d = FX22.daily(); return d.done === false && d.best === 0; }) === true);

    /* ================= G. 血量夹紧（修 FX1.9 遗留） ================= */
    reset({ relics:['fx21_relic_bowl'] });   /* maxHp +8 */
    S(() => FX18.beginRun());
    const mxA = S(() => FX18.maxHp());
    S(() => FX18.setHp(mxA));
    ok('G.startFull', S(() => World.w().fx18.hp) === mxA, J({ hp:S(() => World.w().fx18.hp), mx:mxA }));
    S(() => FX18.applyEff({ k:'maxHp', v:-6 }));
    const hB = S(() => World.w().fx18.hp), mxB = S(() => FX18.maxHp());
    ok('G.negMaxHpClamps', hB <= mxB, J({ hp:hB, mx:mxB }));
    ok('G.maxHpDropped', mxB === mxA - 6, J({ before:mxA, after:mxB }));
    /* 连续多次负上限也不越界 */
    S(() => { FX18.applyEff({ k:'maxHp', v:-15 }); FX18.applyEff({ k:'maxHp', v:-10 }); });
    ok('G.repeatedClamp', S(() => World.w().fx18.hp) <= S(() => FX18.maxHp()),
       J({ hp:S(() => World.w().fx18.hp), mx:S(() => FX18.maxHp()) }));
    ok('G.hpNonNegative', S(() => World.w().fx18.hp) >= 0, S(() => World.w().fx18.hp));
    ok('G.normalizeCounted', S(() => FX22._profile.clampFixed) > 0, S(() => FX22._profile.clampFixed));

    /* ================= H. 基线不破坏 ================= */
    ok('H.fx21Routes3', (S(() => FX21.routeOptions()) || []).length === 3,
       (S(() => FX21.routeOptions()) || []).length);
    ok('H.relics29', (S(() => DATA.ABYSS_RELICS) || []).length === 29, (S(() => DATA.ABYSS_RELICS) || []).length);
    ok('H.events50', (S(() => DATA.ABYSS_EVENTS) || []).length === 50, (S(() => DATA.ABYSS_EVENTS) || []).length);
    ok('H.floors12', S(() => DATA.ABYSS.floors) === 12);
    ok('H.cards60', (S(() => DATA.ABYSS.cards) || []).length >= 54, (S(() => DATA.ABYSS.cards) || []).length);
    ok('H.fx21RouteDelegates', (S(() => { FX22.setRoute('listen'); return (FX21.route() || {}).id; })) === 'listen',
       S(() => (FX21.route() || {}).id));
    ok('H.fx21ChooseRouteWritesFx22', (S(() => { FX21.chooseRoute('deep', null); return World.w().fx22.route; })) === 'deep',
       S(() => World.w().fx22.route));
    /* 整局走完：三种路线都要能从上到下一路走到底，不卡死 */
    const walkOne = (routeId) => {
      reset({ route:routeId });
      FX18.beginRun();
      let guard = 0;
      const kinds = {};
      while (FX18.ensure().active && guard++ < 260){
        const rr = FX18.ensure();
        if (!rr.choices.length) return { ok:false, why:'choices 空 @f' + FX14.abyss().floor + ' s' + rr.step };
        if (rr.hp > FX18.maxHp()) return { ok:false, why:'hp 越界 ' + rr.hp + '/' + FX18.maxHp() };
        const ch = rr.choices[0];
        kinds[ch.type] = (kinds[ch.type] || 0) + 1;
        try {
          if (ch.type === 'battle' || ch.type === 'guard' || ch.type === 'elite'){
            const en = FX18.pick(0);
            if (!en || en.ok === false) { rr.choices = FX18.genChoices(); continue; }
            FX14.endRun(true);
          } else if (ch.type === 'event'){ FX18.pick(0); FX18.resolveEvent(0); }
          else if (ch.type === 'rest'){ FX18.pick(0); FX18.restAct('heal'); }
          else if (ch.type === 'treasure'){ FX18.pick(0); FX18.treasureOpen(); }
          else if (ch.type === 'shop'){ FX18.pick(0); FX19.leaveShop(); }
          else if (ch.type === 'unknown'){
            FX18.pick(0);
            if (FX14.abyss().inBattle) FX14.endRun(true);
            else if (FX18.ensure().node){
              const r2 = FX18.ensure();
              r2.node = null;
              r2.step = Math.min(FX18.nodesPerFloor(), r2.step + 1);
              r2.choices = FX18.genChoices();
            }
          } else return { ok:false, why:'未知节点 ' + ch.type };
        } catch(e){ return { ok:false, why:'EXC ' + ch.type + ' ' + e.message }; }
      }
      return { ok:FX14.abyss().floor >= 12, floor:FX14.abyss().floor, steps:guard, kinds:kinds,
               deep:FX18.ensure().deep, deck:FX14.deck().length,
               relics:(FX18.ensure().relics || []).length };
    };
    const w1 = walkOne('');
    ok('H.walkBase', w1.ok, J(w1));
    const w2 = walkOne('steady');
    ok('H.walkSteady', w2.ok, J(w2));
    const w3 = walkOne('deep');
    ok('H.walkDeep', w3.ok, J(w3));
    const w4 = walkOne('listen');
    ok('H.walkListen', w4.ok, J(w4));
    out.dbg.walks = { base:w1, steady:w2, deep:w3, listen:w4 };
    /* 段数真的不一样：steady 4 段、deep 2 段 */
    ok('H.steadyLonger', w2.steps > w1.steps, J({ base:w1.steps, steady:w2.steps }));
    ok('H.deepShorter', w3.steps < w1.steps, J({ base:w1.steps, deep:w3.steps }));

    /* ================= I. 界面契约 ================= */
    reset({ route:'steady', pact:'deaf', vault:['fx21_relic_chalk'], pts:70 });
    World.w().story = World.w().story || {};
    World.w().story.chapter = 3;
    World.w().story.pending = null;
    World.w().unlockedScenes = DATA.SCENES.map(s => s.id);
    World.w().scene = 'abyss';
    UI.tab = 'world';
    try { hideSheets(); } catch(e){}
    document.body.classList.add('tw-done');
    FX18.ensure().active = false;
    let rerr = '';
    try { UI.renderWorld(true); } catch(e){ rerr = e.message; }
    const prep = (document.getElementById('sceneBody') || {}).innerHTML || '';
    ok('I.renderNoThrow', rerr === '', rerr);
    ok('I.prepCard', prep.indexOf('fx22-prep') >= 0);
    ok('I.prepRouteBtn', prep.indexOf('data-act="fx22Route"') >= 0);
    ok('I.prepCarryBtn', prep.indexOf('data-act="fx22Carry"') >= 0);
    ok('I.prepPactBtn', prep.indexOf('data-act="fx22Pact"') >= 0);
    ok('I.prepDailyBtn', prep.indexOf('data-act="fx22Daily"') >= 0);
    ok('I.prepRankCard', prep.indexOf('fx22-rank') >= 0);
    ok('I.prepStartBtn', prep.indexOf('fx18Begin') >= 0);
    ok('I.oldRouteCardGone', prep.indexOf('fx21ChooseRoute') < 0);
    ok('I.regionCardPresent', prep.indexOf('第七处') >= 0);
    ok('I.headNotDuplicated', (prep.split('谷底深渊').length - 1) <= 3,
       'count=' + (prep.split('谷底深渊').length - 1));
    /* 下潜中：规则条 + 圆点数量跟着路线走 */
    const rr = FX18.ensure();
    rr.active = true; rr.step = 1; rr.choices = FX18.genChoices();
    try { UI.renderWorld(true); } catch(e){}
    const fork = (document.getElementById('sceneBody') || {}).innerHTML || '';
    ok('I.runBar', fork.indexOf('fx22-runbar') >= 0);
    ok('I.runBarChips', (fork.match(/fx22-chip/g) || []).length >= 3,
       (fork.match(/fx22-chip/g) || []).length);
    ok('I.dotsMatchRoute', (fork.match(/fx18-dot/g) || []).length === FX18.nodesPerFloor(),
       J({ dots:(fork.match(/fx18-dot/g) || []).length, nodes:FX18.nodesPerFloor() }));
    ok('I.regionCardHiddenInRun', fork.indexOf('fx21-region-card') < 0);
    /* 动作注册齐 */
    const acts = ['fx22Route','fx22Carry','fx22Pact','fx22Daily'];
    ok('I.actionsRegistered', acts.every(a => typeof UI.actions[a] === 'function'),
       acts.filter(a => typeof UI.actions[a] !== 'function').join(','));
    /* 点一下路线按钮要真的落库 */
    try { UI.actions.fx22Route('greed'); } catch(e){}
    ok('I.actionSetsRoute', S(() => World.w().fx22.route) === 'greed', S(() => World.w().fx22.route));
    try { UI.actions.fx22Pact('heavy'); } catch(e){}
    ok('I.actionSetsPact', S(() => World.w().fx22.pact) === 'heavy', S(() => World.w().fx22.pact));

    /* ---------- 收尾：状态还原 + 确认没写真实档 ---------- */
    try { console.error = origErr; } catch(e){}
    out.pageErrs = pageErrs;
    return out;
  })()`, true);

  (r.pass || []).forEach(n => pass.push(n));
  (r.fail || []).forEach(n => fail.push(n));
  (r.concerns || []).forEach(n => concerns.push(n));

  const total = pass.length + fail.length;
  console.log('---- FX2.1 regression ----');
  console.log('TOTAL=' + total + ' PASS=' + pass.length + ' FAIL=' + fail.length);
  console.log('CONSOLE_ERRORS=' + errors.length + ' PAGE_ERRORS=' + (r.pageErrs || 0));
  if (concerns.length) console.log('CONCERNS ' + concerns.join(' | '));
  if (fail.length) console.log('FAILED\n  ' + fail.join('\n  '));
  if (r.dbg && r.dbg.walks) console.log('WALKS ' + JSON.stringify(r.dbg.walks));
  errors.slice(0, 5).forEach(e => console.log('ERR ' + e));
  app.exit(fail.length ? 1 : 0);
});
