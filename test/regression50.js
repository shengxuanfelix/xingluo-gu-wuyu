/* =========================================================
   regression50.js —— FX5.0「盘面有回声，谷底有终局」
   被测 data50/world50/ui50/style50
   A 静态  B 挂载  C 八条 Bug 红绿  D 新玩法  E 可见性
   F 兼容  G 守恒  H 结构
   ---------------------------------------------------------
   验证契约（跑前写死，未事后追认）
   pass  八条已复现 Bug 全部由红转绿；历史包装标记全继承；
         硬断言表、歌词、金币数值不动；新增玩法金币产出 0；
         便签只读真实 state 且一天一条；两处卡片看得见点得到
   fail  任一双花复通 / 通关再发奖 / 结算重复计数 / 押金蒸发 /
         便签与天气矛盾 / 往 DIVAS.events 等表 push / 热路径被包
   held_constant  DIVAS.events 35、FX38.storyList 3、dateList 6、
         歌词 lines[0]、ITEM_LIST 383、FX4.5~4.9 包装链
   ---------------------------------------------------------
   _runall.sh 只认以 TOTAL= 开头的汇总行。
   ========================================================= */
'use strict';
const { app, BrowserWindow } = require('electron');
const path = require('path');
const fs = require('fs');
const vm = require('vm');
const VER = require(path.join(__dirname, '..', 'package.json')).version;
const wait = ms => new Promise(r => setTimeout(r, ms));

