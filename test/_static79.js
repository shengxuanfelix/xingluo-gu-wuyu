'use strict';
/* =========================================================
   _static79.js —— 纯 Node 静态门禁（不启动游戏、不弹窗）
   校验 world79 包装、双伴侣契约、移动同步与禁词。
   ========================================================= */
'use strict';
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const crypto = require('crypto');
const ROOT = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const pass = [], fail = [];
const ok = (n, c, x) => c ? pass.push(n) : fail.push(n + (x !== undefined ? ' :: ' + x : ''));

const w79 = read('js/world79.js');
const reg8 = read('test/regression8.js');
const reg9 = read('test/regression9.js');
const reg79 = read('test/regression79.js');
const idx = read('index.html');
const mIdx = read('mobile/www/index.html');
const mJs = read('mobile/www/js/world79.js');
const w80 = read('js/world80.js');
const mJs80 = read('mobile/www/js/world80.js');
const reg80 = read('test/regression80.js');
const w81 = read('js/world81.js');
const mJs81 = read('mobile/www/js/world81.js');
const reg81 = read('test/regression81.js');
const w82 = read('js/world82.js');
const mJs82 = read('mobile/www/js/world82.js');
const reg82 = read('test/regression82.js');
const d83 = read('js/data83.js'), w83 = read('js/world83.js'), u83 = read('js/ui83.js');
const mD83 = read('mobile/www/js/data83.js'), mW83 = read('mobile/www/js/world83.js'), mU83 = read('mobile/www/js/ui83.js');
const reg83 = read('test/regression83.js');
const w84 = read('js/world84.js'), mW84 = read('mobile/www/js/world84.js'), reg84 = read('test/regression84.js');
const w85 = read('js/world85.js'), mW85 = read('mobile/www/js/world85.js'), reg85 = read('test/regression85.js');
const reg86 = read('test/regression86.js');
const u87 = read('js/ui87.js'), mU87 = read('mobile/www/js/ui87.js'), reg87 = read('test/regression87.js');
const u88 = read('js/ui88.js'), mU88 = read('mobile/www/js/ui88.js'), reg88 = read('test/regression88.js');
const reg90 = read('test/regression90.js'), reg91 = read('test/regression91.js'), reg92 = read('test/regression92.js'), reg93 = read('test/regression93.js');
const d94 = read('js/data94.js'), w94 = read('js/world94.js'), u94 = read('js/ui94.js');
const mD94 = read('mobile/www/js/data94.js'), mW94 = read('mobile/www/js/world94.js'), mU94 = read('mobile/www/js/ui94.js');
const reg94 = read('test/regression94.js');
const w96 = read('js/world96.js'), mW96 = read('mobile/www/js/world96.js'), reg96 = read('test/regression96.js');
const w101 = read('js/world101.js'), mW101 = read('mobile/www/js/world101.js'), reg101 = read('test/regression101.js');
const w102 = read('js/world102.js'), mW102 = read('mobile/www/js/world102.js'), reg102 = read('test/regression102.js');
const w103 = read('js/world103.js'), mW103 = read('mobile/www/js/world103.js'), reg103 = read('test/regression103.js');
const d97 = read('js/data97.js'), mD97 = read('mobile/www/js/data97.js');
const w97 = read('js/world97.js'), mW97 = read('mobile/www/js/world97.js');
const u97 = read('js/ui97.js'), mU97 = read('mobile/www/js/ui97.js'), reg97 = read('test/regression97.js');
const wrapscan = read('test/_wrapscan.js');
const s100 = read('style100.css'), mS100 = read('mobile/www/style100.css');
const u100 = read('js/ui100.js'), mU100 = read('mobile/www/js/ui100.js');

