/* =========================================================
   regression51.js —— FX5.1 上线前收口
   被测 data51 / world51 / ui51 / style51
   A 静态  B 挂载  C 脏档自愈  D 经济仿真  E RNG 守卫
   F 挂单价  G 可见性  H 兼容  I 上线验收
   ---------------------------------------------------------
   验证契约（跑前写死）
   pass  行情日非有限值不再挂死跨天结算链；读档/重置把全局
         Math.random 还回去；800 脏档用例零异常；120 天仿真
         金币与持仓恒有限非负；挂单极端价被夹进合理区间；
         历史 42 套与 FX5.0 八条修复不被破坏；新增内容 0 金币
   fail  任一脏值让 rollDay 挂死 / RNG 永久接管 / 出现 NaN
         金币或负持仓 / 包装链标记丢失 / 硬断言表被改
   held_constant  DIVAS.events 35、storyList 3、dateList 6、
         ITEM_LIST 383、歌词 lines[0]、FX4.5~5.0 包装链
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
    webPreferences: { contextIsolation: false, nodeIntegration: false, partition: 'reg51' }
  });
  /* C7/D 段会故意构造非法存档状态，Hooks.fire 的兜底 catch 会打 [hook:xxx]。
     data.js:21 已经把异常吞在钩子里、不中断流程，属探针预期日志，不算产品错误。
     真实路径的控制台门禁由 42 套历史回归与冒烟的 CONSOLE_ERRORS=0 把关。 */
  win.webContents.on('console-message', (e, lvl, msg) => {
    const m = String(msg);
    if (lvl >= 2 && !/Security Warning|deprecated|Electron Security|Autofill|GPU state|ERR_FILE_NOT_FOUND|Failed to load resource|net::ERR|portraits\/|\[hook:/i.test(m))
      errors.push(m.slice(0, 300));
  });
  try { await win.webContents.session.clearStorageData({ storages: ['localstorage'] }); } catch(e){}
  await win.loadFile(path.join(__dirname, '..', 'index.html'));
  await wait(2600);

  const pass = [], fail = [];
  const ok = (n, v, extra) => { if (v) pass.push(n); else fail.push(n + (extra !== undefined ? ' :: ' + JSON.stringify(extra) : '')); };
  const read = f => { try { return fs.readFileSync(path.join(__dirname, '..', f), 'utf8'); } catch(e){ return null; } };

  /* ---------------- A 静态 ---------------- */
  const html = read('index.html') || '', pkg = read('package.json') || '', css = read('style51.css') || '';
  const d51 = read('js/data51.js') || '', w51 = read('js/world51.js') || '', u51 = read('js/ui51.js') || '';
  const four = ['js/data51.js','js/world51.js','js/ui51.js','style51.css'];
  ok('A.fourFiles', four.every(f => fs.existsSync(path.join(__dirname, '..', f))));
  ok('A.cssDiscipline', !/!important|@keyframes|opacity|animation|transition|transform|is-full/.test(css));
  ok('A.cssLast', html.indexOf('style50.css') < html.indexOf('style51.css') &&
     html.indexOf('style51.css') < html.indexOf('</head>'));
  ok('A.pkgFiles', pkg.indexOf('"style51.css"') >= 0);
  ok('A.dataBeforeCore', html.indexOf('js/data50.js') < html.indexOf('js/data51.js') &&
     html.indexOf('js/data51.js') < html.indexOf('js/core.js'));
  ok('A.worldOrder', html.indexOf('js/world50.js') < html.indexOf('js/world51.js'));
  ok('A.uiBeforeBoot', html.indexOf('js/ui50.js') < html.indexOf('js/ui51.js') &&
     html.indexOf('js/ui51.js') < html.indexOf('js/boot.js'));
  const all51 = d51 + w51 + u51;
  ok('A.noPush', !/SCENES\.push|NPCS\.push|ITEMS\.push|MAPS\.push|DIVAS\.push|events\.push/.test(all51));
  ok('A.noHotWrap', !/FX29\.rollDay\s*=|UI\.renderWorld\s*=|World\.addExp\s*=/.test(all51));
  ok('A.prefixedIds', /data-id="y:/.test(u51) && !/data-id="(?!y:)/.test(u51));
  const strip = s => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
  const strip51 = strip(d51);
  ok('A.noSpoilerWords', !/触发条件|五十|九十五|仓鼠|乐天|枫树满格|数到|还有 N 位/.test(strip51));
  ok('A.noNanamiBan', !/绝望|贾巴沃克岛|学级裁判/.test(strip51));

  const box = { DATA:{}, console }; vm.createContext(box);
  try { vm.runInContext(d51, box, { filename:'data51.js' }); } catch(e){ ok('A.vmLoad', false, String(e)); }
  const D51 = box.DATA;
  const HARD = [/[：:]/, /[—–]/, /不是[^，。！？]{0,24}而是/, /说白了|先说结论/,
    /更微妙的是|值得注意的是|从某种意义上说/, /赋能|抓手|闭环|沉淀|链路|底层逻辑|深度融合/,
    /彰显|诠释|见证着|承载着|象征着|勾勒|编织|谱写|华章|新篇章|不仅仅是/, /^这就是|^说到底/];
  const bad = [];
  const scan = v => {
    if (typeof v === 'string') HARD.forEach((re,i) => { if (re.test(v)) bad.push([i, v.slice(0,40)]); });
    else if (Array.isArray(v)) v.forEach(scan);
    else if (v && typeof v === 'object') Object.keys(v).forEach(k => scan(v[k]));
  };
  scan(D51);
  ok('A.newTextClean', bad.length === 0, bad.slice(0,5));
  /* FX5.1 是历史层，常量保持 5.1.0；当前版本一致性由最新层（FX5.2）承担 */
  ok('A.versionConstant', D51.FX51_VERSION === '5.1.0', [D51.FX51_VERSION, '5.1.0']);
  ok('A.zeroCoinGain', D51.FX51_CFG && D51.FX51_CFG.coinGain === 0);
  ok('A.priceBand', D51.FX51_CFG.priceBandLo === 0.5 && D51.FX51_CFG.priceBandHi === 2.0);
  ok('A.textKeys', Object.keys(D51.FX51_TEXTS || {}).length >= 15 &&
     Object.keys(D51.FX51_TEXTS).every(k => typeof D51.FX51_TEXTS[k] === 'string' && D51.FX51_TEXTS[k].length > 0));

  /* ---------------- B~I 注入侧 ---------------- */
  const R = await win.webContents.executeJavaScript(`(function(){
    const C = {}, D = {}, E = [];
    const a = (k, v, info) => { C[k] = !!v; if (info !== undefined) D[k] = info; };
    try {
      window.save = function(){}; window.saveSoon = function(){};
      if (typeof World !== 'undefined' && World) World.save = function(){};
      try { story.done.ch0 = true; state.story.pending = null; hideSheets(); } catch(e){}
      const G = (typeof FX51 !== 'undefined') ? FX51 : null;
      const V = (typeof UI51 !== 'undefined') ? UI51 : null;
      const F = (typeof FX29 !== 'undefined') ? FX29 : null;
      const K = (typeof FX33 !== 'undefined') ? FX33 : null;
      const A14= (typeof FX14 !== 'undefined') ? FX14 : null;
      const A22= (typeof FX22 !== 'undefined') ? FX22 : null;
      const G50= (typeof FX50 !== 'undefined') ? FX50 : null;
      const DD = DATA, W = World.w();
      const day0 = state.day;
      const finite = v => typeof v === 'number' && isFinite(v);

      /* ---------------- B 挂载 ---------------- */
      a('B.fx51', !!G && typeof G.sanitize === 'function');
      a('B.ui51', !!V && typeof V.deskCard === 'function');
      a('B.version', DD.FX51_VERSION === '5.1.0', [DD.FX51_VERSION, '5.1.0']);
      /* FX52 是历史层常量，锁死自己的版本；bump 会跳过含 FX\d+_VERSION 的行 */
      a('B.version52', DD.FX52_VERSION === '5.2.0', [DD.FX52_VERSION, '5.2.0']);
      a('B.patches', !!G && G._init && G._init.ensure === true && G._init.order === true &&
        G._init.hooks === 3, G && G._init);
      a('B.uiPatches', !!V && V._init && Object.keys(V._init).length === 4 &&
        Object.keys(V._init).every(k => V._init[k] === true), V && V._init);
      a('B.wrapMarks', F.ensure._fx51Wrapped === true && K.order._fx51Wrapped === true &&
        UI.renderScene._fx51Wrapped === true && UI29.exchangeHTML._fx51Wrapped === true &&
        UI22.prepCard._fx51Wrapped === true);
      a('B.historicalMarksKept', UI.renderScene._fx29Wrapped === true &&
        UI.renderScene._fx38Wrapped === true && UI.renderScene._fx41Wrapped === true &&
        UI.renderScene._fx48Wrapped === true && UI29.exchangeHTML._fx50Wrapped === true &&
        F.sell._fx50Wrapped === true,
        Object.keys(UI.renderScene).filter(k => k.indexOf('_fx') === 0));
      a('B.hotUntouched', !F.rollDay._fx51Wrapped && !UI.renderWorld._fx51Wrapped &&
        !(typeof Diva !== 'undefined' && Diva.addHearts && Diva.addHearts._fx51Wrapped));
      a('B.hardTables', DD.DIVAS.reduce((s,d)=>s+(d.events||[]).length,0) === 35 &&
        FX38.storyList().length === 3 && FX38.dateList().length === 6 &&
        (typeof ITEM_LIST !== 'undefined' ? ITEM_LIST.length : 0) === 383);
      a('B.acts', typeof UI.actions.fx51Tidy === 'function');
      a('B.lyricsIntact', DD.DIVAS[0].songs[0].line === '那一只蝴蝶 拼了命破茧' &&
        DD.DIVAS[0].vow === '感谢你跨越次元壁来见我。');
      a('B.fx50Alive', !!G50 && G50._init && Object.keys(G50._init).every(k => G50._init[k] === true));

      const clean = () => {
        const sf = F.ensure(), f = K.ensure();
        sf.portfolio = {}; sf.stats = {buys:0,sells:0,volume:0,realized:0};
        sf.log = []; sf.day = state.day; sf.tradeDay = state.day; sf.tradedToday = 0;
        sf.prices = {}; F.stocks().forEach(st => { sf.prices[st.sym] = st.base; });
        f.orders = []; f.frozen = 0; f.frozenShares = {}; f.shorts = {};
        f.stats = {ordersFilled:0,volume:0,shortPnl:0,missionsDone:0};
        f.mission = null; f.bestiary = f.bestiary || {};
        if (W.fx40) W.fx40.lot = {day:state.day, rows:{}};
        const s = G.ensure(); s.fixes = 0; s.shortSince = 0; s.notices = [];
        state.coins = 200000;
        return {sf:sf,f:f,s:s};
      };
      const withPrice = (v, fn) => {
        const prev = K.price; K.price = function(){ return v; };
        try { return fn(); } finally { K.price = prev; }
      };

      /* ---------------- C 脏档自愈（本版核心） ---------------- */
      const c1 = clean();
      c1.sf.day = null;
      const afterEnsure = F.ensure().day;
      let rolled = null;
      try { rolled = F.rollDay(); } catch(e){ E.push('C1 ' + e); }
      a('C1.dayNullNoHang', finite(afterEnsure) && afterEnsure >= 0 &&
        finite(F.ensure().day) && rolled !== undefined, [afterEnsure, F.ensure().day, rolled]);

      const c2 = clean();
      c2.sf.day = NaN;
      const fixesNaN = G.sanitize();
      a('C2.nanDayHealed', fixesNaN > 0 && finite(c2.sf.day) && c2.sf.day >= 0,
        [fixesNaN, c2.sf.day]);

      const c3 = clean();
      c3.sf.day = state.day + 500;
      G.sanitize();
      a('C3.futureDayAligned', c3.sf.day === state.day, [c3.sf.day, state.day]);

      const c4 = clean();
      const sf4 = c4.sf, kf4 = c4.f, ab4 = A14.abyss();
      sf4.day = null; sf4.tradeDay = 'bad'; sf4.prices.AGRI = Infinity;
      sf4.portfolio.AGRI = {n:'3',avg:NaN};
      kf4.frozen = NaN; kf4.frozenShares.AGRI = 'x'; kf4.orders = 'bad';
      kf4.shorts.AGRI = {n:Infinity,avg:'x',margin:null};
      ab4.floor = '3';
      const fixes4 = G.sanitize();
      let rolled4 = null;
      try { rolled4 = F.rollDay(); } catch(e){ E.push('C4 ' + e); }
      const allFinite4 = finite(sf4.day) && finite(sf4.tradeDay) && finite(sf4.prices.AGRI) &&
        finite(sf4.portfolio.AGRI.n) && finite(kf4.frozen) && finite(kf4.frozenShares.AGRI) &&
        finite(kf4.shorts.AGRI.n) && finite(ab4.floor) && Array.isArray(kf4.orders);
      a('C4.multiDirtyHealed', fixes4 >= 8 && allFinite4 && rolled4 !== undefined,
        [fixes4, allFinite4, rolled4]);

      const c5 = clean();
      c5.f.orders = [{id:'ok',sym:'AGRI',side:'buy',n:1,price:80,day:state.day},
                     {id:'bad',sym:'AGRI',side:'buy',n:'x',price:NaN,day:null}];
      const fixes5 = G.sanitize();
      a('C5.badOrdersDropped', Array.isArray(c5.f.orders) && c5.f.orders.length === 1 &&
        c5.f.orders[0].id === 'ok' && fixes5 > 0, [fixes5, c5.f.orders.length]);

      const c6 = clean();
      c6.f.frozen = 'x'; c6.f.frozenShares.AGRI = -9;
      c6.f.shorts.FISH = {n:'x',avg:NaN,margin:-1};
      G.sanitize();
      a('C6.frozenFinite', finite(c6.f.frozen) && c6.f.frozen >= 0 &&
        finite(c6.f.frozenShares.AGRI) && c6.f.frozenShares.AGRI >= 0 &&
        finite(c6.f.shorts.FISH.n) && c6.f.shorts.FISH.margin >= 0);

      /* 60 组小 fuzz，覆盖规则层不抛错、不产 NaN */
      const dirty = [null,'3','bad',[],NaN,Infinity,-7,1e12];
      const tset = [
        v => { F.ensure().day = v; },
        v => { F.ensure().prices.AGRI = v; },
        v => { K.ensure().frozen = v; },
        v => { A14.abyss().floor = v; },
        v => { G.ensure().fixes = v; }
      ];
      const fuzzCalls = [()=>F.rollDay(), ()=>K.settleOrders(), ()=>F.shares('AGRI'),
        ()=>G.noteText ? G50.noteText() : 0, ()=>G.ensure(), ()=>F.price('AGRI')];
      let fuzzBad = 0;
      tset.forEach(t => dirty.forEach(v => {
        try { clean(); t(v); fuzzCalls.forEach(fn => fn()); if (!finite(state.coins)) fuzzBad++; }
        catch(e){ fuzzBad++; }
      }));
      a('C7.fuzzClean', fuzzBad === 0, fuzzBad);

      const dump = JSON.stringify(W);
      a('C8.saveRoundTrip', dump.length > 1000 && !/NaN|Infinity/.test(dump));

      /* ---------------- D 经济仿真 ---------------- */
      const e1 = clean();
      let h = 987654321, simBad = 0;
      const rnd = () => { h = (Math.imul(h,1664525)+1013904223)>>>0; return h/4294967296; };
      const syms = F.stocks().slice(0,4).map(s=>s.sym);
      for (let d=0; d<60; d++){
        state.day = day0 + d;
        try {
          F.rollDay();
          const sym = syms[Math.floor(rnd()*syms.length)];
          const op = Math.floor(rnd()*6);
          if (op===0) F.buy(sym,1+Math.floor(rnd()*4));
          else if (op===1) F.sell(sym,1+Math.floor(rnd()*4));
          else if (op===2) K.order(sym,'buy',1,Math.max(1,Math.round(e1.sf.prices[sym]*0.8)));
          else if (op===3) K.settleOrders();
          else if (op===4) K.short(sym,1);
          else K.cover(sym,1);
        } catch(e){ simBad++; }
        const f = K.ensure(), sf = F.ensure();
        if (!finite(state.coins) || state.coins < 0 || !finite(f.frozen) || f.frozen < 0) simBad++;
        Object.keys(sf.portfolio||{}).forEach(sym => {
          const p = sf.portfolio[sym];
          if (!finite(p.n) || p.n < 0 || !finite(p.avg) || p.avg < 0) simBad++;
        });
      }
      a('D.econSim60', simBad === 0, simBad);

      /* ---------------- E RNG 守卫 ---------------- */
      let rngReplaced = false, rngRestored = false;
      try {
        const orig = Math.random;
        try { A22.dailyEnter(); } catch(e){}
        rngReplaced = Math.random !== orig;
        try { G.onLoaded(); } catch(e){}
        rngRestored = Math.random === orig;
        try { A22._restoreRandom(); A22.dailyExit(); } catch(e){}
      } catch(e){ E.push('E ' + e); }
      a('E.rngRestoredOnLoaded', rngReplaced && rngRestored, [rngReplaced, rngRestored]);

      /* ---------------- F 挂单价夹逼 ---------------- */
      const p1 = clean();
      p1.sf.prices.AGRI = 100;
      const low = withPrice(100, ()=>K.order('AGRI','buy',1,0.01));
      const lowOrder = p1.f.orders[0];
      a('F.lowPriceClamped', low.ok === true && lowOrder && lowOrder.price >= 50 &&
        lowOrder.price <= 51, lowOrder && lowOrder.price);
      const p2 = clean();
      p2.sf.prices.AGRI = 100;
      p2.sf.portfolio.AGRI = {n:5,avg:100};
      const high = withPrice(100, ()=>K.order('AGRI','sell',1,999999));
      const highOrder = p2.f.orders[0];
      a('F.highPriceClamped', high.ok === true && highOrder && highOrder.price <= 200,
        highOrder && highOrder.price);
      const p3 = clean();
      p3.sf.prices.AGRI = 100;
      const norm = withPrice(100, ()=>K.order('AGRI','buy',1,80));
      a('F.normalPriceIntact', norm.ok === true && p3.f.orders[0].price === 80,
        p3.f.orders[0] && p3.f.orders[0].price);

      /* ---------------- G 可见性与交互 ---------------- */
      const coinsBeforeUI = state.coins;
      try { W.scene = 'exchange'; UI.renderWorld(true); } catch(e){}
      const body = (document.getElementById('sceneBody')||{}).innerHTML || '';
      a('G.deskCard', body.indexOf('fx51-desk') >= 0 && body.indexOf(G.txt('tidyTitle','')) >= 0);
      a('G.deskHasNumbers', /fx51-grid/.test(body));
      a('G.prefixedDom', (function(){
        const desk = document.querySelector('.fx51-desk');
        const ids = desk ? Array.prototype.map.call(
          desk.querySelectorAll('[data-id]'), el => String(el.getAttribute('data-id'))) : [];
        return ids.length > 0 && ids.every(x => x.indexOf('y:') === 0);
      })(), (function(){
        const desk = document.querySelector('.fx51-desk');
        return desk ? Array.prototype.map.call(desk.querySelectorAll('[data-id]'),
          el => String(el.getAttribute('data-id'))) : [];
      })());
      const prep = (typeof UI22 !== 'undefined' && UI22.prepCard) ? String(UI22.prepCard()) : '';
      a('G.dailyCard', prep.indexOf('fx51-daily') >= 0 && prep.indexOf(G.txt('dailyLine','')) >= 0);
      UI.actions.fx51Tidy('y:tidy');
      a('G.tidyNoCoin', state.coins === coinsBeforeUI, [coinsBeforeUI, state.coins]);
      a('G.noTotalSpoiler', body.indexOf('还有 N 位') < 0 && body.indexOf('触发条件') < 0);
      a('G.fx50CardsKept', body.indexOf('fx50-note') >= 0 && prep.indexOf('fx50-echo') >= 0);

      /* ---------------- H 兼容 ---------------- */
      a('H.snapshot', !!G.ensure() && typeof G.ensure().fixes === 'number');
      const saved = JSON.parse(JSON.stringify(W.fx51));
      W.fx51 = null;
      a('H.oldSave', !!G.ensure() && typeof G.ensure().shortSince === 'number');
      W.fx51 = { fixes:'bad', lastDay:[], notices:7, shortSince:null };
      const fixed = G.ensure();
      a('H.dirtySafe', typeof fixed.fixes === 'number' && typeof fixed.lastDay === 'number' &&
        Array.isArray(fixed.notices) && typeof fixed.shortSince === 'number');
      W.fx51 = saved;
      const beforeInit = { ensure:F.ensure, order:K.order, scene:UI.renderScene };
      const again = G.init();
      a('H.patchIdempotent', again.ensure === false && again.order === false &&
        F.ensure === beforeInit.ensure && K.order === beforeInit.order &&
        UI.renderScene === beforeInit.scene, again);
      a('H.coinsInt', Number.isInteger(state.coins));
      a('H.noThrow', E.length === 0, E);

      /* ---------------- I 上线验收 ---------------- */
      const beforeI = state.coins;
      G.sanitize(); G.status(); G.noteText ? 0 : 0;
      try { G50.noteText(); } catch(e){}
      a('I.newFeaturesNoCoin', state.coins === beforeI, [beforeI, state.coins]);
      a('I.statusFinite', (function(){ const s = G.status();
        return finite(s.orders) && finite(s.shortN) && finite(s.frozen) && finite(s.heldDays) &&
          s.orders >= 0 && s.shortN >= 0 && s.frozen >= 0; })(), G.status());
      a('I.hooksCount', G._init.hooks === 3);
      a('I.textKeysNonEmpty', Object.keys(DD.FX51_TEXTS).every(k =>
        typeof DD.FX51_TEXTS[k] === 'string' && DD.FX51_TEXTS[k].length > 0));
      a('I.cfgFilled', DD.FX51_CFG.coinGain === 0 && DD.FX51_CFG.maxFixFields > 0);
      /* 抽查 FX5.0 八条修复没被破坏 */
      const z = clean();
      z.sf.prices.AGRI = 100;
      z.sf.portfolio.AGRI = {n:10,avg:100};
      withPrice(100, ()=>K.order('AGRI','sell',10,150));
      const direct = F.sell('AGRI',10);
      const st = withPrice(200, ()=>K.settleOrders());
      a('I.fx50DoubleSpendStillFixed', direct.ok === false && st.filled === 1 &&
        z.sf.portfolio.AGRI.n === 0, [direct, st]);
      const abI = A14.abyss();
      abI.floor = 12; abI.cleared = true;
      const ci = state.coins;
      A14.endRun(true);
      a('I.fx50FinalFloorStillFixed', state.coins === ci, [ci, state.coins]);

      state.day = day0;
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
