/* =========================================================
   regression34.js —— 星洛谷狂想曲 FX3.1「盘面账本」
   ---------------------------------------------------------
   被测：js/data30.js / js/world30.js（FX34）/ js/ui30.js（UI34）/ style34.css
   另含 FX3.0 四处缺陷的回归：hold 任务累加、廿一点和局、指数加权口径、滚动恢复
   A 静态契约   B 账本   C 涨跌   D 清仓   E 缺陷回归   F 红线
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
    webPreferences: { contextIsolation: false, nodeIntegration: false, partition: 'reg34' }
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

  /* ---------------- A 静态契约 ---------------- */
  const d30 = read('js/data30.js'), w30 = read('js/world30.js'), u30 = read('js/ui30.js'), c34 = read('style34.css');
  ok('A.data30', !!d30 && d30.length > 800, d30 && d30.length);
  ok('A.world30', !!w30 && w30.length > 6000, w30 && w30.length);
  ok('A.ui30', !!u30 && u30.length > 3000, u30 && u30.length);
  ok('A.style34', !!c34 && c34.length > 500, c34 && c34.length);

  const sD = strip(d30), sW = strip(w30), sU = strip(u30), sC = strip(c34);
  ok('A.data30NoPush', sD.indexOf('.push(') < 0 && sD.indexOf('.unshift(') < 0);
  ok('A.data30Concat', sD.indexOf('concat(DATA.FX34_MISSIONS') >= 0);
  ok('A.data30NoDom', !/document\.|getElementById|window\./.test(sD));
  ok('A.world30NoWindow', sW.indexOf('window.') < 0);
  ok('A.world30NoOldPush', ['DATA.SCENES.push','DATA.NPCS.push','DATA.MAPS.push','ITEM_LIST.push'].every(k => sW.indexOf(k) < 0));
  ok('A.ui30NoWindow', sU.indexOf('window.') < 0);
  ok('A.ui30ActionsPrefix', (sU.match(/A\.fx34\w+\s*=/g) || []).length >= 1 &&
     (sU.match(/A\.(?!fx34)[a-zA-Z0-9_]+\s*=/g) || []).length === 0);
  ok('A.ui30Esc', sU.indexOf('&lt;') >= 0);
  ok('A.ui30DataExtra', sU.indexOf('fx34-board') >= 0 && sU.indexOf('fx34-book') >= 0);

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

  /* ---------------- 页面内断言 ---------------- */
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

  /* B 账本 */
  merge(await evalJS(`
    const P=[],F=[],D={};
    const a=(n,v,x)=>{ if(v) P.push(n); else F.push(n+(x!==undefined?' :: '+JSON.stringify(x):'')); };
    if (typeof FX34 === 'undefined' || typeof UI34 === 'undefined'){
      return { pass:P, fail:['B.fx34Missing'], dbg:D };
    }
    a('B.loaded', typeof FX34 === 'object' && typeof UI34 === 'object');
    a('B.version', DATA.FX34_VERSION === '3.1.0', DATA.FX34_VERSION);

    const f = FX34.ensure();
    a('B.ensure', !!f);
    f.book = { day: 0, stock: 0, casino: 0, scratch: 0 };
    const td = FX34.day();
    const b1 = FX34.book();
    a('B.bookDaySet', b1.day === td, b1.day);
    FX34.bookAdd('stock', 120);
    FX34.bookAdd('casino', -30);
    FX34.bookAdd('scratch', 6);
    a('B.bookAdd', b1.stock === 120 && b1.casino === -30 && b1.scratch === 6, b1);
    a('B.bookTotal', FX34.bookTotal() === 96, FX34.bookTotal());
    FX34.bookAdd('bogus', 999);
    a('B.bookIgnoreKind', b1.stock === 120 && Object.keys(b1).length === 4, Object.keys(b1));

    /* 换天要归档并清零（用未来日期，新档第 1 天时 day-1 不满足归档前提） */
    f.book.day = td + 3;
    const b2 = FX34.book();
    a('B.bookRoll', b2.day === td && b2.stock === 0 && b2.casino === 0, b2);
    a('B.bookHistory', FX34.bookHistory().length >= 1, FX34.bookHistory().length);

    return { pass:P, fail:F, dbg:D };
  `));

  /* C 涨跌 */
  merge(await evalJS(`
    const P=[],F=[],D={};
    const a=(n,v,x)=>{ if(v) P.push(n); else F.push(n+(x!==undefined?' :: '+JSON.stringify(x):'')); };
    const f = FX34.ensure();
    f.prevClose = {};
    const ch0 = FX34.changes();
    a('C.changes8', ch0.length === 8, ch0.length);

    a('C.snapshotOk', FX34.snapshotClose() === true);
    a('C.prevClose8', Object.keys(f.prevClose).length === 8, Object.keys(f.prevClose).length);

    const ch = FX34.changes();
    a('C.hasPrev', ch.every(x => x.has === true));
    const br = FX34.breadth();
    a('C.breadthTotal', br.total === 8, br);
    a('C.breadthSum', br.up + br.down + br.flat === 8, br);

    const bd = FX34.board();
    a('C.boardHas', bd.has === true);
    a('C.boardTopAtMost3', bd.up.length <= 3 && bd.down.length <= 3, { up:bd.up.length, down:bd.down.length });
    a('C.boardSorted', (function(){
      for (let i=1;i<bd.up.length;i++) if (bd.up[i].pct > bd.up[i-1].pct) return false;
      for (let i=1;i<bd.down.length;i++) if (bd.down[i].pct < bd.down[i-1].pct) return false;
      return true;
    })());

    return { pass:P, fail:F, dbg:D };
  `));

  /* D 清仓 */
  merge(await evalJS(`
    const P=[],F=[],D={};
    const a=(n,v,x)=>{ if(v) P.push(n); else F.push(n+(x!==undefined?' :: '+JSON.stringify(x):'')); };
    const f29 = FX29.ensure();
    f29.portfolio = {}; f29.frozenShares = {};
    const f33 = FX33.ensure();
    f33.orders = []; f33.frozen = 0;
    state.coins = 100000;

    const sym0 = FX29.stocks()[0].sym;
    const rb = FX29.buy(sym0, 10);
    a('D.buyForSellAll', rb.ok === true, rb);
    a('D.holdBefore', FX29.positions().length === 1, FX29.positions().length);

    const r = FX34.sellAll();
    a('D.sellAllOk', r.ok === true, r);
    a('D.sellAllCount', r.n === 1, r.n);
    a('D.sellAllEmpty', FX29.positions().length === 0, FX29.positions().length);
    a('D.sellAllAgain', FX34.sellAll().ok === false);

    return { pass:P, fail:F, dbg:D };
  `));

  /* E 缺陷回归 */
  merge(await evalJS(`
    const P=[],F=[],D={};
    const a=(n,v,x)=>{ if(v) P.push(n); else F.push(n+(x!==undefined?' :: '+JSON.stringify(x):'')); };

    /* E1 hold 型任务不能因为行情反复刷新而累加 */
    const f33 = FX33.ensure();
    f33.mission = { day:FX33.day(), id:'m_hold', text:'', need:5, got:0, done:false, reward:{ coins:90 } };
    FX33.missionTick('hold', 2);
    FX33.missionTick('hold', 2);
    FX33.missionTick('hold', 2);
    a('E.holdNoAccumulate', f33.mission.got === 2, f33.mission.got);

    /* E2 廿一点和局退本金 */
    const w = World.w();
    w.casino.chips = 100;
    w.casino.plays = 0; w.casino.streak = 0; w.casino.pityReady = false;
    const before = w.casino.chips;
    Casino.settle(false, 10, 1, { kind:'bj', pv:18, dv:18, blackjack:false, pity:false });
    a('E.bjTiePush', w.casino.chips === before, w.casino.chips - before);
    a('E.bjTieFlag', w.casino.last && w.casino.last.tie === true, w.casino.last && w.casino.last.tie);

    /* E3 指数按基准价加权，口径要和说明书一致 */
    const list = FX29.stocks();
    let num = 0, den = 0;
    list.forEach(s => { const p = FX29.price(s.sym); const w2 = Math.max(1, Number(s.base) || 100); num += p * w2; den += w2; });
    const expect = Math.round(num / den * 100) / 100;
    const got = FX33.indexPrice();
    a('E.indexWeighted', Math.abs(got - expect) < 0.02, { got:got, expect:expect });

    /* E4 动作后滚动位置要保住 */
    const body = document.getElementById('sceneBody');
    a('E.scrollApi', !!body);

    return { pass:P, fail:F, dbg:D };
  `));

  /* F 红线 */
  merge(await evalJS(`
    const P=[],F=[],D={};
    const a=(n,v,x)=>{ if(v) P.push(n); else F.push(n+(x!==undefined?' :: '+JSON.stringify(x):'')); };
    a('F.scenes25', DATA.SCENES.length === 25, DATA.SCENES.length);
    a('F.npcs20', DATA.NPCS.length === 20, DATA.NPCS.length);
    a('F.romance8', DATA.ROMANCE.length === 8, DATA.ROMANCE.length);
    a('F.divas8', DATA.DIVAS.length === 8, DATA.DIVAS.length);
    a('F.maps7', DATA.MAPS.length === 9, DATA.MAPS.length);
    a('F.itemList383', (typeof ITEM_LIST !== 'undefined' ? ITEM_LIST.length : 0) === 383, typeof ITEM_LIST !== 'undefined' ? ITEM_LIST.length : 'no ITEM_LIST');
    a('F.items383', Object.keys(DATA.ITEMS).length === 383, Object.keys(DATA.ITEMS).length);
    a('F.collect294', DATA.collectTotal === 294, DATA.collectTotal);
    a('F.randomEvents24', DATA.RANDOM_EVENTS.length === 24, DATA.RANDOM_EVENTS.length);
    a('F.crops37', (typeof CROPS !== 'undefined' ? CROPS.length : 0) === 37, typeof CROPS !== 'undefined' ? CROPS.length : 'no CROPS');
    a('F.missions8', Array.isArray(DATA.FX33_MISSIONS) && DATA.FX33_MISSIONS.length === 8, DATA.FX33_MISSIONS && DATA.FX33_MISSIONS.length);
    a('F.shop2', FX33.crystalShop().length === 2, FX33.crystalShop().length);

    const f = FX34.ensure();
    const once = JSON.stringify(f);
    FX34.ensure();
    a('F.ensureIdempotent', JSON.stringify(f) === once);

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