/* 1 包装与防重入 */
ok('fx79.init', /FX79\s*=\s*\{/.test(w79) && w79.indexOf('FX79.init()') > 0);
ok('fx79.wrappers', ['FX38.eggFinish', 'UI38.closeEgg', 'Wedding.ensure', 'World.migrateWorld']
  .every(k => w79.indexOf(k) >= 0 && w79.indexOf('_fx79Wrapped') >= 0));
ok('fx79.reentrant', w79.indexOf('const prevFlag = FX79._sceneCine') >= 0 &&
  w79.indexOf('FX79._sceneCine = prevFlag') >= 0);
ok('fx79.validDiva', w79.indexOf('validDiva(id)') >= 0 && w79.indexOf('DATA.DIVAS.some') >= 0);
ok('fx79.contractAPI', w79.indexOf('contract()') >= 0 && w79.indexOf('conflictSafe:true') >= 0);
ok('fx79.conflictGuard', w79.indexOf('conflictSkips++') >= 0 && w79.indexOf('cur !== snap.id') >= 0);
ok('fx79.finishedGuard', w79.indexOf('arguments[0] === true') >= 0);
ok('fx79.exactConfessed', w79.indexOf('.confessed = snap.confessed') >= 0);
ok('fx79.noWindow', w79.indexOf('window.') < 0);

/* 2 双伴侣契约 */
ok('reg8.contractMark', reg8.indexOf('FX79-CONTRACT') >= 0 && reg8.indexOf('dualPartnerKept') >= 0);
ok('reg9.contractMark', reg9.indexOf('FX79-CONTRACT') >= 0 && reg9.indexOf('dualPartnerKept') >= 0);
ok('reg.noStale', !/onePartnerEnforced|migrateOne/.test(reg8 + reg9));
ok('reg79.suite', /regression79/.test(read('test/_runall.sh')));
ok('reg79.exactAdded', reg79.indexOf('W4.exactConfessed') >= 0);

/* 2b world80 导入路径归零层 */
ok('fx80.init', /FX80\s*=\s*\{/.test(w80) && w80.indexOf('FX80.init()') > 0);
ok('fx80.wrapper', w80.indexOf("globalThis, 'applyImport'") > 0 && w80.indexOf('_fx80Wrapped') > 0);
ok('fx80.reset', w80.indexOf('resetTodayStats()') > 0 && w80.indexOf('state.pomoToday = 0') > 0 &&
  w80.indexOf('state.focusMinToday = 0') > 0 && w80.indexOf('state.statDate = ts') > 0);
ok('fx80.contract', w80.indexOf('importStatsReset:true') > 0 && w80.indexOf('alignWithLoad:true') > 0);
ok('reg80.suite', /regression80/.test(read('test/_runall.sh')));
ok('reg80.asserts', reg80.indexOf('B1.pomoReset') > 0 && reg80.indexOf('B3.keepToday') > 0);

/* 2c world81 歌姬脏档清洗层 */
ok('fx81.init', /FX81\s*=\s*\{/.test(w81) && w81.indexOf('FX81.init()') > 0);
ok('fx81.wrapper', w81.indexOf("this.install(World, 'migrateWorld'") > 0 && w81.indexOf('_fx81Wrapped') > 0);
ok('fx81.clean', w81.indexOf('clean(w)') > 0 && w81.indexOf("typeof r !== 'object' || Array.isArray(r)") > 0);
ok('fx81.contract', w81.indexOf('divaShapeSafe:true') > 0 && w81.indexOf('migrateSanitize:true') > 0);
ok('reg81.suite', /regression81/.test(read('test/_runall.sh')));
ok('reg81.asserts', reg81.indexOf('B.dirtyNoCrash') > 0 && reg81.indexOf('C.keepHearts') > 0);

/* 2d world82 数值脏档清洗层 */
ok('fx82.init', /FX82\s*=\s*\{/.test(w82) && w82.indexOf('FX82.init()') > 0);
ok('fx82.wrapper', w82.indexOf("this.install(World, 'migrateWorld'") > 0 && w82.indexOf('_fx82Wrapped') > 0);
ok('fx82.clean', w82.indexOf('clean(w)') > 0 && w82.indexOf('isFinite(n) || n < 0') > 0 &&
  w82.indexOf('delete w.inv[k]') > 0);
ok('fx82.contract', w82.indexOf('skillNonNeg:true') > 0 && w82.indexOf('invNonNeg:true') > 0 && w82.indexOf('numNonNeg:true') > 0);
ok('reg82.suite', /regression82/.test(read('test/_runall.sh')));
ok('reg82.asserts', reg82.indexOf('B.skillsZero') > 0 && reg82.indexOf('C.keepInv') > 0);

/* 2d2 FX83 山谷足迹创新层 */
ok('fx83.data', d83.indexOf('DATA.FX83') === 0 || d83.indexOf('DATA.FX83 =') > 0);
ok('fx83.noPush', d83.indexOf('DATA.SCENES.push') < 0 && d83.indexOf('DATA.MAPS.push') < 0);
ok('fx83.world', w83.indexOf('FX83 = {') > 0 && w83.indexOf("Hooks.on('sceneSwitch'") > 0 && w83.indexOf('_fx83Wrapped') > 0);
ok('fx83.ui', u83.indexOf('UI83 = {') > 0 && u83.indexOf('fx83-foot') > 0 && u83.indexOf('UI.afterRender.push') > 0);
ok('fx83.noEco', w83.indexOf('noEconomy:true') > 0 && u83.indexOf('state.coins') < 0);
ok('reg83.suite', /regression83/.test(read('test/_runall.sh')));
ok('reg83.asserts', reg83.indexOf('B.dedup') > 0 && reg83.indexOf('D.noEconomy') > 0);
/* FX84 诊断聚合门面 */
ok('fx84.aggregate', w84.indexOf('FXDiag = {') > 0 && w84.indexOf('all()') > 0 && w84.indexOf('errorCount()') > 0);
ok('fx84.readonly', w84.indexOf('readOnly:true') > 0 && w84.indexOf('wrappers:0') > 0);
ok('reg84.suite', /regression84/.test(read('test/_runall.sh')));
ok('reg84.asserts', reg84.indexOf('D.readOnly') > 0 && reg84.indexOf('E.caughtThrow') > 0);
/* FX85 migrate 清洗契约门面 */
ok('fx85.contract', w85.indexOf('FXMigrate = {') > 0 && w85.indexOf('contract()') > 0 && w85.indexOf('verify()') > 0);
ok('fx85.layers', w85.indexOf("id:'fx79'") > 0 && w85.indexOf("id:'fx81'") > 0 && w85.indexOf("id:'fx82'") > 0 && w85.indexOf("id:'fx83'") > 0 && w85.indexOf("id:'fx80'") > 0);
ok('reg85.suite', /regression85/.test(read('test/_runall.sh')));
ok('reg85.asserts', reg85.indexOf('D.detectMissing') > 0 && reg85.indexOf('C.verifyOk') > 0);
/* FX86 足迹里程碑（扩展 FX83 层） */
ok('fx86.milestones', d83.indexOf('milestones:') > 0 && w83.indexOf('checkMilestone(f)') > 0);
ok('fx86.keepMark', w83.indexOf("k.indexOf('_ms') === 0") > 0);
ok('reg86.suite', /regression86/.test(read('test/_runall.sh')));
ok('reg86.asserts', reg86.indexOf('B.at25') > 0 && reg86.indexOf('E.noEconomy') > 0);
/* FX87 伴侣舞台关态渲染去重 */
ok('fx87.wrapper', u87.indexOf('FX87UI = {') > 0 && u87.indexOf("this.install(UI73, 'render'") > 0 && u87.indexOf('_fx87Wrapped') > 0);
ok('fx87.inherit', u87.indexOf('this.inherit(wrapped, dst[name])') > 0 && u87.indexOf('isIdleCollapsed()') > 0);
ok('reg87.suite', /regression87/.test(read('test/_runall.sh')));
ok('reg87.asserts', reg87.indexOf('B.idleSkip') > 0 && reg87.indexOf('C.thenSkip') > 0);
/* FX8.8 里程碑徽章扩展 + 足迹卡渲染去重 */
ok('fx88.milestone', w83.indexOf('milestonesGot()') > 0 && u83.indexOf('fx83-badge') > 0 && u83.indexOf('fx83-mstone') > 0);
ok('fx88.dedup', u88.indexOf('FX88UI = {') > 0 && u88.indexOf("this.install(UI83, 'afterRender'") > 0 && u88.indexOf('_fx88Wrapped') > 0 && u88.indexOf('this.inherit(wrapped') > 0);
ok('reg88.suite', /regression88/.test(read('test/_runall.sh')));
ok('reg88.asserts', reg88.indexOf('B.badgeShown') > 0 && reg88.indexOf('C.nodeKept') > 0);
/* R90-R92 清洗加固：足迹脏值 / 孤儿徽章 / 经济脏档 */
ok('fx90.cleanLimit', w83.indexOf('maxDay') > 0 && w83.indexOf('v.at') > 0);
ok('fx91.orphan', w83.indexOf('seen >= m.n') > 0);
ok('fx92.ecoSanitize', w82.indexOf('shop.stock') > 0 && w82.indexOf('diner.orders') > 0 && w82.indexOf('ecoFixed') > 0);
ok('reg90.suite', /regression90/.test(read('test/_runall.sh')));
ok('reg91.suite', /regression91/.test(read('test/_runall.sh')));
ok('reg92.suite', /regression92/.test(read('test/_runall.sh')));
ok('reg9002.asserts', reg90.indexOf('A.msFutureCleared') > 0 && reg91.indexOf('A.orphanCleared') > 0 && reg92.indexOf('A.negPriceNoGain') > 0);
/* R93 casino.plays + season.seen 数字键清洗 */
ok('fx93.clean', w82.indexOf('casino.plays') > 0 && w82.indexOf('allDigitKeys') > 0 && w82.indexOf('festSeen') > 0);
ok('reg93.suite', /regression93/.test(read('test/_runall.sh')));
ok('reg93.asserts', reg93.indexOf('A.playsCleaned') > 0 && reg93.indexOf('B.seenDigitCleared') > 0);
/* FX9.4 初见回顾创新层 */
ok('fx94.data', d94.indexOf('DATA.FX94 =') === 0 || d94.indexOf('DATA.FX94 =') > 0);
ok('fx94.noPush', d94.indexOf('DATA.SCENES.push') < 0 && d94.indexOf('DATA.MAPS.push') < 0);
ok('fx94.world', w94.indexOf('FX94 = {') > 0 && w94.indexOf('patchRecord') > 0 && w94.indexOf('patchMigrate') > 0 && w94.indexOf('_fx94Wrapped') > 0);
ok('fx94.ui', u94.indexOf('UI94 = {') > 0 && u94.indexOf('fx94-timeline') > 0 && u94.indexOf('data-act="fx94Detail"') > 0);
ok('fx94.noEcoSpoiler', w94.indexOf('noEconomy:true') > 0 && w94.indexOf('noSpoiler:true') > 0 && w94.indexOf("detail('__ghost__')") < 0);
ok('reg94.suite', /regression94/.test(read('test/_runall.sh')));
ok('reg94.asserts', reg94.indexOf('E.noSpoiler') > 0 && reg94.indexOf('I.noEconomy') > 0);

/* 3 脚本装载顺序（桌面 + 移动） */
const order = [['js/ui78.js','js/world79.js'],['js/world79.js','js/world80.js'],['js/world80.js','js/world81.js'],['js/world81.js','js/world82.js'],['js/world82.js','js/world83.js'],['js/world83.js','js/ui83.js'],['js/ui83.js','js/ui87.js'],['js/ui87.js','js/ui88.js'],['js/ui88.js','js/world84.js'],['js/world84.js','js/world85.js'],['js/world85.js','js/world96.js'],['js/world96.js','js/world94.js'],['js/world94.js','js/world97.js'],['js/world97.js','js/ui94.js'],['js/ui94.js','js/ui97.js'],['js/ui97.js','js/boot.js']];
order.forEach(([a, b]) => {
  ok('desktop.order.' + b, idx.indexOf(a) > 0 && idx.indexOf(b) > idx.indexOf(a));
  ok('mobile.order.' + b, mIdx.indexOf(a) > 0 && mIdx.indexOf(b) > mIdx.indexOf(a));
});
ok('mobile.world79Loaded', mIdx.indexOf('js/world79.js') > 0);
ok('desktop.world80Loaded', idx.indexOf('js/world80.js') > 0);
ok('mobile.world80Loaded', mIdx.indexOf('js/world80.js') > 0);
ok('desktop.world81Loaded', idx.indexOf('js/world81.js') > 0);
ok('mobile.world81Loaded', mIdx.indexOf('js/world81.js') > 0);
ok('desktop.world82Loaded', idx.indexOf('js/world82.js') > 0);
ok('mobile.world82Loaded', mIdx.indexOf('js/world82.js') > 0);
ok('mobile.data83Loaded', mIdx.indexOf('js/data83.js') > 0);
ok('mobile.world83Loaded', mIdx.indexOf('js/world83.js') > 0);
ok('mobile.ui83Loaded', mIdx.indexOf('js/ui83.js') > 0);
ok('mobile.ui87Loaded', mIdx.indexOf('js/ui87.js') > 0);
ok('mobile.ui88Loaded', mIdx.indexOf('js/ui88.js') > 0);
ok('mobile.world84Loaded', mIdx.indexOf('js/world84.js') > 0);
ok('mobile.world85Loaded', mIdx.indexOf('js/world85.js') > 0);
ok('mobile.data94Loaded', mIdx.indexOf('js/data94.js') > 0);
ok('mobile.world94Loaded', mIdx.indexOf('js/world94.js') > 0);
ok('mobile.ui94Loaded', mIdx.indexOf('js/ui94.js') > 0);

/* 3b world96 计数清洗层 + world97/ui97 体检卡 + M2 自动发现门禁 */
ok('fx96.init', /FX96\s*=\s*\{/.test(w96) && w96.indexOf('FX96.init()') > 0 && w96.indexOf('_fx96Wrapped') > 0);
ok('fx96.numNumber', w96.indexOf("typeof raw !== 'number'") > 0 && w96.indexOf('m[k] = n') > 0);
ok('fx96.fields', ['casino.boughtToday','casino.won','casino.lost','casino.streak','casino.pityWins',
  'shop.bought','shop.boughtToday','diner.rep','diner.rev','diner.served','diner.lv','daily.exchange']
  .every(k => w96.indexOf(k.split('.')[1]) > 0));
ok('fx96.contract', w96.indexOf('noEconomy:true') > 0 && w96.indexOf('bounded:[') > 0);
ok('reg96.suite', /regression96/.test(read('test/_runall.sh')) && reg96.indexOf('B.limitBlocked') > 0);
ok('fx97.init', /FXHealth\s*=\s*\{/.test(w97) && w97.indexOf('FXHealth.init()') > 0);
ok('fx97.readOnly', w97.indexOf('readOnly:true') > 0 && w97.indexOf('noEconomy:true') > 0 && w97.indexOf('noSpoiler:true') > 0);
ok('fx97.mask', w97.indexOf("['FX82','FX96','FX83','FX94','FX79','FX97']") > 0 && w97.indexOf('FX96') > 0);
const w97code = w97.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');
ok('fx97.noFxdiagSide', w97code.indexOf('FXDiag.errorCount') < 0 && w97code.indexOf('FXDiag.all()') < 0);
ok('ui97.init', /UI97\s*=\s*\{/.test(u97) && u97.indexOf('UI97.init()') > 0 && u97.indexOf('_fx97Wrapped') > 0);
ok('ui97.node', u97.indexOf('fx97-health') > 0 && u97.indexOf("data-extra") > 0);
ok('ui97.inherit', u97.indexOf("_fx') === 0") > 0 && u97.indexOf('wrapped[k] = prev[k]') > 0);
ok('ui97.dedup', u97.indexOf('_fx97Sig') > 0 && u97.indexOf('skipped++') > 0);
ok('ui97.noWindow', u97.indexOf('window.') < 0);
ok('data97.cfg', d97.indexOf('DATA.FX97') > 0 && /农场体检/.test(d97));
ok('data97.noSpoiler', !/绝望|贾巴沃克|学级裁判|触发条件|五十|九十五/.test(d97.replace(/\/\*[\s\S]*?\*\//g,'')));
ok('reg97.suite', /regression97/.test(read('test/_runall.sh')) && reg97.indexOf('G.noSpoiler') > 0);
ok('m2.wrapscan', wrapscan.indexOf('discover.nonEmpty') > 0 && wrapscan.indexOf('byteEqual') > 0 && wrapscan.indexOf('regRegistered') > 0);

/* 3c 设计收口层 style98/99 + 设计门禁 */
const s98 = read('style98.css'), s99 = read('style99.css');
const mS98 = read('mobile/www/style98.css'), mS99 = read('mobile/www/style99.css');
const designcheck = read('test/_designcheck.js');
const BAN_CSS = /!important|@keyframes|\bopacity\s*:|\banimation\s*:|\btransition\s*:|\btransform\s*:|is-full/;
ok('style98.noBan', !BAN_CSS.test(s98));
ok('style99.noBan', !BAN_CSS.test(s99));
ok('style98.byteEqual', s98 === mS98);
ok('style99.byteEqual', s99 === mS99);
ok('style98.loaded', idx.indexOf('style98.css') > 0 && mIdx.indexOf('style98.css') > 0);
ok('style99.loaded', idx.indexOf('style99.css') > 0 && mIdx.indexOf('style99.css') > 0);
ok('designcheck.exists', designcheck.indexOf('DESIGN PASS=') > 0 && designcheck.indexOf('radiusLadder') > 0);
ok('style100.noBan', !BAN_CSS.test(s100));
ok('style100.byteEqual', s100 === mS100);
ok('style100.loaded', idx.indexOf('style100.css') > 0 && mIdx.indexOf('style100.css') > 0);
ok('ui100.init', /UI100\s*=\s*\{/.test(u100) && u100.indexOf('UI100.init()') > 0 && u100.indexOf('_fx100Wrapped') > 0);
ok('ui100.byteEqual', u100 === mU100);
ok('ui100.loaded', idx.indexOf('js/ui100.js') > 0 && mIdx.indexOf('js/ui100.js') > 0);
ok('ui100.noBan', !BAN_CSS.test(u100.replace(/\/\*[\s\S]*?\*\//g,'')));
['js/world96.js','mobile/www/js/world96.js','js/data97.js','mobile/www/js/data97.js',
 'js/world97.js','mobile/www/js/world97.js','js/ui97.js','mobile/www/js/ui97.js'].forEach(f => {
  const local = f.indexOf('mobile/') === 0 ? f.replace('mobile/www/js/','js/') : f;
  ok('byte.' + f, read(f) === read(local));
});
ok('mobile.world96Loaded', mIdx.indexOf('js/world96.js') > 0);
ok('mobile.data97Loaded', mIdx.indexOf('js/data97.js') > 0);
ok('mobile.world97Loaded', mIdx.indexOf('js/world97.js') > 0);

/* 3e world102 增益元素脏档清洗（buffs[]） */
ok('fx102.init', /FX102\s*=\s*\{/.test(w102) && w102.indexOf('FX102.init()') > 0 && w102.indexOf('_fx102Wrapped') > 0);
ok('fx102.fields', w102.indexOf('cleanBuffs') > 0 && w102.indexOf("typeof b.kind !== 'string'") > 0 && w102.indexOf('!isFinite(val)') > 0);
ok('fx102.contract', w102.indexOf('noEconomy:true') > 0 && w102.indexOf('buffShape:true') > 0);
ok('fx102.byteEqual', w102 === mW102);
ok('fx102.loaded', idx.indexOf('js/world102.js') > 0 && mIdx.indexOf('js/world102.js') > 0);
ok('reg102.suite', /regression102/.test(read('test/_runall.sh')) && reg102.indexOf('B.noThrow') > 0);

/* 3f world103 计时型数组元素清洗（eggs/barrels/season.hist） */
ok('fx103.init', /FX103\s*=\s*\{/.test(w103) && w103.indexOf('FX103.init()') > 0 && w103.indexOf('_fx103Wrapped') > 0);
ok('fx103.fields', w103.indexOf('cleanEggs(w)') > 0 && w103.indexOf('cleanBarrels(w)') > 0 && w103.indexOf('cleanHist(w)') > 0);
ok('fx103.minBug', w103.indexOf('Number(e.minutes)') > 0 && w103.indexOf('Number(e.min)') < 0);
ok('fx103.contract', w103.indexOf('noEconomy:true') > 0 && w103.indexOf('timerShape:true') > 0);
ok('fx103.byteEqual', w103 === mW103);
ok('fx103.loaded', idx.indexOf('js/world103.js') > 0 && mIdx.indexOf('js/world103.js') > 0);
ok('reg103.suite', /regression103/.test(read('test/_runall.sh')) && reg103.indexOf('D.noFreeGold') > 0);
ok('mobile.ui97Loaded', mIdx.indexOf('js/ui97.js') > 0);
/* 3d world101 结构型脏档清洗（workshops.queue / barrelSlots / daily.quests） */
ok('fx101.init', /FX101\s*=\s*\{/.test(w101) && w101.indexOf('FX101.init()') > 0 && w101.indexOf('_fx101Wrapped') > 0);
ok('fx101.fields', w101.indexOf('cleanQuests') > 0 && w101.indexOf('cleanQueue') > 0 && w101.indexOf('cleanSlots') > 0);
ok('fx101.negStart', w101.indexOf('start < 0') > 0 && w101.indexOf('coins\'\'].forEach') > 0 || w101.indexOf("['coins','petCoins']") > 0);
ok('fx101.contract', w101.indexOf('noEconomy:true') > 0 && w101.indexOf('questShape:true') > 0);
ok('fx101.byteEqual', w101 === mW101);
ok('fx101.loaded', idx.indexOf('js/world101.js') > 0 && mIdx.indexOf('js/world101.js') > 0);
ok('reg101.suite', /regression101/.test(read('test/_runall.sh')) && reg101.indexOf('G.noFreeReward') > 0);
ok('desktop.world96Loaded', idx.indexOf('js/world96.js') > 0);
ok('desktop.ui97Loaded', idx.indexOf('js/ui97.js') > 0);
ok('data97.beforeCore', idx.indexOf('js/data94.js') < idx.indexOf('js/data97.js') &&
  idx.indexOf('js/data97.js') < idx.indexOf('js/data79.js') &&
  idx.indexOf('js/data79.js') < idx.indexOf('js/core.js') &&
  mIdx.indexOf('js/data97.js') < mIdx.indexOf('js/core.js'));

/* 4 移动副本一致 */
ok('mobile.jsEqual', mJs === w79, [mJs.length, w79.length]);
ok('mobile.js80Equal', mJs80 === w80, [mJs80.length, w80.length]);
ok('mobile.js81Equal', mJs81 === w81, [mJs81.length, w81.length]);
ok('mobile.js82Equal', mJs82 === w82, [mJs82.length, w82.length]);
ok('mobile.d83Equal', mD83 === d83); ok('mobile.w83Equal', mW83 === w83); ok('mobile.u83Equal', mU83 === u83); ok('mobile.u87Equal', mU87 === u87); ok('mobile.u88Equal', mU88 === u88);
ok('mobile.d83Equal2', read('mobile/www/js/data83.js') === d83); ok('mobile.w83Equal2', read('mobile/www/js/world83.js') === w83); ok('mobile.u83Equal2', read('mobile/www/js/ui83.js') === u83); ok('mobile.w84Equal', mW84 === w84); ok('mobile.w85Equal', mW85 === w85); ok('mobile.d94Equal', mD94 === d94); ok('mobile.w94Equal', mW94 === w94); ok('mobile.u94Equal', mU94 === u94);

/* 5 内容红线：禁词只查新增层，旧台词不动 */
const banned = ['触发条件', '五十', '九十五', '仓鼠', '乐天', '枫树满格', '数到'];
banned.forEach(word => {
  ok('ban.' + word, w79.indexOf(word) < 0);
  ok('ban80.' + word, w80.indexOf(word) < 0);
  ok('ban81.' + word, w81.indexOf(word) < 0);
  ok('ban82.' + word, w82.indexOf(word) < 0);
  ok('ban83.' + word, (d83+w83+u83).indexOf(word) < 0);
  ok('ban84.' + word, w84.indexOf(word) < 0);
  ok('ban85.' + word, w85.indexOf(word) < 0);
  ok('ban94.' + word, (d94+w94+u94).indexOf(word) < 0);
  ok('ban87.' + word, u87.indexOf(word) < 0);
  ok('ban88.' + word, u88.indexOf(word) < 0);
});

/* 6 SW 缓存名必须跟内容走 */
{
  const www = path.join(ROOT, 'mobile', 'www');
  const files = [];
  const walk = d => fs.readdirSync(d, { withFileTypes:true }).forEach(e => {
    const p = path.join(d, e.name);
    if (e.isDirectory()) walk(p);
    else if (e.isFile() && e.name !== 'sw.js') files.push(p);
  });
  walk(www);
  files.sort();
  const h = crypto.createHash('sha256');
  files.forEach(f => {
    h.update(path.relative(www, f).split(path.sep).join('/'));
    h.update(fs.readFileSync(f));
  });
  const cache = 'xingluogu-mobile-' + h.digest('hex').slice(0, 12);
  ok('sw.cacheFresh', read('mobile/www/sw.js').indexOf('const CACHE = "' + cache + '"') >= 0, cache);
}

/* 7 语法自检：只调用 node --check，不启动游戏进程 */
['js/world79.js', 'mobile/www/js/world79.js', 'test/regression79.js',
 'test/regression8.js', 'test/regression9.js',
 'js/world80.js', 'mobile/www/js/world80.js', 'test/regression80.js',
 'js/world81.js', 'mobile/www/js/world81.js', 'test/regression81.js',
 'js/world82.js', 'mobile/www/js/world82.js', 'test/regression82.js',
 'js/data83.js','mobile/www/js/data83.js','js/world83.js','mobile/www/js/world83.js',
 'js/ui83.js','mobile/www/js/ui83.js','test/regression83.js',
 'js/world84.js','mobile/www/js/world84.js','test/regression84.js',
 'js/world85.js','mobile/www/js/world85.js','test/regression85.js',
 'test/regression86.js',
 'js/ui87.js','mobile/www/js/ui87.js','test/regression87.js',
 'js/ui88.js','mobile/www/js/ui88.js','test/regression88.js',
 'test/regression90.js','test/regression91.js','test/regression92.js','test/regression93.js',
 'js/data94.js','mobile/www/js/data94.js','js/world94.js','mobile/www/js/world94.js',
 'js/ui94.js','mobile/www/js/ui94.js','test/regression94.js',
 'js/world96.js','mobile/www/js/world96.js','test/regression96.js',
 'js/world101.js','mobile/www/js/world101.js','test/regression101.js',
 'js/world102.js','mobile/www/js/world102.js','test/regression102.js',
 'js/world103.js','mobile/www/js/world103.js','test/regression103.js',
 'js/data97.js','mobile/www/js/data97.js','js/world97.js','mobile/www/js/world97.js',
 'js/ui97.js','mobile/www/js/ui97.js','test/regression97.js','test/_wrapscan.js','js/ui100.js','mobile/www/js/ui100.js','test/_designcheck.js','test/_static79.js'].forEach(f => {
  try {
    execFileSync(process.execPath, ['--check', path.join(ROOT, f)], { stdio:'ignore' });
    ok('syntax.' + f, true);
  } catch (e){ ok('syntax.' + f, false, String(e && e.status)); }
});

console.log('STATIC79 PASS=' + pass.length + ' FAIL=' + fail.length + ' TOTAL=' + (pass.length + fail.length));
fail.forEach(f => console.log('  - ' + f));
process.exit(fail.length ? 1 : 0);
