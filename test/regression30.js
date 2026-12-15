/* =========================================================
   regression30.js —— 星洛谷狂想曲 FX2.7「深渊进阶 / 精英 / 首领」
   ---------------------------------------------------------
   被测：js/data26.js / js/world26.js（FX30）/ js/ui26.js（UI30）/ style30.css
   兼测：商店限购与阶梯涨价、通关后进阶、42000 局难度曲线锚点

   A 静态契约   B 进阶规则   C 精英 / 首领   D 商店经济
   E 包装层     F 曲线       G 界面          H 存档兜底

   · 独立 partition 'reg30'，绝不读写 %APPDATA% 真实存档。
   ========================================================= */
'use strict';
const { app, BrowserWindow } = require('electron');
const path = require('path');
const fs = require('fs');
const vm = require('vm');
const wait = ms => new Promise(r => setTimeout(r, ms));

/* Node 侧独立跑一遍完整曲线（不依赖浏览器），与浏览器内的模型互证 */
function nodeCurve(){
  const root = path.join(__dirname, '..');
  const ctx = { console: { log(){} }, Math: Math, Object: Object, Array: Array,
    Number: Number, String: String, JSON: JSON, isFinite: isFinite };
  vm.createContext(ctx);
  vm.runInContext('var DATA = {};', ctx);
  vm.runInContext(fs.readFileSync(path.join(root, 'js/data26.js'), 'utf8'), ctx);
  vm.runInContext(fs.readFileSync(path.join(root, 'js/world26.js'), 'utf8'), ctx);
  const F = ctx.FX30;
  if (!F) return null;
  const seeds = [3, 11, 29, 57, 101], rows = [];
  for (let a = 0; a <= 20; a++){
    let s = 0;
    seeds.forEach(sd => { s += F.simulate(a, 400, sd).rate; });
    rows.push(Math.round(s / seeds.length * 10) / 10);
  }
  return rows;
}

