/* =========================================================
   regression36.js —— 星洛谷狂想曲 FX3.4「更远的地方」
   被测：js/data32.js / js/world32.js（FX36）/ js/ui32.js（UI32）/ style36.css
   A 静态   B 区域注入   C 消费点拦截   D 解锁   E 拾获   F 深渊里程碑   G 预计结晶   H 红线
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
    webPreferences: { contextIsolation: false, nodeIntegration: false, partition: 'reg36' }
  });
  win.webContents.on('console-message', (e, lvl, msg) => {
    const m = String(msg);
    if (lvl >= 2 && !/Security Warning|deprecated|Electron Security|Autofill|GPU state|ERR_FILE_NOT_FOUND|Failed to load resource|net::ERR|portraits\//i.test(m))
      errors.push(m.slice(0, 300));
  });
  try { await win.webContents.session.clearStorageData({ storages: ['localstorage'] }); } catch (e) {}
  await win.loadFile(path.join(__dirname, '..', 'index.html'));
  await wait(2400);

  const pass = [], fail = [], dbg = {};
  const ok = (n, v, extra) => { if (v) pass.push(n); else fail.push(n + (extra !== undefined ? ' :: ' + JSON.stringify(extra) : '')); };
  const read = f => { try { return fs.readFileSync(path.join(__dirname, '..', f), 'utf8'); } catch (e) { return null; } };
  const strip = s => String(s || '').replace(/\/\*[\s\S]*?\*\//g, '');

  /* ---------------- A 静态 ---------------- */
  const d32 = read('js/data32.js'), w32 = read('js/world32.js'), u32 = read('js/ui36.js'), c36 = read('style36.css');
  ok('A.data32', !!d32 && d32.length > 900, d32 && d32.length);
  ok('A.world32', !!w32 && w32.length > 6000, w32 && w32.length);
  ok('A.ui32', !!u32 && u32.length > 3000, u32 && u32.length);
  ok('A.style36', !!c36 && c36.length > 400, c36 && c36.length);

  const sD = strip(d32), sW = strip(w32), sU = strip(u32), sC = strip(c36);
  ok('A.data32NoPush', sD.indexOf('.push(') < 0 && sD.indexOf('.unshift(') < 0);
  ok('A.data32NoDom', !/document\.|getElementById|window\./.test(sD));
  ok('A.data32TwoRegions', (sD.match(/id:'(mistport|saltflat)'/g) || []).length >= 2,
     (sD.match(/id:'(mistport|saltflat)'/g) || []).length);
  ok('A.world32NoWindow', sW.indexOf('window.') < 0);
  ok('A.world32NoScenePush', sW.indexOf('DATA.SCENES.push') < 0);
  ok('A.ui32ActionsPrefix', (sU.match(/A\.fx36\w+\s*=/g) || []).length >= 1 &&
     (sU.match(/A\.(?!fx36)[a-zA-Z0-9_]+\s*=/g) || []).length === 0);
  ok('A.ui32Esc', sU.indexOf('&lt;') >= 0);
  ok('A.ui32DataExtra', sU.indexOf('fx36-region') >= 0 && sU.indexOf('fx36-abyss') >= 0);

  ok('A.cssNoImportant', sC.indexOf('!important') < 0);
  ok('A.cssNoKeyframes', sC.indexOf('@keyframes') < 0);
  ok('A.cssNoOpacity', sC.indexOf('opacity') < 0);
  ok('A.cssNoAnimation', sC.indexOf('animation') < 0);
  ok('A.cssNoTransition', sC.indexOf('transition') < 0);
  ok('A.cssNoTransform', sC.indexOf('transform') < 0);
  ok('A.cssNoIsFull', sC.indexOf('is-full') < 0);
  ok('A.cssBraces', (sC.match(/\{/g) || []).length === (sC.match(/\}/g) || []).length);

  const spoil = ['触发条件','五十','九十五','仓鼠','乐天','枫树满格','数到'];
  ok('A.noSpoiler_data', spoil.every(k => sD.indexOf(k) < 0));
  ok('A.noSpoiler_world', spoil.every(k => sW.indexOf(k) < 0));
  ok('A.noSpoiler_ui', spoil.every(k => sU.indexOf(k) < 0));

  /* ---------------- 页面内 ---------------- */
  const evalJS = async (body) => {
    const src = '(function(){ try { ' + body + ' } catch(e){ return { __err: String(e && e.message) + " @@ " + (e && e.stack ? String(e.stack).split("\\n")[1] || "" : "") }; } })()';
    try { return await win.webContents.executeJavaScript(src, true); }
    catch (e) { return { __err: String(e && e.message) }; }
  };
  const merge = (o) => {
    if (!o || o.__err) { fail.push('PAGE_ERR :: ' + ((o && o.__err) || 'no result')); return; }
    (o.pass || []).forEach(n => pass.push(n));
    (o.fail || []).forEach(n => fail.push(n));
    Object.assign(dbg, o.dbg || {});
  };

  /* B 区域注入 */
  merge(await evalJS(`
    const P=[],F=[],D={};
    const a=(n,v,x)=>{ if(v) P.push(n); else F.push(n+(x!==undefined?' :: '+JSON.stringify(x):'')); };
    if (typeof FX36 === 'undefined' || typeof UI36 === 'undefined'){
      return { pass:P, fail:['B.fx36Missing'], dbg:D };
    }
    a('B.loaded', typeof FX36 === 'object' && typeof UI36 === 'object');
    a('B.version', DATA.FX36_VERSION === '3.4.0', DATA.FX36_VERSION);

    a('B.regions2', FX36.regions().length === 2, FX36.regions().length);
    a('B.maps9', DATA.MAPS.length === 9, DATA.MAPS.length);
    a('B.mapTotal9', DATA.MAP_TOTAL === 9, DATA.MAP_TOTAL);
    a('B.scenesStay25', DATA.SCENES.length === 25, DATA.SCENES.length);
    a('B.mistportIn', !!DATA.mapById('mistport'));
    a('B.saltflatIn', !!DATA.mapById('saltflat'));
    a('B.injectedFlag', DATA.MAPS.filter(m => m && m._fx36).length === 2, DATA.MAPS.filter(m => m && m._fx36).length);

    /* 幂等：再注入一次不应重复 */
    FX36.installRegions();
    a('B.idempotent', DATA.MAPS.length === 9, DATA.MAPS.length);

    /* 渲染器 */
    a('B.rendererMistport', typeof UI.sceneRenderers.mistport === 'function');
    a('B.rendererSaltflat', typeof UI.sceneRenderers.saltflat === 'function');
    a('B.renderHasCard', String(UI.sceneRenderers.mistport()).indexOf('fx36-region') >= 0);

    D.diag = FX36.diagnostics();
    return { pass:P, fail:F, dbg:D };
  `));

  /* C 消费点拦截 */
  merge(await evalJS(`
    const P=[],F=[],D={};
    const a=(n,v,x)=>{ if(v) P.push(n); else F.push(n+(x!==undefined?' :: '+JSON.stringify(x):'')); };
    try {
      const e = MapFarm.ensure('mistport');
      a('C.farmEmpty', !!e && Array.isArray(e.plots) && e.plots.length === 0, e);
    } catch(err){ a('C.farmEmpty', false, String(err && err.message)); }
    try {
      a('C.farmCrops', Array.isArray(MapFarm.crops('saltflat')) && MapFarm.crops('saltflat').length === 0);
    } catch(err){ a('C.farmCrops', false, String(err && err.message)); }
    try {
      a('C.questNone', MapQuests.current('mistport') === null);
    } catch(err){ a('C.questNone', false, String(err && err.message)); }
    try {
      /* 旧地图照旧：forest 的 ensure 不该被拦成空 */
      const fe = MapFarm.ensure('forest');
      a('C.oldMapIntact', !!fe && typeof fe === 'object', fe && Object.keys(fe));
    } catch(err){ a('C.oldMapIntact', false, String(err && err.message)); }
    return { pass:P, fail:F, dbg:D };
  `));

  /* D 解锁 */
  merge(await evalJS(`
    const P=[],F=[],D={};
    const a=(n,v,x)=>{ if(v) P.push(n); else F.push(n+(x!==undefined?' :: '+JSON.stringify(x):'')); };
    const lv0 = state.level;
    state.level = 1;
    a('D.lockedLow', World.sceneUnlocked('mistport') === false);
    state.level = 15;
    a('D.locked15', World.sceneUnlocked('mistport') === false);
    state.level = 16;
    a('D.unlock16', World.sceneUnlocked('mistport') === true);
    state.level = 17;
    a('D.saltLocked17', World.sceneUnlocked('saltflat') === false);
    state.level = 18;
    a('D.unlock18', World.sceneUnlocked('saltflat') === true);
    state.level = lv0;
    return { pass:P, fail:F, dbg:D };
  `));

  /* E 拾获 */
  merge(await evalJS(`
    const P=[],F=[],D={};
    const a=(n,v,x)=>{ if(v) P.push(n); else F.push(n+(x!==undefined?' :: '+JSON.stringify(x):'')); };
    const f = FX36.ensure();
    f.visits = {}; f.gifts = {}; f.stats.gifts = 0;
    state.coins = 1000;
    const coins0 = state.coins;
    const g1 = FX36.visitGift('mistport');
    a('E.giftFirst', !!g1, g1);
    a('E.giftRecorded', f.visits.mistport === FX36.day(), f.visits);
    a('E.giftStat', f.stats.gifts === 1, f.stats.gifts);
    const g2 = FX36.visitGift('mistport');
    a('E.giftOncePerDay', g2 === null, g2);
    const g3 = FX36.visitGift('saltflat');
    a('E.giftOtherRegion', !!g3, g3);
    a('E.coinsNotNegative', state.coins >= 0, state.coins - coins0);
    a('E.unknownRegion', FX36.visitGift('nope') === null);
    return { pass:P, fail:F, dbg:D };
  `));

  /* F 深渊里程碑 */
  merge(await evalJS(`
    const P=[],F=[],D={};
    const a=(n,v,x)=>{ if(v) P.push(n); else F.push(n+(x!==undefined?' :: '+JSON.stringify(x):'')); };
    const f = FX36.ensure();
    f.abyss.milestones = []; f.abyss.bestFloor = 0; f.stats.miles = 0;
    state.coins = 0;
    const c0 = FX33.crystals();

    const h1 = FX36.abyssMilestone(4);
    a('F.belowFirst', h1 === null, h1);
    a('F.bestFloor4', f.abyss.bestFloor === 4, f.abyss.bestFloor);

    const h2 = FX36.abyssMilestone(5);
    a('F.hit5', !!h2 && h2.length === 1 && h2[0].floor === 5, h2);
    a('F.coins5', state.coins === 60, state.coins);
    a('F.crystal5', FX33.crystals() === c0 + 2, FX33.crystals() - c0);

    const h3 = FX36.abyssMilestone(5);
    a('F.noRepeat', h3 === null, h3);

    const h4 = FX36.abyssMilestone(20);
    a('F.multiHit', !!h4 && h4.length === 3, h4 && h4.map(x => x.floor));
    a('F.milesSorted', JSON.stringify(f.abyss.milestones) === JSON.stringify([5,10,15,20]), f.abyss.milestones);
    return { pass:P, fail:F, dbg:D };
  `));

  /* G 预计结晶 */
  merge(await evalJS(`
    const P=[],F=[],D={};
    const a=(n,v,x)=>{ if(v) P.push(n); else F.push(n+(x!==undefined?' :: '+JSON.stringify(x):'')); };
    a('G.forecastFloor', FX36.abyssForecast(10, false) === 10, FX36.abyssForecast(10, false));
    a('G.forecastWin', FX36.abyssForecast(10, true) === 22, FX36.abyssForecast(10, true));
    a('G.forecastZero', FX36.abyssForecast(0, false) === 0, FX36.abyssForecast(0, false));

    const h = String(UI.sceneRenderers.abyss());
    a('G.abyssCard', h.indexOf('fx36-abyss') >= 0);
    return { pass:P, fail:F, dbg:D };
  `));

  /* H 红线 */
  merge(await evalJS(`
    const P=[],F=[],D={};
    const a=(n,v,x)=>{ if(v) P.push(n); else F.push(n+(x!==undefined?' :: '+JSON.stringify(x):'')); };
    a('H.scenes25', DATA.SCENES.length === 25, DATA.SCENES.length);
    a('H.npcs20', DATA.NPCS.length === 20, DATA.NPCS.length);
    a('H.maps9', DATA.MAPS.length === 9, DATA.MAPS.length);
    a('H.itemList383', (typeof ITEM_LIST !== 'undefined' ? ITEM_LIST.length : 0) === 383, typeof ITEM_LIST !== 'undefined' ? ITEM_LIST.length : 'no ITEM_LIST');
    a('H.items383', Object.keys(DATA.ITEMS).length === 383, Object.keys(DATA.ITEMS).length);
    a('H.collect294', DATA.collectTotal === 294, DATA.collectTotal);
    a('H.crops37', (typeof CROPS !== 'undefined' ? CROPS.length : 0) === 37, typeof CROPS !== 'undefined' ? CROPS.length : 'no CROPS');
    a('H.randomEvents24', DATA.RANDOM_EVENTS.length === 24, DATA.RANDOM_EVENTS.length);
    a('H.pets16', DATA.PETS.length === 16, DATA.PETS.length);

    const w = World.w();
    delete w.fx36;
    const f = FX36.ensure();
    a('H.migrate', !!f && !!f.abyss && Array.isArray(f.abyss.milestones));
    const once = JSON.stringify(f);
    FX36.ensure();
    a('H.ensureIdempotent', JSON.stringify(f) === once);

    return { pass:P, fail:F, dbg:D };
  `));

  const total = pass.length + fail.length;
  console.log('TOTAL=' + total + ' PASS=' + pass.length + ' FAIL=' + fail.length);
  console.log('CONSOLE_ERRORS=' + errors.length);
  if (fail.length) fail.forEach(x => console.log('  ✗ ' + x));
  if (errors.length) errors.slice(0, 5).forEach(x => console.log('  ! ' + x));
  console.log('DBG ' + JSON.stringify(dbg));
  app.exit(fail.length ? 1 : 0);
});
