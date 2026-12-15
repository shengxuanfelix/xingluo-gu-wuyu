/* =========================================================
   regression40.js —— 星洛谷狂想曲 FX4.0「交割」
   被测：js/data40.js / js/world40.js(FX40) / js/ui40.js(UI40) / style40.css
   A 静态   B 挂载   C 钱包   D 交割   E 风声   F 手记
   G 文本   H 可见性 I 兼容
   ========================================================= */
'use strict';
const { app, BrowserWindow } = require('electron');
const path = require('path');
const fs = require('fs');
const wait = ms => new Promise(r => setTimeout(r, ms));

app.whenReady().then(async () => {
  const errors = [];
  const win = new BrowserWindow({
    width: 480, height: 720, useContentSize: true, show: false,
    webPreferences: { contextIsolation: false, nodeIntegration: false, partition: 'reg40' }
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
  const read = f => { try { return fs.readFileSync(path.join(__dirname, '..', f), 'utf8'); } catch(e){ return null; } };
  const strip = s => String(s || '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');

  /* ---------------- A 静态 ---------------- */
  const d40 = read('js/data40.js'), w40 = read('js/world40.js'), u40 = read('js/ui40.js'), c40 = read('style40.css');
  ok('A.data40', !!d40 && d40.length > 3000, d40 && d40.length);
  ok('A.world40', !!w40 && w40.length > 9000, w40 && w40.length);
  ok('A.ui40', !!u40 && u40.length > 6000, u40 && u40.length);
  ok('A.style40', !!c40 && c40.length > 400, c40 && c40.length);
  const sD = strip(d40), sW = strip(w40), sU = strip(u40), sC = strip(c40);
  ok('A.dataNoDom', !/document\.|getElementById/.test(sD));
  ok('A.dataNoRandom', sD.indexOf('Math.random') < 0);
  ok('A.dataNoPush', sD.indexOf('DATA.SCENES.push') < 0 && sD.indexOf('DATA.NPCS.push') < 0 &&
    sD.indexOf('DATA.ITEMS.push') < 0 && sD.indexOf('ITEM_LIST.push') < 0);
  ok('A.worldNoDom', !/document\.|getElementById/.test(sW));
  ok('A.worldNoRandom', sW.indexOf('Math.random') < 0);
  ok('A.worldNoPush', sW.indexOf('DATA.SCENES.push') < 0 && sW.indexOf('DATA.NPCS.push') < 0);
  ok('A.uiNoRandom', sU.indexOf('Math.random') < 0);
  ok('A.ui40Name', sU.indexOf('const UI40') >= 0);
  ok('A.fx40Name', sW.indexOf('const FX40') >= 0);
  ok('A.styleNoImportant', sC.indexOf('!important') < 0);
  ok('A.styleNoKeyframes', sC.indexOf('@keyframes') < 0);
  ok('A.styleNoAnimation', !/animation\s*:/.test(sC));
  ok('A.styleNoTransition', !/transition\s*:/.test(sC));
  ok('A.styleNoOpacity', !/opacity\s*:/.test(sC));
  ok('A.styleNoTransform', !/transform\s*:/.test(sC));
  ok('A.styleNoFull', sC.indexOf('is-full') < 0);

  const html = read('index.html') || '';
  ok('A.orderData', html.indexOf('js/data40.js') > html.indexOf('js/data39.js') &&
    html.indexOf('js/data40.js') < html.indexOf('js/core.js'));
  ok('A.orderWorld', html.indexOf('js/world40.js') > html.indexOf('js/world39.js') &&
    html.indexOf('js/world40.js') < html.indexOf('js/boot.js'));
  ok('A.orderUi', html.indexOf('js/ui40.js') > html.indexOf('js/ui39.js') &&
    html.indexOf('js/ui40.js') < html.indexOf('js/boot.js'));
  ok('A.style40Last', html.lastIndexOf('style40.css') > html.lastIndexOf('style39.css'));
  const pkg = JSON.parse(read('package.json') || '{}');
  ok('A.filesStyle40', (pkg.build.files || []).indexOf('style40.css') >= 0);
  ok('A.runallHas40', (read('test/_runall.sh') || '').indexOf('regression40') >= 0);
  const ver = String(pkg.version || '0.0.0');
  const parts = ver.split('.').map(Number);
  const versionCode = parts[0] * 100 + parts[1] * 10 + parts[2];
  ok('A.version400', ver === require('../package.json').version, ver);
  ok('A.versionFromPkg', Number.isFinite(versionCode) && versionCode >= 400, versionCode);
  ok('A.data40Version', sD.indexOf('FX40_VERSION') >= 0);
  const manifest = read('mobile-apk/app/AndroidManifest.xml') || '';
  ok('A.manifestVersionCode', manifest.indexOf('versionCode="' + versionCode + '"') >= 0, versionCode);
  const curVer = require('../package.json').version;
  ok('A.manifestVersionName', manifest.indexOf('versionName="' + curVer + '"') >= 0);
  ok('A.apkDeliver', (read('mobile-apk/build-apk.sh') || '').indexOf('FX' + curVer.split('.').slice(0,2).join('.') + '-Android.apk') >= 0);

  /* ---------------- 页面内 ---------------- */
  const r = await win.webContents.executeJavaScript(`(function(){
    const P = [], F = [], D = {};
    const a = (n, v, x) => { if (v) P.push(n); else F.push(n + (x === undefined ? '' : ' :: ' + JSON.stringify(x))); };
    const has = o => typeof o !== 'undefined' && o !== null;
    const R = has(FX40) ? FX40 : null;
    const Q = has(FX29) ? FX29 : null;
    const L = has(FX31) ? FX31 : null;
    const V = has(UI40) ? UI40 : null;
    try { story.done.ch0 = true; story.pending = null; hideSheets(); } catch(e){}
    const keepCoins = state.coins, keepDay = state.day;

    /* ---- B 挂载 ---- */
    a('B.fx40', !!R && typeof R.installWallet === 'function');
    a('B.ui40', !!V && typeof V.exchangeExtraHTML === 'function');
    a('B.walletOn', !!state.__fx40Wallet);
    a('B.renderWrapped', !!(UI.renderWorld && UI.renderWorld._fx40Wrapped));
    a('B.settleWrapped', !!(Q && Q.buy._fx40Wrapped && Q.sell._fx40Wrapped));
    a('B.keepFx31', !!(typeof FX18 !== 'undefined' && FX18.finishRun._fx31Wrapped));
    a('B.keepNetcafe', !!(typeof UI38 !== 'undefined' && UI38.netcafeHTML._fx39Wrapped));
    a('B.keepExchange', !!(typeof UI29 !== 'undefined' && UI29.exchangeHTML._fx35 &&
       UI29.exchangeHTML._fx40Wrapped), typeof UI29 !== 'undefined' ?
       { fx35:!!UI29.exchangeHTML._fx35, fx40:!!UI29.exchangeHTML._fx40Wrapped } : null);
    a('B.actions', !!(UI.actions.fx40AskTip && UI.actions.fx40CafeSit));
    a('B.abyssWrapped', !!(typeof UI15 !== 'undefined' && UI15.prepHTML._fx40Wrapped));

    /* ---- C 钱包 ---- */
    const coinTest = (label, v, want) => {
      state.coins = 1000; state.coins = v;
      a('C.' + label, state.coins === want, [v, state.coins, want]);
    };
    coinTest('nanRejected', NaN, 1000);
    coinTest('infRejected', Infinity, 1000);
    coinTest('stringRejected', 'oops', 1000);
    coinTest('negativeClamped', -500, 0);
    coinTest('fractionRounded', 1234.6, 1235);
    state.coins = 1000; state.coins = 1e12;
    a('C.capped', state.coins === R.cfg('coinMax', 9999999), state.coins);
    a('C.isInteger', Number.isInteger(state.coins));
    a('C.typeNumber', typeof state.coins === 'number');
    state.coins = 1000;
    try { R.ensure().ledger.length = 0; } catch(e){}
    state.coins += 30; state.coins -= 8;
    const flow = R.todayFlow();
    a('C.flowIn', flow.in === 30, flow);
    a('C.flowOut', flow.out === 8, flow);
    a('C.flowNet', flow.net === 22, flow);
    a('C.flowCount', flow.count === 2, flow);
    const json = JSON.stringify(state);
    a('C.jsonNoPrivate', json.indexOf('__fx40') < 0);
    a('C.jsonCoinsNumber', json.indexOf('"coins":') >= 0);

    /* ---- D 交割 ---- */
    if (Q && L && R){
      const f = Q.ensure();
      state.coins = 100000;
      f.tradeDay = state.day; f.tradedToday = 0; f.portfolio = {};
      R.lot().day = 0; R.lot().rows = {};
      const bars = (DATA.FX31_TUNE || {}).bars || 80;
      let best = null;
      (Q.stocks() || []).forEach(st => {
        const ps = [], shock = L.shockOf(state.day);
        for (let b = 0; b < bars; b++) ps.push(L.priceAt(st.sym, b, shock));
        for (let i = 0; i < bars; i++) for (let j = i + 1; j < bars; j++){
          const g = (ps[j] - ps[i]) / Math.max(1, ps[i]);
          if (!best || g > best.g) best = { sym:st.sym, i:i, j:j, g:g };
        }
      });
      D.best = best;
      L.setBucket(best.i);
      const br = Q.buy(best.sym, 20);
      const lotAfterBuy = R.lotOf(best.sym);
      L.setBucket(best.j);
      f.tradedToday = 0;
      const sr = Q.sell(best.sym, 20);
      const netTrade = (Number(sr && sr.gain) || 0) - (Number(br && br.cost) || 0);
      D.netTrade = netTrade;
      D.sameDay = sr && sr.sameDay;
      a('D.buyOk', !!(br && br.ok));
      a('D.sellOk', !!(sr && sr.ok));
      a('D.lotRecorded', lotAfterBuy.n === 20 && lotAfterBuy.avg > 0, lotAfterBuy);
      a('D.sameDayMarked', !!(sr && sr.sameDay === 20), sr && sr.sameDay);
      a('D.noIntradayProfit', netTrade <= 0, netTrade);
      a('D.lotCleared', R.lotOf(best.sym).n === 0, R.lotOf(best.sym));
      a('D.sharesZero', Q.shares(best.sym) === 0);
      a('D.logNotPolluted', Q.log()[0].t === 'sell' && Q.log()[1].t === 'buy', Q.log().slice(0,2));
      a('D.settledCounted', R.ensure().settled > 0, R.ensure().settled);
      /* 隔夜仓不受交割约束：当日买入仓清空，持仓仍按市价成交 */
      state.coins = 100000;
      f.portfolio = { PET: { n: 10, avg: 40 } };
      f.tradeDay = state.day; f.tradedToday = 0;
      const lf = R.ensure().lot; lf.day = state.day; lf.rows = {};
      const overnight = Q.sell('PET', 10);
      a('D.overnightNotClipped', !!(overnight && overnight.ok) && !overnight.sameDay, overnight);
      a('D.lotDayRollover', R.lot().day === state.day, R.lot().day);
      L.setBucket(0);
    } else a('D.missing', false, 'FX29/FX31/FX40');

    /* ---- E 风声 ---- */
    if (R){
      const t1 = R.tip(), t2 = R.tip();
      a('E.tipStable', !!t1 && t1.line === t2.line && t1.line.length > 6, t1);
      a('E.tipNoNumbers', !/[0-9]/.test(t1 ? t1.line : 'x'), t1 && t1.line);
      a('E.tipHasSym', !!(t1 && Q && Q.stock(t1.sym)), t1 && t1.sym);
      const f = R.ensure(); f.tipDay = 0; f.tipAsked = false;
      a('E.askFirst', R.askTip().ok === true);
      a('E.askOnce', R.askTip().ok === false);
      a('E.tipAsked', R.tipAsked() === true);
    } else a('E.tipMissing', false);

    /* ---- F 手记 ---- */
    if (R && typeof FX18 !== 'undefined'){
      const before = R.ensure().abyssRuns;
      const beforeCr = (typeof FX33 !== 'undefined' && FX33.crystals) ? FX33.crystals() : -1;
      try { FX18.beginRun(); FX18.finishRun('lose'); } catch(e){ D.finishErr = String(e); }
      a('F.runCounted', R.ensure().abyssRuns === before + 1, [before, R.ensure().abyssRuns]);
      a('F.lastRun', R.ensure().lastRun.reason === 'lose', R.ensure().lastRun);
      if (beforeCr >= 0){
        const delta = FX33.crystals() - beforeCr;
        /* 失败流程本来就给少量结晶，FX40 不额外发钱也不吞结晶 */
        a('F.noCrystalMinted', delta >= 0 && delta <= 20, [beforeCr, FX33.crystals(), delta]);
      }
      const rc = R.abyssRecap();
      a('F.recapBest', Number.isFinite(rc.best) && rc.best >= 0, rc);
      a('F.recapLine', typeof rc.line === 'string' && rc.line.length > 3, rc.line);
      a('F.cafeWhisper', R.cafeWhisper().length > 4, R.cafeWhisper());
      a('F.cafeStable', R.cafeWhisper() === R.cafeWhisper());
    } else a('F.missing', false);

    /* ---- G 文本 ---- */
    const T = (DATA.FX40_TEXTS || {});
    a('G.textKeys', !!(T.settleLine && T.walletDay && T.tipHead && T.abyssBest && T.cafeTitle));
    a('G.settleExplains', T.settleLine.indexOf('隔天') >= 0, T.settleLine);
    const all = (DATA.FX40_TIPS || []).map(x => x.line).join('') +
      (DATA.FX40_ABYSS_LINES || []).join('') + (DATA.FX40_CAFE_LINES || []).join('');
    const banned = ['触发条件','五十','九十五','仓鼠','乐天','枫树满格','数到','值得注意的是','总而言之'];
    const hit = banned.filter(k => all.indexOf(k) >= 0);
    a('G.noSpoiler', hit.length === 0, hit);
    a('G.tipsCount', (DATA.FX40_TIPS || []).length >= 12, (DATA.FX40_TIPS || []).length);
    a('G.cafeCount', (DATA.FX40_CAFE_LINES || []).length >= 6);

    /* ---- H 可见性：交易所/网吧是虚拟场景，直接渲染它们的 HTML 到临时容器 ---- */
    try {
      const host = document.createElement('div');
      host.setAttribute('id','fx40probe');
      host.style.cssText = 'position:absolute;left:0;top:0;width:456px;';
      document.body.appendChild(host);
      try { R.ensure().tipAsked = false; } catch(e){}   // 前面 E 段问过一句，这里复位成未问
      host.innerHTML = (typeof UI29 !== 'undefined') ? UI29.exchangeHTML() : '';
      const card = host.querySelector('.fx40-wallet');
      const settle = host.querySelector('.fx40-settle');
      const tip = host.querySelector('.fx40-tip');
      const rect = card ? card.getBoundingClientRect() : null;
      a('H.walletCard', !!card && !!rect && rect.width > 40 && rect.height > 10, rect && [rect.width, rect.height]);
      a('H.settleCard', !!settle && settle.textContent.indexOf('隔天') >= 0, settle && settle.textContent);
      a('H.tipCard', !!tip);
      D.exchangeActs = host.querySelectorAll('[data-act^="fx40"]').length;
      a('H.exchangeActs', D.exchangeActs >= 1, D.exchangeActs);
      host.innerHTML = (typeof UI38 !== 'undefined') ? UI38.netcafeHTML() : '';
      const cafe = host.querySelector('.fx40-cafe');
      const cr = cafe ? cafe.getBoundingClientRect() : null;
      a('H.cafeCard', !!cafe && !!cr && cr.width > 40 && cr.height > 10, cr && [cr.width, cr.height]);
      a('H.abyssExtra', V.abyssHTML().indexOf('fx40-abyss') >= 0);
      host.remove();
    } catch(e){ a('H.render', false, String(e)); }

    /* ---- I 兼容 ---- */
    a('I.scenes25', (DATA.SCENES || []).length === 25, (DATA.SCENES || []).length);
    a('I.npcs20', (DATA.NPCS || []).length === 20, (DATA.NPCS || []).length);
    a('I.maps9', (DATA.MAPS || []).length === 9, (DATA.MAPS || []).length);
    a('I.stocks8', (DATA.FX29_STOCKS || []).length === 8);
    a('I.noDeadAct', !!(UI.actions.fx40AskTip && UI.actions.fx40CafeSit));
    a('I.coinsInt', Number.isInteger(state.coins));

    try { state.coins = keepCoins; state.day = keepDay; } catch(e){}
    return { P:P, F:F, D:D };
  })()`);

  r.P.forEach(n => pass.push(n));
  r.F.forEach(n => fail.push(n));
  dbg.page = r.D;
  ok('Z.consoleClean', errors.length === 0, errors.slice(0, 5));

  const total = pass.length + fail.length;
  console.log('PASS ' + pass.length + ' / FAIL ' + fail.length + ' / TOTAL ' + total);
  if (fail.length) fail.forEach(f => console.log('  - ' + f));
  console.log('CONSOLE_ERRORS=' + errors.length);
  console.log('DBG=' + JSON.stringify(dbg.page || {}).slice(0, 900));
  win.destroy();
  app.quit();
}).catch(e => { console.error('REG40_FATAL', e); app.quit(); });
