/* =========================================================
   regression37.js —— 星洛谷狂想曲 FX3.4「盘口之外」
   被测：js/data33.js / js/world33.js（FX37）/ js/ui37.js（UI37）/ style37.css
   A 静态  B 挂载  C 日K  D 倍率  E 爆仓  F 平仓  G 放贷  H 兼容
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
    webPreferences: { contextIsolation: false, nodeIntegration: false, partition: 'reg37' }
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
  const d33 = read('js/data33.js'), w33 = read('js/world33.js'), u37 = read('js/ui37.js'), c37 = read('style37.css');
  ok('A.data33', !!d33 && d33.length > 900, d33 && d33.length);
  ok('A.world33', !!w33 && w33.length > 6000, w33 && w33.length);
  ok('A.ui37', !!u37 && u37.length > 5000, u37 && u37.length);
  ok('A.style37', !!c37 && c37.length > 900, c37 && c37.length);
  const sD = strip(d33), sW = strip(w33), sU = strip(u37), sC = strip(c37);
  ok('A.data33NoDom', !/document\.|getElementById|window\./.test(sD));
  ok('A.data33NoPush', sD.indexOf('DATA.MAPS.push') < 0 && sD.indexOf('DATA.SCENES.push') < 0);
  ok('A.world33NoWindow', sW.indexOf('window.') < 0);
  ok('A.world33NoDom', !/document\.|getElementById/.test(sW));
  ok('A.world33NoRandom', sW.indexOf('Math.random') < 0);
  ok('A.world33NoMapPush', sW.indexOf('DATA.MAPS.push') < 0 && sW.indexOf('DATA.SCENES.push') < 0);
  ok('A.ui37ConstName', sU.indexOf('const UI37') >= 0 && sU.indexOf('const UI32') < 0);
  ok('A.style37NoImportant', sC.indexOf('!important') < 0);
  ok('A.style37NoKeyframes', sC.indexOf('@keyframes') < 0);
  ok('A.style37NoAnimation', !/animation\s*:/.test(sC));
  ok('A.style37NoTransition', !/transition\s*:/.test(sC));
  ok('A.style37NoOpacity', !/opacity\s*:/.test(sC));
  ok('A.style37NoTransform', !/transform\s*:/.test(sC));
  ok('A.style37NoFull', sC.indexOf('is-full') < 0);

  /* ---------------- B 挂载 ---------------- */
  const html = read('index.html') || '';
  const pkg = read('package.json') || '';
  ok('B.style37Linked', html.indexOf('style37.css') > 0);
  ok('B.style37Last', html.lastIndexOf('style37.css') > html.lastIndexOf('style36.css'));
  ok('B.style37BeforeHead', html.lastIndexOf('style37.css') < html.indexOf('</head>'));
  ok('B.data33BeforeCore', html.indexOf('js/data33.js') > 0 && html.indexOf('js/data33.js') < html.indexOf('js/core.js'));
  ok('B.world33Order', html.indexOf('js/world33.js') > html.indexOf('js/world32.js') &&
     html.indexOf('js/world33.js') < html.indexOf('js/boot.js'));
  ok('B.ui37Order', html.indexOf('js/ui37.js') > html.indexOf('js/ui36.js') &&
     html.indexOf('js/ui37.js') < html.indexOf('js/boot.js'));
  ok('B.pkgFiles', pkg.indexOf('"style37.css"') > 0);
  ok('B.noPortable', pkg.indexOf('"portable"') < 0);

  /* ---------------- 页面内 ---------------- */
  const CODE = `(function(){
    const P = [], F = [], D = {};
    const a = (n, v, extra) => { if (v) P.push(n); else F.push(n + (extra !== undefined ? ' :: ' + JSON.stringify(extra) : '')); };
    const S = (typeof FX37 !== 'undefined') ? FX37 : null;
    const U = (typeof UI37 !== 'undefined') ? UI37 : null;
    const num = (v, d) => { const n = Number(v); return isFinite(n) ? n : (d === undefined ? 0 : d); };
    if (!S){ F.push('B.fx37Missing'); return { pass:P, fail:F, dbg:D }; }
    a('B.fx37Exists', !!S);
    a('B.ui37Exists', !!U);
    const w = World.w();
    let f = S.ensure();
    a('B.ensure', !!f && Array.isArray(f.pos) && !!f.bars && !!f.loan);
    D.bars0 = Object.keys(f.bars).length;

    const snap = JSON.stringify(f);
    const restore = () => { w.fx37 = JSON.parse(snap); f = S.ensure(); };

    /* ================= C 日K ================= */
    try {
      const sym = S.stocks()[0].sym;
      const t0 = Date.now();
      const ser = S.series(sym, 40);
      D.seriesMs = Date.now() - t0;
      a('C.seriesBars', Array.isArray(ser.bars) && ser.bars.length >= 20, ser.bars.length);
      a('C.seriesLen', ser.bars.length === 40, ser.bars.length);
      a('C.seriesToday', ser.bars[ser.bars.length - 1].d === (state.day || 1), ser.bars[ser.bars.length - 1].d);
      const ser2 = S.series(sym, 40);
      const j1 = JSON.stringify(ser.bars), j2 = JSON.stringify(ser2.bars);
      let diffAt = -1;
      if (j1 !== j2){
        for (let i = 0; i < Math.max(j1.length, j2.length); i++){
          if (j1[i] !== j2[i]){ diffAt = i; break; }
        }
      }
      a('C.deterministic', j1 === j2, [ser.bars.length, ser2.bars.length, diffAt,
        diffAt >= 0 ? j1.slice(Math.max(0, diffAt - 20), diffAt + 20) : '',
        diffAt >= 0 ? j2.slice(Math.max(0, diffAt - 20), diffAt + 20) : '']);
      let cont = true;
      for (let i = 0; i + 1 < ser.bars.length; i++){
        if (Math.abs(num(ser.bars[i].c) - num(ser.bars[i + 1].o)) > 0.011) cont = false;
      }
      a('C.continuity', cont);
      let asc = true, sane = true, hiOk = true, loOk = true;
      let mx = 0, mn = 0;
      ser.bars.forEach((b, i) => {
        if (i && num(b.d) <= num(ser.bars[i - 1].d)) asc = false;
        const o = num(b.o), c = num(b.c), h = num(b.h), l = num(b.l);
        if (!(h >= Math.max(o, c) - 0.011 && l <= Math.min(o, c) + 0.011 && l >= 1)) sane = false;
        mx = Math.max(mx, h); mn = mn ? Math.min(mn, l) : l;
      });
      a('C.daysAscending', asc);
      a('C.ohlcSane', sane);
      a('C.hiMatches', Math.abs(mx - ser.hi) < 0.02, [mx, ser.hi]);
      a('C.loMatches', Math.abs(mn - ser.lo) < 0.02, [mn, ser.lo]);
      a('C.hiAboveLo', ser.hi > ser.lo);
      a('C.chgFinite', isFinite(ser.chg));
      a('C.storedBackfill', (f.bars[sym] || []).length >= 39, (f.bars[sym] || []).length);
      const n1 = (f.bars[sym] || []).length;
      S.series(sym, 40);
      a('C.noGrowth', (f.bars[sym] || []).length === n1, (f.bars[sym] || []).length);
      a('C.fast', D.seriesMs < 400, D.seriesMs);

      /* 今天这根要和盘口对得上 */
      const X = (typeof FX31 !== 'undefined') ? FX31 : null;
      if (X && typeof X.allRows === 'function'){
        const rows = X.allRows(X.curBucket()) || [];
        const q = rows.filter(x => x && x.sym === sym)[0];
        const tb = S.todayBar(sym, num(ser.bars[0].o));
        a('C.todayMatchesTape', !!q && !!tb &&
          Math.abs(num(tb.o) - num(q.open)) < 0.02 &&
          Math.abs(num(tb.c) - num(q.price)) < 0.02 &&
          num(tb.h) >= num(tb.c) - 0.011 && num(tb.l) <= num(tb.c) + 0.011,
          q && tb ? [tb.o, q.open, tb.c, q.price] : 'no-row');
      } else { a('C.todayMatchesTape', false, 'no FX31'); }

      /* 收盘推进一根 */
      const beforeLen = (f.bars[sym] || []).length;
      const lastC = num(ser.bars[ser.bars.length - 2].c);
      const snapPrice = {};
      S.stocks().forEach(st => { snapPrice[st.sym] = lastC; });
      S.recordClose((state.day || 1) + 1, snapPrice);
      const arr2 = f.bars[sym] || [];
      a('C.recordGrows', arr2.length === beforeLen + 1, [beforeLen, arr2.length]);
      const nb = arr2[arr2.length - 1];
      a('C.recordDay', num(nb.d) === (state.day || 1) + 1, nb.d);
      a('C.recordOpenChained', Math.abs(num(nb.o) - num(arr2[arr2.length - 2].c)) < 0.011, [nb.o, arr2[arr2.length - 2].c]);
      a('C.recordCap', arr2.length <= S.maxBars());
      a('C.allStocks', S.stocks().every(st => S.series(st.sym, 12).bars.length >= 10));
      restore();
    } catch(e){ F.push('C.crash :: ' + e.message); }

    /* ================= D 倍率 ================= */
    try {
      const L = S.levTable();
      a('D.levCount', L.length === 5, L.length);
      a('D.levValues', L.map(x => x.x).join(',') === '1,2,3,5,10', L.map(x => x.x).join(','));
      a('D.maxLev', S.maxLev() === 10, S.maxLev());
      a('D.normLevHigh', S.normLev(99) === 10, S.normLev(99));
      a('D.normLevLow', S.normLev(0) === 1, S.normLev(0));
      const oldLv = state.level, oldCoins = state.coins;
      state.level = 1;
      a('D.unlock10Low', S.levUnlocked(10) === false);
      a('D.bestLevLow', S.bestLev() === 2, S.bestLev());
      state.coins = 50000;
      const sym = S.stocks()[0].sym;
      const r1 = S.open(sym, 'long', 10, 10);
      a('D.lockedReject', r1.ok === false, r1.msg);
      const r2 = S.open(sym, 'long', 10, 2);
      a('D.open2x', r2.ok === true, r2.msg);
      const cur = S.markPrice(sym, false);
      const p2 = f.pos[f.pos.length - 1];
      a('D.marginFormula', Math.abs(num(p2.margin) - Math.round(cur * 10 / 2)) <= 1, [p2.margin, Math.round(cur * 10 / 2)]);
      a('D.notional', Math.abs(num(p2.notional) - Math.round(cur * 10 * 100) / 100) < 0.02);
      a('D.coinsDown', Math.abs(num(state.coins) - (50000 - num(p2.margin))) <= 1);
      a('D.posListed', S.posList().some(x => x.id === p2.id && x.lev === 2));
      state.level = 18;
      const r3 = S.open(sym, 'short', 5, 10);
      a('D.open10x', r3.ok === true, r3.msg);
      const p3 = f.pos[f.pos.length - 1];
      a('D.margin10x', Math.abs(num(p3.margin) - Math.round(S.markPrice(sym, false) * 5 / 10)) <= 1);
      /* 仓位上限 */
      let guard = 0;
      while (f.pos.length < num(S.cfg('posMax', 8), 8) && guard++ < 20) S.open(sym, 'long', 1, 1);
      a('D.posMax', f.pos.length === num(S.cfg('posMax', 8), 8), f.pos.length);
      const rOver = S.open(sym, 'long', 1, 1);
      a('D.posMaxReject', rOver.ok === false, rOver.msg);
      /* 没钱 */
      f.pos = [];
      state.coins = 0;
      const rPoor = S.open(sym, 'long', 100, 10);
      a('D.poorReject', rPoor.ok === false && /钱不够/.test(rPoor.msg || ''), rPoor.msg);
      state.level = oldLv; state.coins = oldCoins;
      restore();
    } catch(e){ F.push('D.crash :: ' + e.message); }

    /* ================= E 爆仓 ================= */
    try {
      const oldLv = state.level, oldCoins = state.coins;
      state.level = 18; state.coins = 100000;
      const sym = S.stocks()[0].sym;
      f.pos = [];
      const ro = S.open(sym, 'long', 100, 10);
      a('E.opened', ro.ok === true, ro.msg);
      const p = f.pos[0];
      const lp = S.liqPrice(p);
      a('E.liqBelowOpen', lp > 0 && lp < num(p.open), [lp, p.open]);
      const credit0 = num(f.credit, 60), liq0 = num(f.stats.liq, 0), coinsAt = num(state.coins);
      const origMark = S.markPrice;
      S.markPrice = () => num(p.open) * 0.5;
      const cl = S.checkLiq(false);
      S.markPrice = origMark;
      a('E.liquidated', cl.n >= 1, cl);
      a('E.posEmpty', f.pos.length === 0, f.pos.length);
      a('E.statsLiq', num(f.stats.liq) === liq0 + 1, f.stats.liq);
      a('E.liqLoss', num(f.stats.liqLoss) >= num(p.margin), [f.stats.liqLoss, p.margin]);
      a('E.creditDown', num(f.credit) < credit0, [credit0, f.credit]);
      a('E.coinsUntouched', num(state.coins) === coinsAt, [coinsAt, state.coins]);
      a('E.lastLiq', !!f.lastLiq && f.lastLiq.sym === sym && f.lastLiq.side === 'long', f.lastLiq && f.lastLiq.side);

      /* 空头爆仓：价格往上打 */
      f.pos = [];
      const rs = S.open(sym, 'short', 100, 10);
      a('E.shortOpened', rs.ok === true, rs.msg);
      const ps = f.pos[0];
      const lps = S.liqPrice(ps);
      a('E.shortLiqAbove', lps > num(ps.open), [lps, ps.open]);
      const origMark2 = S.markPrice;
      S.markPrice = () => num(ps.open) * 1.8;
      const cl2 = S.checkLiq(false);
      S.markPrice = origMark2;
      a('E.shortLiquidated', cl2.n >= 1 && f.pos.length === 0);
      /* 没到线不该爆 */
      f.pos = [];
      S.open(sym, 'long', 100, 2);
      const cl3 = S.checkLiq(false);
      a('E.noFalseLiq', cl3.n === 0 && f.pos.length === 1, cl3);
      f.pos = [];
      state.level = oldLv; state.coins = oldCoins;
      restore();
    } catch(e){ F.push('E.crash :: ' + e.message); }

    /* ================= F 平仓 ================= */
    try {
      const oldLv = state.level, oldCoins = state.coins;
      state.level = 18; state.coins = 10000;
      const sym = S.stocks()[0].sym;
      f.pos = [];
      const ro = S.open(sym, 'long', 20, 2);
      const p = f.pos[0];
      const coinsAfterOpen = num(state.coins);
      const rc = S.close(p.id);
      a('F.closed', rc.ok === true, rc.msg);
      a('F.posEmpty', f.pos.length === 0);
      a('F.backPaid', num(state.coins) >= coinsAfterOpen, [coinsAfterOpen, state.coins]);
      a('F.pnlFlat', Math.abs(num(rc.pnl)) < num(p.notional) * 0.02, rc.pnl);
      a('F.closeUnknown', S.close('nope').ok === false);
      /* 涨了两成再平，应该赚 */
      const ro2 = S.open(sym, 'long', 10, 2);
      const p2 = f.pos[0];
      const origMark = S.markPrice;
      S.markPrice = () => num(p2.open) * 1.2;
      const rc2 = S.close(p2.id);
      S.markPrice = origMark;
      a('F.profit', num(rc2.pnl) > 0, rc2.pnl);
      a('F.backGtMargin', num(rc2.back) > num(p2.margin), [rc2.back, p2.margin]);
      /* 全平 */
      f.pos = [];
      S.open(sym, 'long', 5, 1);
      S.open(sym, 'short', 5, 1);
      const ra = S.closeAll();
      a('F.closeAll', ra.ok === true && ra.n === 2, ra);
      a('F.closeAllEmpty', f.pos.length === 0);
      a('F.posListEmpty', S.posList().length === 0);
      state.level = oldLv; state.coins = oldCoins;
      restore();
    } catch(e){ F.push('F.crash :: ' + e.message); }

    /* ================= G 放贷 ================= */
    try {
      const oldLv = state.level, oldCoins = state.coins;
      f.loan = { owed:0, principal:0, due:0, late:0, lateDay:0, taken:0, paid:0, since:0 };
      f.credit = 60;
      state.level = 1; state.coins = 0;
      const lim1 = S.creditLimit();
      a('G.limitPositive', lim1 > 0, lim1);
      state.level = 18;
      const lim18 = S.creditLimit();
      a('G.limitGrows', lim18 > lim1, [lim1, lim18]);
      const info = S.loanInfo();
      a('G.infoLeft', info.left === info.limit - info.owed, info);
      const rb = S.borrow(500);
      a('G.borrow', rb.ok === true && num(state.coins) === 500, [rb.ok, state.coins]);
      a('G.owed', num(f.loan.owed) === 500, f.loan.owed);
      a('G.due', num(f.loan.due) === (state.day || 1) + num(S.cfg('loanTerm', 7), 7), f.loan.due);
      const left1 = S.loanInfo().left;
      a('G.leftShrinks', left1 === info.limit - 500, left1);
      const rbig = S.borrow(999999);
      a('G.clamp', rbig.ok === true && num(f.loan.owed) <= S.creditLimit(), f.loan.owed);
      const owedNow = num(f.loan.owed);
      const rr = S.repay(200);
      a('G.repayPart', rr.ok === true && num(f.loan.owed) === owedNow - 200, [owedNow, f.loan.owed]);
      const creditBefore = num(f.credit, 60);
      const rAll = S.repay('all');
      a('G.repayAll', rAll.ok === true && num(f.loan.owed) === 0, f.loan.owed);
      a('G.creditUp', num(f.credit) > creditBefore, [creditBefore, f.credit]);
      a('G.repayNone', S.repay(100).ok === false);
      a('G.borrowZero', S.borrow(0).ok === false);

      /* 逾期罚息 + 信用扣分，同一天只罚一次 */
      f.loan = { owed:1000, principal:1000, due:1, late:0, lateDay:0, taken:1000, paid:0, since:1 };
      f.credit = 60; f.lastDay = 0;
      const owed0 = num(f.loan.owed);
      const origDay = S.day;
      S.day = () => 3;               /* 把日子往后推两天，制造逾期 */
      S.onNewDay();
      S.onNewDay();
      S.day = origDay;
      a('G.interestAccrues', num(f.loan.owed) > owed0, [owed0, f.loan.owed]);
      a('G.lateFlag', num(f.loan.late) >= 1, f.loan.late);
      a('G.lateCredit', num(f.credit) < 60, f.credit);
      const owed1 = num(f.loan.owed), late1 = num(f.loan.late);
      const origDay2 = S.day;
      S.day = () => 3;
      S.onNewDay();
      S.day = origDay2;
      a('G.oncePerDay', num(f.loan.owed) === owed1 && num(f.loan.late) === late1, [owed1, f.loan.owed, late1, f.loan.late]);
      f.loan = { owed:0, principal:0, due:0, late:0, lateDay:0, taken:0, paid:0, since:0 };
      f.credit = 60; f.lastDay = 0;
      state.level = oldLv; state.coins = oldCoins;
      restore();
    } catch(e){ F.push('G.crash :: ' + e.message); }

    /* ================= H 兼容 / 红线 ================= */
    try {
      const sf = (typeof FX29 !== 'undefined') ? FX29.ensure() : null;
      const s33 = (typeof FX33 !== 'undefined') ? FX33.ensure() : null;
      a('H.fx29StoreIntact', !!sf && typeof sf.portfolio === 'object' &&
        !!s33 && typeof s33.shorts === 'object');
      a('H.fx33Short', typeof FX33 !== 'undefined' && typeof FX33.short === 'function' && typeof FX33.cover === 'function');
      a('H.ownStore', f.frozen === undefined && f.shorts === undefined);
      a('H.rollWrapped', FX29.rollDay._fx37 === true, FX29.rollDay._fx37);
      a('H.rollMarksKept', FX29.rollDay._fx33 === true && FX29.rollDay._fx34 === true,
        [FX29.rollDay._fx33, FX29.rollDay._fx34]);
      const once = JSON.stringify(f);
      S.ensure();
      a('H.ensureIdempotent', JSON.stringify(f) === once);
      delete w.fx37;
      const nf = S.ensure();
      a('H.migrate', !!nf && Array.isArray(nf.pos) && typeof nf.credit === 'number' && !!nf.loan);
      a('H.defaultMode', nf.mode === 'k' || nf.mode === 'line', nf.mode);
      nf.mode = 'line'; S.ensure();
      a('H.modeKept', nf.mode === 'line');
      /* 空仓不炸 */
      nf.pos = [];
      a('H.emptyPos', S.posList().length === 0 && S.checkLiq(false).n === 0);
      a('H.liqPriceSafe', S.liqPrice(null) === 0 && S.liqPrice({ n:0, open:10, margin:5 }) === 0);
      /* UI 侧 */
      a('H.uiMode', !!U && typeof U.setMode === 'function' && typeof U.mount === 'function');
      a('H.uiDesk', typeof U.deskHTML === 'function' && String(U.deskHTML()).indexOf('fx37-loan') >= 0);
      a('H.uiChart', typeof U.chartHTML === 'function');
      const sym2 = S.stocks()[0].sym;
      const ser = S.series(sym2, 20);
      nf.mode = 'k';
      const htmlK = U.chartHTML(ser);
      a('H.svgK', htmlK.indexOf('<svg') >= 0 && htmlK.indexOf('fx37-bar') >= 0, htmlK.length);
      nf.mode = 'line';
      const htmlL = U.chartHTML(ser);
      a('H.svgLine', htmlL.indexOf('fx37-line') >= 0 && htmlL.indexOf('<polyline') >= 0);
      a('H.modeButtons', htmlK.indexOf('fx37Mode') >= 0 && htmlL.indexOf('fx37Mode') >= 0);
      nf.mode = 'k';
      a('H.actionsRegistered', typeof UI.actions.fx37Mode === 'function' &&
        typeof UI.actions.fx37Open === 'function' && typeof UI.actions.fx37Borrow === 'function' &&
        typeof UI.actions.fx37Close === 'function');
      delete w.fx37;
      S.ensure();
    } catch(e){ F.push('H.crash :: ' + e.message); }

    return { pass:P, fail:F, dbg:D };
  })()`;

  const r = await win.webContents.executeJavaScript(CODE);

  r.pass.forEach(x => pass.push(x));
  r.fail.forEach(x => fail.push(x));
  Object.keys(r.dbg || {}).forEach(k => { dbg[k] = r.dbg[k]; });

  const total = pass.length + fail.length;
  console.log('TOTAL=' + total + ' PASS=' + pass.length + ' FAIL=' + fail.length);
  console.log('CONSOLE_ERRORS=' + errors.length);
  if (fail.length) fail.forEach(x => console.log('  ✗ ' + x));
  if (errors.length) errors.slice(0, 6).forEach(x => console.log('  ! ' + x));
  console.log('DBG ' + JSON.stringify(dbg));
  app.exit(fail.length ? 1 : 0);
});