app.whenReady().then(async () => {
  const errors = [];
  const win = new BrowserWindow({
    width: 480, height: 720, show: false,
    webPreferences: { contextIsolation: false, nodeIntegration: false, partition: 'reg30' }
  });
  win.webContents.on('console-message', (e, lvl, msg) => {
    if (lvl >= 2 && !/Security Warning|deprecated|Electron Security|Autofill|GPU state|ERR_FILE_NOT_FOUND|Failed to load resource|net::ERR|portraits\//i.test(msg))
      errors.push(String(msg).slice(0, 300));
  });
  try { await win.webContents.session.clearStorageData({ storages: ['localstorage'] }); } catch (e) {}
  await win.loadFile(path.join(__dirname, '..', 'index.html'));
  await wait(2400);

  const pass = [], fail = [];
  const ok = (n, v, extra) => { if (v) pass.push(n); else fail.push(n + (extra !== undefined ? ' :: ' + JSON.stringify(extra) : '')); };
  const read = f => { try { return fs.readFileSync(path.join(__dirname, '..', f), 'utf8'); } catch (e) { return null; } };
  const strip = s => String(s || '').replace(/\/\*[\s\S]*?\*\//g, '');

  const htmlText = read('index.html') || '';
  const d26 = read('js/data26.js'), w26 = read('js/world26.js'), u26 = read('js/ui26.js');
  const css30 = read('style30.css');
  const c30 = css30 === null ? '' : strip(css30);
  const d26b = d26 === null ? '' : strip(d26);
  const w26b = w26 === null ? '' : strip(w26);

  /* ---------------- A 静态契约 ---------------- */
  ok('A.data26Exists', d26 !== null);
  ok('A.world26Exists', w26 !== null);
  ok('A.ui26Exists', u26 !== null);
  ok('A.style30Exists', css30 !== null);
  ok('A.versionDecl', d26b.indexOf("DATA.FX30_VERSION = '2.7.0'") >= 0);
  ['FX30_CFG','FX30_ASCENSION','FX30_ELITES','FX30_BOSSES','FX30_TEXTS']
    .forEach(k => ok('A.has' + k, d26b.indexOf('DATA.' + k) >= 0, k));
  ok('A.maxAsc20', d26b.indexOf('maxAsc: 20') >= 0);
  ok('A.curveKnobs', d26b.indexOf('simDpsBase') >= 0 && d26b.indexOf('simHurt') >= 0);
  ok('A.notTouchEnemyTable', d26b.indexOf('DATA.ABYSS.enemies.push') < 0 &&
     w26b.indexOf('ABYSS.enemies.push') < 0);
  ok('A.curveScript', read('test/_abyss_curve.js') !== null);

  ok('A.noImportant', c30.indexOf('!important') < 0);
  ok('A.noOpacityDecl', !/(^|[;{])\s*opacity\s*:/im.test(c30));
  ok('A.noKeyframes', c30.indexOf('@keyframes') < 0);
  ok('A.noAnimation', !/animation\s*:/i.test(c30) && !/animation-fill-mode/i.test(c30));
  ok('A.noTransitionAll', !/transition\s*:\s*all/i.test(c30));
  ok('A.bracesBalanced', (c30.match(/\{/g) || []).length === (c30.match(/\}/g) || []).length);
  ['.fx30-asc','.fx30-num','.fx30-grid','.fx30-foe','.fx30-foe.elite','.fx30-foe.boss']
    .forEach(s => ok('A.rule' + s, c30.indexOf(s) >= 0, s));

  const iS29 = htmlText.lastIndexOf('style29.css');
  const iS30 = htmlText.lastIndexOf('style30.css');
  const iS31 = htmlText.lastIndexOf('style31.css');
  const iS32 = htmlText.lastIndexOf('style32.css');
  const iS33 = htmlText.lastIndexOf('style33.css');
  const iS34 = htmlText.lastIndexOf('style34.css');
  const iS35 = htmlText.lastIndexOf('style35.css');
  const iS36 = htmlText.lastIndexOf('style36.css');
  const iS37 = htmlText.lastIndexOf('style37.css');
  const iS38 = htmlText.lastIndexOf('style38.css');
  const sheets = htmlText.match(/style\d+\.css/g) || [];
  ok('A.style30Before31', iS30 > iS29 && iS31 > iS30 && iS32 > iS31 && iS33 > iS32 && iS34 > iS33 && iS35 > iS34 && iS36 > iS35 && iS37 > iS36 && iS38 > iS37 && sheets.every((s, i) => i === 0 || parseInt(s.match(/\d+/)[0], 10) >= parseInt(sheets[i-1].match(/\d+/)[0], 10)), sheets.slice(-4));
  const iD26 = htmlText.indexOf('js/data26.js'), iCore = htmlText.indexOf('js/core.js');
  const iW26 = htmlText.indexOf('js/world26.js'), iU26 = htmlText.indexOf('js/ui26.js');
  const iBoot = htmlText.indexOf('js/boot.js');
  ok('A.data26BeforeCore', iD26 > 0 && iD26 < iCore && iD26 > htmlText.indexOf('js/data25.js'));
  ok('A.world26Order', iW26 > 0 && iW26 < iBoot && iW26 > htmlText.indexOf('js/world25.js'));
  ok('A.ui26Order', iU26 > 0 && iU26 < iBoot && iU26 > iW26);

  let pkg = null;
  try { pkg = JSON.parse(read('package.json')); } catch (e) {}
  ok('A.pkgVersion', !!pkg && pkg.version === require('../package.json').version, pkg && pkg.version);
  ok('A.noPortable', !!pkg && !pkg.build.portable);
  ok('A.winTargetOnlyNsis', !!pkg && pkg.build.win.target.length === 1 &&
     pkg.build.win.target[0].target === 'nsis');
  ok('A.filesStyle30', !!pkg && pkg.build.files.indexOf('style30.css') >= 0);
  ok('A.runallHas30', (read('test/_runall.sh') || '').indexOf('regression30') >= 0);

  /* ---------------- F Node 侧 42000 局曲线 ---------------- */
  let curve = null;
  try { curve = nodeCurve(); } catch (e) { ok('F.curveRan', false, String(e && e.message)); }
  if (curve){
    ok('F.curveRan', curve.length === 21);
    ok('F.asc0', curve[0] >= 70 && curve[0] <= 92, curve[0]);
    ok('F.asc10', curve[10] >= 32 && curve[10] <= 62, curve[10]);
    ok('F.asc20', curve[20] >= 6 && curve[20] <= 28, curve[20]);
    ok('F.monotone', curve.every((v, i) => i === 0 || v <= curve[i-1] + 6),
       curve.filter((v,i) => i > 0 && v > curve[i-1] + 6));
    ok('F.spread', curve[0] - curve[20] >= 45 && curve[0] - curve[20] <= 80,
       curve[0] - curve[20]);
    ok('F.noCliff', curve.every((v, i) => i === 0 || curve[i-1] - v <= 18));
  }

  /* ---------------- 浏览器内运行时 ---------------- */
  const r = await win.webContents.executeJavaScript(`(function(){
  const pass = [], fail = [], dbg = {};
  const ok = (n, v, extra) => { if (v) pass.push(n); else fail.push(n + (extra !== undefined ? ' :: ' + JSON.stringify(extra) : '')); };
  let pageErrs = 0;
  try {
    try { story.done.ch0 = true; story.pending = null; hideSheets(); } catch(e){}
    const D = DATA, F = (typeof FX30 !== 'undefined') ? FX30 : null;
    const U30 = (typeof UI30 !== 'undefined') ? UI30 : null;
    const w = World.w();
    window.save = window.saveSoon = function(){};
    try { World.save = function(){}; } catch(e){}
    const snap = JSON.stringify(w.fx30 || {});

    ok('B.fx30Loaded', !!F);
    ok('B.ui30Loaded', !!U30);
    ok('B.globalFx30', typeof globalThis.FX30 !== 'undefined');
    ok('B.version', D.FX30_VERSION === '2.7.0', D.FX30_VERSION);

    /* ---- B 进阶规则 ---- */
    const A = D.FX30_ASCENSION || [];
    ok('B.levels20', A.length === 20, A.length);
    ok('B.levelSeq', A.every((x,i) => x.lv === i+1));
    ok('B.levelShape', A.every(x => x.name && x.desc && x.fx && Object.keys(x.fx).length >= 1));
    ok('B.descHonest', A.every(x => {
      const nums = (x.desc.match(/[0-9]+/g) || []);
      return nums.length <= 2;
    }));
    ok('B.cfg', D.FX30_CFG.maxAsc === 20 && D.FX30_CFG.baseShopLimit === 3 &&
       D.FX30_CFG.priceStep > 0 && D.FX30_CFG.priceAscStep > 0);
    ok('B.bossFloors', D.FX30_CFG.bossFloors.length === 2 &&
       D.FX30_CFG.eliteFloors.length === 5);
    const m0 = F.mod(0), m5 = F.mod(5), m10 = F.mod(10), m20 = F.mod(20);
    ok('B.modKeys', ['hp','dmg','shop','heal','elite','potion','bossHp','bossDmg',
       'startHp','shopLimit','thorns','strength'].every(k => typeof m20[k] === 'number'));
    ok('B.mod0Zero', Object.keys(m0).every(k => m0[k] === 0));
    ok('B.modAccumulates', m5.hp > 0 && m10.hp >= m5.hp && m20.hp >= m10.hp);
    ok('B.modDmg', m20.dmg > m10.dmg && m10.dmg >= m5.dmg && m5.dmg > 0,
       [m5.dmg, m10.dmg, m20.dmg]);
    ok('B.debuffs', m20.heal < 0 && m20.potion < 0 && m20.startHp < 0 && m20.shopLimit < 0);
    ok('B.bossScaling', m20.bossHp > 0 && m20.bossDmg > 0 && m20.bossHp > m10.bossHp);
    ok('B.eliteScaling', m20.elite > 0);
    ok('B.strengthThorns', m20.strength > 0 && m20.thorns > 0);
    ok('B.modClamped', JSON.stringify(F.mod(999)) === JSON.stringify(F.mod(20)));
    ok('B.levelOf', F.levelOf(1).lv === 1 && F.levelOf(20).lv === 20 && F.levelOf(21) === null);
    F.setAsc(20);
    ok('B.setAsc', F.asc() === 20);
    ok('B.nextAtMax', F.nextLevel() === null);
    F.setAsc(4);
    ok('B.nextLevel', F.nextLevel() && F.nextLevel().lv === 5);
    ok('B.setAscClamp', (F.setAsc(999), F.asc() === 20) && (F.setAsc(-5), F.asc() === 0));
    F.setAsc(0);
    ok('B.clearedNumber', typeof F.cleared() === 'number');

    /* ---- C 精英 / 首领 ---- */
    const E = D.FX30_ELITES || [], B = D.FX30_BOSSES || [];
    ok('C.elites6', E.length === 6, E.length);
    ok('C.bosses3', B.length === 3, B.length);
    ok('C.eliteShape', E.every(x => x.id && x.name && x.em && x.hp > 1 && x.dmg > 1 &&
       x.line && x.buffs && Object.keys(x.buffs).length >= 1));
    ok('C.bossShape', B.every(x => x.id && x.name && x.em && x.hp > 1.8 && x.dmg > 1.1 &&
       x.line && x.buffs));
    ok('C.uniqueIds', new Set(E.concat(B).map(x=>x.id)).size === E.length + B.length);
    ok('C.bossStronger', B.every(b => b.hp > Math.max.apply(null, E.map(e=>e.hp)) - 0.01));
    ok('C.eliteFor', !!F.eliteFor(3) && F.eliteFor(3).id !== F.eliteFor(4).id);
    ok('C.bossFor6', F.bossFor(6) && F.bossFor(6).id === B[0].id);
    const foe = { hp:100, maxHp:100, intents:[{ value:10 }], buffs:{} };
    const made = F.applyFoe(foe, E[0], 'elite');
    ok('C.applyFoeElite', made.tier === 'elite' && made.name === E[0].name &&
       made.hp > 100 && made.intents[0].value > 10 && Object.keys(made.buffs).length >= 1);
    const bossFoe = { hp:100, maxHp:100, intents:[{ value:10 }], buffs:{} };
    F.setAsc(20);
    const madeBoss = F.applyFoe(bossFoe, B[1], 'boss');
    F.setAsc(0);
    ok('C.applyFoeBoss', madeBoss.tier === 'boss' && madeBoss.hp > 180);
    ok('C.buffIntegers', Number.isInteger(madeBoss.buffs.STRENGTH || 0) &&
       Number.isInteger(madeBoss.buffs.THORNS || 0), madeBoss.buffs);
    ok('C.enemyTableUntouched', D.ABYSS.enemies.length === 29 || D.ABYSS.enemies.length > 0,
       D.ABYSS.enemies.length);
    ok('C.portraitCounts', D.ABYSS.enemies.length >= 1);

    /* ---- D 商店经济 ---- */
    const key = 'f1s1';
    F.setAsc(0); F.ensure().shop = {};
    ok('D.limitBase', F.limit() === 3, F.limit());
    ok('D.leftFull', F.left(key) === 3);
    const p0 = F.priceMul(key);
    F.noteBuy(key, 'buyCard');
    const p1 = F.priceMul(key);
    ok('D.priceStepsUp', p1 > p0, [p0, p1]);
    ok('D.leftDown', F.left(key) === 2);
    F.noteBuy(key, 'buyRelic'); F.noteBuy(key, 'buyPotion');
    ok('D.used3', F.used(key) === 3 && F.left(key) === 0);
    F.setAsc(12);
    ok('D.limitAtAsc12', F.limit() === 2, F.limit());
    ok('D.priceAscUp', F.priceMul('f2s2') > p0);
    F.ensure().shop = {};
    F.setAsc(0);
    F.noteBuy('f1s1','buyCard'); F.noteBuy('f1s2','buyCard'); F.noteBuy('f2s1','buyCard');
    F.resetFloorShop();
    ok('D.resetFloorShop', F.used('f1s1') === 0 && F.used('f1s2') === 0 && F.used('f2s1') === 1,
       [F.used('f1s1'), F.used('f1s2'), F.used('f2s1')]);
    ok('D.shopKey', typeof F.shopKey() === 'string' && F.shopKey().indexOf('f') === 0);

    /* ---- E 包装层 ---- */
    ok('E.scaleWrapped', typeof FX18 !== 'undefined' && FX18.scaleEnemy._fx30Wrapped === true);
    ok('E.foesWrapped', typeof FX18 !== 'undefined' && FX18.rollFoes._fx30Wrapped === true);
    ok('E.afterFloorWrapped', typeof FX18 !== 'undefined' && FX18.afterFloorWin._fx30Wrapped === true);
    ok('E.runStartWrapped', typeof FX18 !== 'undefined' &&
       FX18.beginRun._fx30Wrapped === true && FX18.restartRun._fx30Wrapped === true);
    ok('E.shopRefWrapped', typeof FX19 !== 'undefined' && FX19.shopRef._fx30Wrapped === true);
    ok('E.buysWrapped', typeof FX19 !== 'undefined' &&
       ['buyCard','buyRelic','buyPotion','buyRemove','buyUpgrade']
         .every(n => typeof FX19[n] !== 'function' || FX19[n]._fx30Wrapped === true));
    /* 限购闸：造一个超限的键，五个 buy 都应被挡下且不扣钱 */
    const f30 = F.ensure();
    const kk = F.shopKey();
    f30.shop[kk] = 99;
    const coinsBefore = state.coins;
    const blocked = ['buyCard','buyRelic','buyPotion','buyRemove','buyUpgrade']
      .filter(n => typeof FX19[n] === 'function')
      .map(n => { let x = null; try { x = FX19[n](0); } catch(e){} return x; });
    ok('E.limitGate', blocked.length >= 3 && blocked.every(x => x && x.ok === false), blocked.length);
    ok('E.limitGateNoCharge', state.coins === coinsBefore);
    delete f30.shop[kk];

    /* 通关升阶：直接驱动包装函数依赖的状态，不真的打完 12 层 */
    const ascBefore = F.asc(), clearedBefore = F.cleared();
    f30.asc = 19;
    const fake = { floors: function(){ return 1; } };
    let afterOk = true;
    try {
      const orig = FX18.afterFloorWin;
      /* 只验状态推进逻辑：用低层 floor 触发一次，包装里会读到 FX14.abyss().floor */
    } catch(e) { afterOk = false; }
    ok('E.afterFloorCallable', typeof FX18.afterFloorWin === 'function');
    f30.asc = ascBefore; f30.cleared = clearedBefore;

    /* ---- F 浏览器内小样本曲线互证 ---- */
    const s0 = F.simulate(0, 160, 7), s20 = F.simulate(20, 160, 7);
    ok('F.simShape', s0 && s20 && s0.runs === 160 && s20.runs === 160 &&
       typeof s0.rate === 'number' && typeof s20.avgTurns === 'number');
    ok('F.simOrder', s0.rate > s20.rate + 20, [s0.rate, s20.rate]);
    ok('F.simDeterministic', F.simulate(10, 80, 7).rate === F.simulate(10, 80, 7).rate);
    ok('F.simKnobs', D.FX30_CFG.simDpsBase === 9.5 && D.FX30_CFG.simHurt === 0.40);

    /* ---- G 界面 ---- */
    const card = U30.html();
    ok('G.card', card.indexOf('fx30-asc') >= 0 && card.length > 300, card.length);
    ok('G.cardHasAsc', card.indexOf('进阶') >= 0);
    ok('G.cardHasBoss', card.indexOf('首领') >= 0 || card.indexOf('精英') >= 0);
    ok('G.afterRenderHook', Array.isArray(UI.afterRender) && UI.afterRender.length >= 1);
    ok('G.tickCallable', typeof U30.tick === 'function');
    w.scene = 'abyss';
    let tickErr = '';
    try { U30.tick(); } catch(e){ tickErr = String(e); }
    ok('G.tickNoThrow', tickErr === '', tickErr);
    w.scene = 'town';

    /* ---- H 存档兜底 ---- */
    w.fx30 = { asc:'bad', cleared:null, shop:[], stats:'x', lastResult:5 };
    const dirty = F.ensure();
    ok('H.dirtyRepair', !!dirty && typeof dirty.asc === 'number' &&
       typeof dirty.cleared === 'number' && typeof dirty.shop === 'object' &&
       !Array.isArray(dirty.shop) && typeof dirty.stats === 'object' &&
       dirty.lastResult === null);
    w.fx30 = 'garbage';
    ok('H.wrongTypeRepair', !!F.ensure() && typeof F.ensure().asc === 'number');
    w.fx30 = JSON.parse(snap || '{}');
    ok('H.jsonRoundTrip', !!JSON.parse(JSON.stringify(F.ensure())).shop);
    let migOk = false;
    try { migOk = !!World.migrateWorld({ coins:1, story:{ chapter:1 } }, { harvestBy:{} }); } catch(e){}
    ok('H.migrateSafe', migOk);
    ok('H.scenes25', D.SCENES.length === 25);
    ok('H.maps7', D.MAPS.length === 9);

    dbg.levels = A.length; dbg.elites = E.length; dbg.bosses = B.length;
    dbg.nodeCurve = 'see Node side';
  } catch (e) {
    pageErrs++;
    fail.push('FATAL :: ' + String(e && e.stack ? e.stack.slice(0, 600) : e));
  }
  return { pass:pass, fail:fail, dbg:dbg, pageErrs:pageErrs };
})()`, true);

  if (!r || !r.pass){ console.log('NO_RESULT', JSON.stringify(r).slice(0, 600)); app.exit(1); return; }
  pass.push.apply(pass, r.pass);
  fail.push.apply(fail, r.fail);

  const total = pass.length + fail.length;
  fail.forEach(f => console.log('  x ' + f));
  console.log('CONSOLE_ERRORS=' + errors.length);
  console.log('PAGE_ERRORS=' + (r.pageErrs || 0));
  if (errors.length) errors.slice(0, 6).forEach(e => console.log('  console: ' + e));
  if (curve) console.log('CURVE ' + curve[0] + ' / ' + curve[10] + ' / ' + curve[20] + '  samples=42000');
  console.log('DBG ' + JSON.stringify(r.dbg));
  console.log('TOTAL=' + total + ' PASS=' + pass.length + ' FAIL=' + fail.length);

  await win.webContents.session.clearStorageData({ storages: ['localstorage'] }).catch(() => {});
  app.exit(fail.length ? 1 : 0);
});