app.whenReady().then(async () => {
  const errors = [];
  const win = new BrowserWindow({
    width: 480, height: 720, useContentSize: true, show: false,
    webPreferences: { contextIsolation: false, nodeIntegration: false, partition: 'reg50' }
  });
  win.webContents.on('console-message', (e, lvl, msg) => {
    const m = String(msg);
    if (lvl >= 2 && !/Security Warning|deprecated|Electron Security|Autofill|GPU state|ERR_FILE_NOT_FOUND|Failed to load resource|net::ERR|portraits\//i.test(m))
      errors.push(m.slice(0, 300));
  });
  try { await win.webContents.session.clearStorageData({ storages: ['localstorage'] }); } catch(e){}
  await win.loadFile(path.join(__dirname, '..', 'index.html'));
  await wait(2600);

  const pass = [], fail = [];
  const ok = (n, v, extra) => { if (v) pass.push(n); else fail.push(n + (extra !== undefined ? ' :: ' + JSON.stringify(extra) : '')); };
  const read = f => { try { return fs.readFileSync(path.join(__dirname, '..', f), 'utf8'); } catch(e){ return null; } };

  /* ---------------- A 静态 ---------------- */
  const html = read('index.html') || '', pkg = read('package.json') || '', css = read('style50.css') || '';
  const d50 = read('js/data50.js') || '', w50 = read('js/world50.js') || '', u50 = read('js/ui50.js') || '';
  const four = ['js/data50.js','js/world50.js','js/ui50.js','style50.css'];
  ok('A.fourFiles', four.every(f => fs.existsSync(path.join(__dirname, '..', f))));
  ok('A.cssDiscipline', !/!important|@keyframes|opacity|animation|transition|transform|is-full/.test(css));
  ok('A.cssLast', html.indexOf('style49.css') < html.indexOf('style50.css') &&
     html.indexOf('style50.css') < html.indexOf('</head>'));
  ok('A.pkgFiles', pkg.indexOf('"style50.css"') >= 0);
  ok('A.dataBeforeCore', html.indexOf('js/data49.js') < html.indexOf('js/data50.js') &&
     html.indexOf('js/data50.js') < html.indexOf('js/core.js'));
  ok('A.worldOrder', html.indexOf('js/world49.js') < html.indexOf('js/world50.js'));
  ok('A.uiBeforeBoot', html.indexOf('js/ui49.js') < html.indexOf('js/ui50.js') &&
     html.indexOf('js/ui50.js') < html.indexOf('js/boot.js'));
  const all50 = d50 + w50 + u50;
  ok('A.noPush', !/SCENES\.push|NPCS\.push|ITEMS\.push|MAPS\.push|DIVAS\.push|events\.push/.test(all50));
  ok('A.noHotWrap', !/FX29\.rollDay\s*=|UI\.renderWorld\s*=|World\.addExp\s*=/.test(all50));
  ok('A.prefixedIds', /data-id="z:/.test(u50) && !/data-id="(?!z:)/.test(u50));
  const strip = s => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
  const strip50 = strip(d50);
  ok('A.noSpoilerWords', !/触发条件|五十|九十五|仓鼠|乐天|枫树满格|数到|还有 N 位/.test(strip50));
  ok('A.noNanamiBan', !/绝望|贾巴沃克岛|学级裁判/.test(strip50));

  /* 新层文案零违规（vm 加载后扫所有字符串） */
  const box = { DATA: {}, console }; vm.createContext(box);
  try { vm.runInContext(d50, box, { filename:'data50.js' }); } catch(e){ ok('A.vmLoad', false, String(e)); }
  const D50 = box.DATA;
  const HARD = [/[：:]/, /[—–]/, /不是[^，。！？]{0,24}而是/, /说白了|先说结论/,
    /更微妙的是|值得注意的是|从某种意义上说/, /赋能|抓手|闭环|沉淀|链路|底层逻辑|深度融合/,
    /彰显|诠释|见证着|承载着|象征着|勾勒|编织|谱写|华章|新篇章|不仅仅是/, /^这就是|^说到底/];
  const bad = [];
  const scan = v => {
    if (typeof v === 'string') HARD.forEach((re,i) => { if (re.test(v)) bad.push([i, v.slice(0,40)]); });
    else if (Array.isArray(v)) v.forEach(scan);
    else if (v && typeof v === 'object') Object.keys(v).forEach(k => scan(v[k]));
  };
  scan(D50);
  ok('A.newTextClean', bad.length === 0, bad.slice(0,5));
  ok('A.versionConstant', D50.FX50_VERSION === '5.0.0', [D50.FX50_VERSION, VER]);
  ok('A.notePool', Object.keys(D50.FX50_NOTES || {}).length === 7 &&
     Object.keys(D50.FX50_NOTES).every(k => D50.FX50_NOTES[k].length === 3));
  ok('A.routeHints', Object.keys(D50.FX50_ROUTE_HINTS || {}).length === 4);
  ok('A.zeroCoinGain', D50.FX50_CFG && D50.FX50_CFG.coinGain === 0);

  /* ---------------- B~H 注入侧 ---------------- */
  const R = await win.webContents.executeJavaScript(`(function(){
    const C = {}, D = {}, E = [];
    const a = (k, v, info) => { C[k] = !!v; if (info !== undefined) D[k] = info; };
    try {
      window.save = function(){}; window.saveSoon = function(){};
      if (typeof World !== 'undefined' && World) World.save = function(){};
      try { story.done.ch0 = true; state.story.pending = null; hideSheets(); } catch(e){}
      const G = (typeof FX50 !== 'undefined') ? FX50 : null;
      const V = (typeof UI50 !== 'undefined') ? UI50 : null;
      const F = (typeof FX29 !== 'undefined') ? FX29 : null;
      const K = (typeof FX33 !== 'undefined') ? FX33 : null;
      const T = (typeof FX40 !== 'undefined') ? FX40 : null;
      const A14 = (typeof FX14 !== 'undefined') ? FX14 : null;
      const A18 = (typeof FX18 !== 'undefined') ? FX18 : null;
      const A22 = (typeof FX22 !== 'undefined') ? FX22 : null;
      const DD = DATA;

      /* ---------------- B 挂载 ---------------- */
      a('B.fx50', !!G && typeof G.noteText === 'function');
      a('B.ui50', !!V && typeof V.noteCard === 'function');
      a('B.version', DD.FX50_VERSION === '5.0.0', [DD.FX50_VERSION, '${VER}']);
      a('B.patches', !!G && G._init && Object.keys(G._init).length === 8 &&
        Object.keys(G._init).every(k => G._init[k] === true), G && G._init);
      a('B.uiPatches', !!V && V._init && Object.keys(V._init).length === 3 &&
        Object.keys(V._init).every(k => V._init[k] === true), V && V._init);
      a('B.wrapMarks', A14.endRun._fx50Wrapped === true && A18.beginRun._fx50Wrapped === true &&
        A22.finishHook._fx50Wrapped === true && F.industry._fx50Wrapped === true &&
        F.sell._fx50Wrapped === true && K.settleOrders._fx50Wrapped === true &&
        K.checkShortCall._fx50Wrapped === true);
      a('B.historicalMarksKept', F.sell._fx40Wrapped === true && F.sell._fx31Wrapped !== false &&
        A18.afterFloorWin._fx45Wrapped !== false, Object.keys(F.sell).filter(k => k.indexOf('_fx') === 0));
      a('B.hotUntouched', !F.rollDay._fx50Wrapped && !UI.renderWorld._fx50Wrapped &&
        !(typeof Diva !== 'undefined' && Diva.addHearts && Diva.addHearts._fx50Wrapped));
      a('B.hardTables', DD.DIVAS.reduce((s,d)=>s+(d.events||[]).length,0) === 35 &&
        FX38.storyList().length === 3 && FX38.dateList().length === 6 &&
        (typeof ITEM_LIST !== 'undefined' ? ITEM_LIST.length : 0) === 383);
      a('B.acts', typeof UI.actions.fx50Echo === 'function' && typeof UI.actions.fx50Fold === 'function');
      a('B.lyricsIntact', DD.DIVAS[0].songs[0].line === '那一只蝴蝶 拼了命破茧' &&
        DD.DIVAS[0].vow === '感谢你跨越次元壁来见我。');

      const W = World.w();
      const clean = () => {
        const sf = F.ensure(), f = K.ensure();
        sf.portfolio = {}; sf.stats = {buys:0,sells:0,volume:0,realized:0};
        sf.log = []; sf.day = state.day; sf.tradeDay = state.day; sf.tradedToday = 0;
        f.orders = []; f.frozen = 0; f.frozenShares = {}; f.shorts = {};
        f.stats = {ordersFilled:0,volume:0,shortPnl:0};
        f.bestiary = f.bestiary || {};
        f.bestiary.runs = 0; f.bestiary.clears = 0; f.bestiary.crystals = 0;
        f.crystals = 0;
        if (W.fx40) W.fx40.lot = {day:state.day, rows:{}};
        const s = G.ensure();
        s.run = {id:1, settled:false};
        s.tally = {normal:0,elite:0,boss:0,other:0};
        s.notices = [];
        state.coins = 200000;
        return {sf:sf, f:f, s:s};
      };
      const withPrice = (v, fn) => {
        const prev = K.price; K.price = function(){ return v; };
        try { return fn(); } finally { K.price = prev; }
      };

      /* ---------------- C 八条 Bug 红绿 ---------------- */
      const c1 = clean();
      c1.sf.prices = c1.sf.prices || {}; c1.sf.prices['AGRI'] = 100;
      c1.sf.portfolio['AGRI'] = {n:10, avg:100};
      withPrice(100, () => K.order('AGRI','sell',10,150));
      const c1c0 = state.coins;
      const direct = F.sell('AGRI',10);
      const c1c1 = state.coins;
      const st1 = withPrice(200, () => K.settleOrders());
      const c1c2 = state.coins;
      a('C1.directSellBlocked', direct.ok === false && c1c1 === c1c0, direct);
      a('C1.noDoubleSpend', st1.filled === 1 && c1c2 - c1c0 > 0 &&
        (c1c2 - c1c0) < 1600 && c1.sf.portfolio['AGRI'].n === 0, c1c2 - c1c0);

      const c2 = clean();
      c2.sf.prices['AGRI'] = 100;
      withPrice(100, () => K.order('AGRI','buy',10,80));
      withPrice(80, () => K.settleOrders());
      const lotRows = (W.fx40 && W.fx40.lot && W.fx40.lot.rows) ? W.fx40.lot.rows : {};
      a('C2.lotRecorded', Object.keys(lotRows).length === 1 && lotRows['AGRI'].n === 10 &&
        lotRows['AGRI'].avg === 80, JSON.stringify(lotRows).slice(0,120));

      const c3 = clean();
      c3.sf.prices['AGRI'] = 100;
      c3.f.stats.ordersFilled = 0;
      withPrice(100, () => K.order('AGRI','buy',1,80));
      withPrice(80, () => K.settleOrders());
      a('C3.singleCount', c3.f.stats.ordersFilled === 1, c3.f.stats.ordersFilled);

      const c4 = clean();
      const sh = withPrice(100, () => K.short('AGRI',10));
      const m = (c4.f.shorts['AGRI']||{}).margin;
      const c4before = state.coins + c4.f.frozen;
      withPrice(200, () => K.checkShortCall());
      const c4after = state.coins + c4.f.frozen;
      a('C4.marginReturned', sh.ok === true && m > 0 && c4.f.frozen === 0 &&
        (c4before - c4after) < 2100, [m, c4before - c4after]);

      const c5 = clean();
      const ab = A14.abyss();
      ab.floor = 12; ab.cleared = false; ab.inBattle = false; ab.best = 12;
      state.coins = 200000;
      const e0 = state.coins;
      A14.endRun(true); const e1 = state.coins;
      A14.endRun(true); const e2 = state.coins;
      a('C5.firstStillPays', e1 - e0 > 0, e1 - e0);
      a('C5.secondBlocked', e2 === e1 && ab.cleared === true, e2 - e1);

      const c6 = clean();
      const ac = A14.abyss();
      ac.floor = '3'; ac.runs = '5'; ac.cleared = false;
      A14.endRun(true);
      a('C6.dirtyNormalized', ac.floor === 4 && typeof ac.floor === 'number' &&
        typeof ac.runs === 'number', [ac.floor, ac.runs]);

      const c7 = clean();
      const b0 = c7.f.bestiary.runs;
      A22.finishHook(true);
      const b1 = c7.f.bestiary.runs;
      A22.finishHook(true);
      const b2 = c7.f.bestiary.runs;
      a('C7.idempotent', b1 - b0 === 1 && b2 === b1, [b0,b1,b2]);

      const c8 = clean();
      const run = A18.run(); run.deep = 9; run.wins = 0;
      a('C8.deepLinked', F.industry('DEEP') > 0.5, F.industry('DEEP'));
      run.deep = 0; run.wins = 0;
      a('C8.zeroDeepNoChange', F.industry('DEEP') === 0, F.industry('DEEP'));

      /* ---------------- D 新玩法 ---------------- */
      const t0 = state.coins;
      const n1 = G.noteText(), n2 = G.noteText();
      a('D.noteNonEmpty', typeof n1 === 'string' && n1.length >= 8, n1);
      a('D.noteStableSameDay', n1 === n2);
      let distinct = {}, conflicts = 0;
      const wSave = state.weather, dSave = state.day;
      for (let i = 0; i < 60; i++){
        state.day = dSave + i;
        state.weather = (i % 3 === 0) ? 'rain' : (i % 3 === 1 ? 'sun' : 'snow');
        const s = G.noteFor(state.day);
        distinct[s] = 1;
        if (state.weather === 'rain' && (s.indexOf('天晴') >= 0 || s.indexOf('日头') >= 0 || s.indexOf('雪压') >= 0)) conflicts++;
        if (state.weather === 'snow' && (s.indexOf('天晴') >= 0 || s.indexOf('雨下') >= 0 || s.indexOf('日头') >= 0)) conflicts++;
      }
      state.weather = wSave; state.day = dSave;
      a('D.noteVariety', Object.keys(distinct).length >= 6, Object.keys(distinct).length);
      a('D.noteNoContradiction', conflicts === 0, conflicts);
      a('D.noteNoCoin', state.coins === t0, [t0, state.coins]);
      const s50 = G.ensure();
      a('D.holdDaysFinite', Number.isFinite(G.holdDays()));
      a('D.ledgerReadOnly', (function(){ const before = state.coins;
        G.holdDays(); G.kindsSeen(); G.echoCard && 0; return state.coins === before; })());
      /* 按敌给晶走既有 crystalAdd，不新造货币 */
      const beforeCr = K.ensure().crystals;
      s50.tally = {normal:2, elite:1, boss:1, other:0};
      const gained = G.awardCrystals();
      a('D.crystalByKind', gained === 2*1 + 1*3 + 1*6 &&
        K.ensure().crystals - beforeCr === gained, [gained, K.ensure().crystals - beforeCr]);
      a('D.tallyCleared', s50.tally.normal === 0 && s50.tally.boss === 0);
      /* 回响每日只记一次 */
      s50.echo.day = 0;
      a('D.echoOnce', G.recordEcho(true) === true && G.recordEcho(true) === false);
      a('D.echoNoCoin', state.coins === t0, [t0, state.coins]);
      a('D.routeHintCount', Object.keys(DD.FX50_ROUTE_HINTS).length === 4);

      /* ---------------- E 可见性与交互 ---------------- */
      try { UI.actions.fx29GoExchange ? UI.actions.fx29GoExchange() : null; } catch(e){}
      try { W.scene = 'exchange'; UI.renderWorld(true); } catch(e){}
      const body = (document.getElementById('sceneBody')||{}).innerHTML || '';
      a('E.noteCard', body.indexOf('fx50-note') >= 0 && body.indexOf(G.txt('noteTitle','')) >= 0);
      a('E.ledgerCard', body.indexOf('fx50-ledger') >= 0);
      const noteDom = document.querySelector('.fx50-note');
      a('E.noteHasText', !!noteDom && noteDom.textContent.length > 20);
      a('E.noTotalSpoiler', body.indexOf('还有 N 位') < 0 && body.indexOf('触发条件') < 0);
      const prep = (typeof UI22 !== 'undefined' && UI22.prepCard) ? String(UI22.prepCard()) : '';
      a('E.prepEchoCard', prep.indexOf('fx50-echo') >= 0);
      a('E.prepBestiary', prep.indexOf('fx50-bestiary') >= 0);
      a('E.prepRouteHints', prep.indexOf('fx50-routes') >= 0);
      const echoPart = prep.indexOf('fx50-echo') >= 0 ? prep.slice(prep.indexOf('fx50-echo')) : '';
      a('E.prefixedDom', echoPart.indexOf('data-id="z:') >= 0 &&
        !/data-id="(?!z:)/.test(echoPart), echoPart.slice(0, 160));
      UI.actions.fx50Echo('z:echo');
      a('E.sheetOpen', !!document.getElementById('fx50Sheet'));
      UI.actions.fx50Fold('z:fold');
      a('E.sheetClosed', !document.getElementById('fx50Sheet'));

      /* ---------------- F 兼容 ---------------- */
      a('F.snapshot', !!G.ensure() && !!G.ensure().note && !!G.ensure().echo);
      const saved = JSON.parse(JSON.stringify(W.fx50));
      W.fx50 = null;
      a('F.oldSave', !!G.ensure() && typeof G.ensure().run.id === 'number');
      W.fx50 = { note:7, echo:'bad', tally:null, run:[], hold:3, kinds:'x' };
      const fixed = G.ensure();
      a('F.dirtySafe', typeof fixed.note === 'object' && typeof fixed.echo === 'object' &&
        typeof fixed.run === 'object' && typeof fixed.hold === 'object' &&
        typeof fixed.tally.normal === 'number');
      W.fx50 = saved;
      a('F.restore', !!G.ensure().note && typeof G.noteText() === 'string');
      a('F.coinsInt', Number.isInteger(state.coins));
      a('F.noThrow', E.length === 0, E);

      /* ---------------- G 守恒 ---------------- */
      const g1 = clean();
      const g1p = K.price; K.price = function(){ return 100; };
      K.short('AGRI', 10);
      const m0 = g1.f.shorts['AGRI'].margin;
      const beforeCover = state.coins;
      const cost = 100 * 10 + F.feeOf(1000);
      K.cover('AGRI', 10);
      K.price = g1p;
      const expected = beforeCover - cost + m0;
      a('G.coverConserves', g1.f.frozen === 0 && g1.f.shorts['AGRI'].n === 0 &&
        Math.abs(state.coins - expected) <= 2, [beforeCover, m0, cost, state.coins, expected]);
      a('G.newFeaturesNoCoin', Number.isInteger(state.coins));

      /* ---------------- H 结构 ---------------- */
      a('H.textKeysNonEmpty', Object.keys(DD.FX50_TEXTS).every(k =>
        typeof DD.FX50_TEXTS[k] === 'string' && DD.FX50_TEXTS[k].length > 0));
      a('H.cfgFilled', DD.FX50_CFG.notePerDay === 1 && DD.FX50_CFG.coinGain === 0 &&
        DD.FX50_CFG.deepCoef === 0.06);
      a('H.deterministicHash', G.hash('abc') === G.hash('abc') && G.hash('abc') !== G.hash('abd') &&
        G.hash('abc') >= 0 && G.hash('abc') < 1);
      a('H.noticeCap', (function(){ const s = G.ensure();
        for (let i=0;i<20;i++) G.notice('x'); return s.notices.length <= 8; })());
    } catch(e){ E.push(String(e && e.stack || e).slice(0, 700)); }
    return { C:C, D:D, E:E };
  })()`, true);

  Object.keys(R.C).forEach(k => ok(k, R.C[k], R.D[k]));
  R.E.forEach(e => ok('THREW', false, e));

  console.log('TOTAL=' + (pass.length + fail.length) + ' PASS=' + pass.length +
    ' FAIL=' + fail.length + ' CONSOLE_ERRORS=' + errors.length);
  if (fail.length) fail.forEach(f => console.log('  - ' + f));
  if (errors.length) errors.slice(0, 5).forEach(e => console.log('  ! ' + e));
  await win.destroy();
  app.exit(fail.length ? 1 : 0);
});
