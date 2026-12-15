/* =========================================================
   regression35.js —— 星洛谷狂想曲 FX3.3「连刮与持仓」
   被测：js/data31.js / js/world31.js（FX35）/ js/ui31.js（UI35）/ style35.css
   A 静态   B 连刮   C 持仓   D 平空   E 表单记忆   F 任务   G 红线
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
    webPreferences: { contextIsolation: false, nodeIntegration: false, partition: 'reg35' }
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
  const d31 = read('js/data31.js'), w31 = read('js/world31.js'), u31 = read('js/ui31.js'), c35 = read('style35.css');
  ok('A.data31', !!d31 && d31.length > 500, d31 && d31.length);
  ok('A.world31', !!w31 && w31.length > 5000, w31 && w31.length);
  ok('A.ui31', !!u31 && u31.length > 3000, u31 && u31.length);
  ok('A.style35', !!c35 && c35.length > 500, c35 && c35.length);

  const sD = strip(d31), sW = strip(w31), sU = strip(u31), sC = strip(c35);
  ok('A.data31NoPush', sD.indexOf('.push(') < 0 && sD.indexOf('.unshift(') < 0);
  ok('A.data31Concat', sD.indexOf('concat(DATA.FX35_MISSIONS') >= 0);
  ok('A.data31NoDom', !/document\.|getElementById|window\./.test(sD));
  ok('A.world31NoWindow', sW.indexOf('window.') < 0);
  ok('A.world31NoOldPush', ['DATA.SCENES.push','DATA.NPCS.push','DATA.MAPS.push','ITEM_LIST.push'].every(k => sW.indexOf(k) < 0));
  ok('A.ui31NoWindow', sU.indexOf('window.') < 0);
  ok('A.ui31ActionsPrefix', (sU.match(/A\.fx35\w+\s*=/g) || []).length >= 3 &&
     (sU.match(/A\.(?!fx35)[a-zA-Z0-9_]+\s*=/g) || []).length === 0);
  ok('A.ui31Esc', sU.indexOf('&lt;') >= 0);
  ok('A.ui31DataExtra', sU.indexOf('fx35-bulk') >= 0 && sU.indexOf('fx35-hold') >= 0);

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

  /* B 连刮 */
  merge(await evalJS(`
    const P=[],F=[],D={};
    const a=(n,v,x)=>{ if(v) P.push(n); else F.push(n+(x!==undefined?' :: '+JSON.stringify(x):'')); };
    if (typeof FX35 === 'undefined' || typeof UI35 === 'undefined'){
      return { pass:P, fail:['B.fx35Missing'], dbg:D };
    }
    a('B.loaded', typeof FX35 === 'object' && typeof UI35 === 'object');
    a('B.version', DATA.FX35_VERSION === '3.3.0', DATA.FX35_VERSION);

    const f = FX35.ensure();
    a('B.ensure', !!f);
    const A = FX33.ensure();
    A.scratch.day = 0; A.scratch.boughtToday = 0; A.scratch.open = null;
    A.scratch.stats.bought = 0; A.scratch.stats.spent = 0; A.scratch.stats.gained = 0;
    f.stats.bulkRuns = 0; f.stats.bulkTickets = 0; f.stats.bulkNet = 0;
    state.coins = 5000;

    const before = state.coins;
    const r = FX35.scratchBulk('sc3', 5);
    a('B.bulkOk', r.ok === true, r);
    a('B.bulkCount', r.n === 5, r.n);
    a('B.bulkSpent', r.spent === 15, r.spent);
    a('B.bulkNet', r.net === r.gained - r.spent, r);
    a('B.bulkCoins', state.coins === before - r.spent + r.gained, state.coins - before);
    a('B.bulkStats', f.stats.bulkRuns === 1 && f.stats.bulkTickets === 5, f.stats);
    a('B.bulkQuietOff', FX33._quiet === false);

    /* 金币不够时应该拒绝 */
    state.coins = 1;
    f.stats.bulkRuns = 0;
    const r2 = FX35.scratchBulk('sc10', 5);
    a('B.bulkPoor', r2.ok === false, r2);

    /* 上限夹紧 */
    state.coins = 100000;
    const r3 = FX35.scratchBulk('sc3', 999);
    a('B.bulkClamp', r3.n <= 20, r3.n);

    return { pass:P, fail:F, dbg:D };
  `));

  /* C 持仓 */
  merge(await evalJS(`
    const P=[],F=[],D={};
    const a=(n,v,x)=>{ if(v) P.push(n); else F.push(n+(x!==undefined?' :: '+JSON.stringify(x):'')); };
    const sf = FX29.ensure();
    sf.portfolio = {}; sf.frozenShares = {}; sf.shorts = {};
    const f33 = FX33.ensure(); f33.orders = []; f33.frozen = 0;
    state.coins = 200000;

    const s0 = FX29.stocks()[0].sym, s1 = FX29.stocks()[1].sym;
    FX29.buy(s0, 10); FX29.buy(s1, 5);
    const sum = FX35.positionsSummary();
    a('C.sumCount', sum.n === 2, sum.n);
    a('C.sumValues', typeof sum.pnl === 'number' && sum.value > 0, sum);

    const list = FX35.sortedPositions();
    a('C.sortedLen', list.length === 2, list.length);
    a('C.sortedAsc', (function(){
      for (let i=1;i<list.length;i++) if (list[i].pnl < list[i-1].pnl) return false;
      return true;
    })(), list.map(x => x.pnl));

    return { pass:P, fail:F, dbg:D };
  `));

  /* D 平空 */
  merge(await evalJS(`
    const P=[],F=[],D={};
    const a=(n,v,x)=>{ if(v) P.push(n); else F.push(n+(x!==undefined?' :: '+JSON.stringify(x):'')); };
    const f33 = FX33.ensure();
    f33.shorts = {}; f33.frozen = 0;
    state.coins = 200000;
    a('D.coverNone', FX35.coverAll().ok === false);

    const sym = FX29.stocks()[0].sym;
    const rs = FX33.short(sym, 5);
    a('D.shortOk', rs.ok === true, rs);
    a('D.shortOne', FX33.shorts().length === 1);
    const rc = FX35.coverAll();
    a('D.coverOk', rc.ok === true, rc);
    a('D.coverEmpty', FX33.shorts().length === 0);
    a('D.coverPnl', typeof rc.pnl === 'number', rc.pnl);

    return { pass:P, fail:F, dbg:D };
  `));

  /* E 表单记忆 */
  merge(await evalJS(`
    const P=[],F=[],D={};
    const a=(n,v,x)=>{ if(v) P.push(n); else F.push(n+(x!==undefined?' :: '+JSON.stringify(x):'')); };
    const f33 = FX33.ensure(); f33.orders = []; f33.frozen = 0;
    state.coins = 200000;
    const sym = FX29.stocks()[1].sym;
    const cur = FX29.price(sym);
    const px = Math.max(1, Math.round(cur * 0.5));
    const o = FX33.order(sym, 'buy', 7, px);
    a('E.orderOk', o.ok === true, o);
    const lo = FX35.lastOrder();
    a('E.lastSaved', !!lo && lo.sym === sym && lo.n === 7, lo);
    a('E.lastPrice', lo && Math.abs(lo.price - px) < 0.02, lo && lo.price);
    a('E.lastSide', lo && lo.side === 'buy', lo && lo.side);

    /* 撤单不该改记忆 */
    if (f33.orders[0]) FX33.cancelOrder(f33.orders[0].id);
    const lo2 = FX35.lastOrder();
    a('E.lastKept', lo2 && lo2.sym === sym && lo2.n === 7);

    return { pass:P, fail:F, dbg:D };
  `));

  /* F 任务 */
  merge(await evalJS(`
    const P=[],F=[],D={};
    const a=(n,v,x)=>{ if(v) P.push(n); else F.push(n+(x!==undefined?' :: '+JSON.stringify(x):'')); };
    a('F.missions8', Array.isArray(DATA.FX33_MISSIONS) && DATA.FX33_MISSIONS.length === 8, DATA.FX33_MISSIONS && DATA.FX33_MISSIONS.length);
    a('F.hasOrderMission', DATA.FX33_MISSIONS.some(m => m.id === 'm_order'));
    a('F.hasShortMission', DATA.FX33_MISSIONS.some(m => m.id === 'm_short'));

    const f33 = FX33.ensure();
    f33.mission = { day:FX33.day(), id:'m_order', text:'', need:1, got:0, done:false, reward:{ coins:100 } };
    const c0 = state.coins;
    FX33.missionTick('order', 1);
    a('F.orderMissionDone', f33.mission.done === true, f33.mission);
    a('F.orderMissionPaid', state.coins === c0 + 100, state.coins - c0);

    /* hold 型仍然不能累加 */
    f33.mission = { day:FX33.day(), id:'m_hold', text:'', need:5, got:0, done:false, reward:{ coins:90 } };
    FX33.missionTick('hold', 2);
    FX33.missionTick('hold', 2);
    a('F.holdNoAccumulate', f33.mission.got === 2, f33.mission.got);

    return { pass:P, fail:F, dbg:D };
  `));

  /* G 红线 */
  merge(await evalJS(`
    const P=[],F=[],D={};
    const a=(n,v,x)=>{ if(v) P.push(n); else F.push(n+(x!==undefined?' :: '+JSON.stringify(x):'')); };
    a('G.scenes25', DATA.SCENES.length === 25, DATA.SCENES.length);
    a('G.npcs20', DATA.NPCS.length === 20, DATA.NPCS.length);
    a('G.maps7', DATA.MAPS.length === 9, DATA.MAPS.length);
    a('G.itemList383', (typeof ITEM_LIST !== 'undefined' ? ITEM_LIST.length : 0) === 383, typeof ITEM_LIST !== 'undefined' ? ITEM_LIST.length : 'no ITEM_LIST');
    a('G.items383', Object.keys(DATA.ITEMS).length === 383, Object.keys(DATA.ITEMS).length);
    a('G.collect294', DATA.collectTotal === 294, DATA.collectTotal);
    a('G.crops37', (typeof CROPS !== 'undefined' ? CROPS.length : 0) === 37, typeof CROPS !== 'undefined' ? CROPS.length : 'no CROPS');
    a('G.randomEvents24', DATA.RANDOM_EVENTS.length === 24, DATA.RANDOM_EVENTS.length);
    a('G.scratchEV', FX33.scratchDefs().every(d => FX33.scratchEV(d) < 1));

    /* 存档迁移 */
    const w = World.w();
    delete w.fx35;
    const f = FX35.ensure();
    a('G.migrate', !!f && !!f.stats && typeof f.stats.bulkRuns === 'number');
    const once = JSON.stringify(f);
    FX35.ensure();
    a('G.ensureIdempotent', JSON.stringify(f) === once);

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
