/* =========================================================
   _fx50_repro.js —— FX5.0 静态审查疑点的最小复现（只跑不改）
   隔离 partition repro50 + 假档，window.save 系列置 no-op。
   每条独立 try/catch，一处失败不中断其余。
   用法：env -u NODE_OPTIONS -u ELECTRON_RUN_AS_NODE ./node_modules/.bin/electron test/_fx50_repro.js
   ========================================================= */
'use strict';
const { app, BrowserWindow } = require('electron');
const path = require('path');
const wait = ms => new Promise(r => setTimeout(r, ms));

app.whenReady().then(async () => {
  const win = new BrowserWindow({
    width: 480, height: 720, show: false,
    webPreferences: { contextIsolation: false, nodeIntegration: false, partition: 'repro50' }
  });
  const errors = [];
  win.webContents.on('console-message', (e, lvl, msg) => {
    if (lvl >= 2 && !/Security Warning|deprecated|Electron Security|Autofill|GPU state|ERR_FILE_NOT_FOUND|Failed to load resource|net::ERR|portraits\//i.test(String(msg)))
      errors.push(String(msg).slice(0, 200));
  });
  try { await win.webContents.session.clearStorageData({ storages: ['localstorage'] }); } catch (e) {}
  await win.loadFile(path.join(__dirname, '..', 'index.html'));
  await wait(2600);

  const R = await win.webContents.executeJavaScript(`(function(){
    const out = {}, thrown = [];
    const seg = (k, fn) => { try { out[k] = fn(); } catch(e){ out[k] = {ERR:String(e && e.stack || e).slice(0,400)}; } };
    try {
      window.save = function(){}; window.saveSoon = function(){};
      if (typeof World !== 'undefined' && World) World.save = function(){};
    } catch(e){ thrown.push('save-guard '+e); }

    const G = (n) => (typeof window[n] !== 'undefined') ? window[n] : null;
    const F   = (typeof FX29 !== 'undefined') ? FX29 : null;
    const F33 = (typeof FX33 !== 'undefined') ? FX33 : null;
    const F40 = (typeof FX40 !== 'undefined') ? FX40 : null;
    const A14 = (typeof FX14 !== 'undefined') ? FX14 : null;
    const A18 = (typeof FX18 !== 'undefined') ? FX18 : null;
    const A22 = (typeof FX22 !== 'undefined') ? FX22 : null;
    const W   = (typeof World !== 'undefined' && World && World.w) ? World.w() : null;
    out._modules = { FX29:!!F, FX33:!!F33, FX40:!!F40, FX14:!!A14, FX18:!!A18, FX22:!!A22, world:!!W };
    const G50 = (typeof FX50 !== 'undefined') ? FX50 : null;
    out.R0_patches = G50 ? G50._init : null;
    if (!F || !F33 || !A14 || !W){ out._abort = 'module missing'; return {out:out, thrown:thrown}; }

    /* 只重置被测字段，不动别的存档；行情日对齐避免惰性滚动 */
    const clean = () => {
      const sf = F.ensure(), f = F33.ensure();
      sf.portfolio = {}; sf.stats = {buys:0,sells:0,volume:0,realized:0};
      sf.log = []; sf.day = state.day; sf.tradeDay = state.day; sf.tradedToday = 0;
      f.orders = []; f.frozen = 0; f.frozenShares = {}; f.shorts = {};
      f.stats = {ordersFilled:0,volume:0,shortPnl:0};
      f.bestiary = f.bestiary || {};
      f.bestiary.runs = 0; f.bestiary.clears = 0; f.bestiary.crystals = 0;
      f.crystals = 0;
      if (W.fx40) W.fx40.lot = {day:state.day, rows:{}};
      state.coins = 200000;
      return {sf:sf, f:f};
    };
    const withPrice = (v, fn) => {
      const prev = F33.price;
      F33.price = function(){ return v; };
      try { return fn(); } finally { F33.price = prev; }
    };

    /* R1 挂卖单不占持仓 → 同一批股票能收两次钱 */
    seg('R1_sellOrderDoubleSpend', () => {
      const c = clean();
      c.sf.prices = c.sf.prices || {}; c.sf.prices['AGRI'] = 100;
      c.sf.portfolio['AGRI'] = { n:10, avg:100 };
      const sharesBefore = F.shares('AGRI');
      const ord = withPrice(100, () => F33.order('AGRI','sell',10,150));
      const frozenAfterOrder = c.f.frozenShares['AGRI'];
      const sharesAfterOrder = F.shares('AGRI');
      const c0 = state.coins;
      const sell = F.sell('AGRI',10);
      const c1 = state.coins;
      const st = withPrice(200, () => F33.settleOrders());
      const c2 = state.coins;
      return { order:ord, sharesBefore:sharesBefore, frozenAfterOrder:frozenAfterOrder, sharesAfterOrder:sharesAfterOrder,
        directSell:sell, directGain:c1-c0, settle:st, orderGain:c2-c1,
        totalGain:c2-c0, posAfter:c.sf.portfolio['AGRI'], frozenSharesAfter:c.f.frozenShares['AGRI'] };
    });

    /* R2 挂单成交不记交割批次 → 当日卖出不回收价差 */
    seg('R2_orderBypassSettlement', () => {
      const c = clean();
      c.sf.prices = c.sf.prices || {}; c.sf.prices['AGRI'] = 100;
      const ord = withPrice(100, () => F33.order('AGRI','buy',10,80));
      const st = withPrice(80, () => F33.settleOrders());
      const lotRows = (W.fx40 && W.fx40.lot && W.fx40.lot.rows) ? W.fx40.lot.rows : {};
      return { order:ord, settle:st, posAfter:c.sf.portfolio['AGRI'],
        lotKeyCount:Object.keys(lotRows).length, lotSnapshot:JSON.stringify(lotRows).slice(0,200) };
    });

    /* R3 买单成交计数被加两次 */
    seg('R3_ordersFilledDouble', () => {
      const c = clean();
      c.sf.prices = c.sf.prices || {}; c.sf.prices['AGRI'] = 100;
      c.f.stats.ordersFilled = 0;
      withPrice(100, () => F33.order('AGRI','buy',1,80));
      const st = withPrice(80, () => F33.settleOrders());
      return { settle:st, ordersFilled:c.f.stats.ordersFilled, expected:1 };
    });

    /* R4 做空强平后保证金既不回钱包也从 frozen 消失 */
    seg('R4_shortMarginBlackhole', () => {
      const c = clean();
      const sh = withPrice(100, () => F33.short('AGRI',10));
      const c1 = state.coins, fr1 = c.f.frozen, margin = (c.f.shorts['AGRI']||{}).margin;
      const call = withPrice(200, () => F33.checkShortCall());
      const c2 = state.coins, fr2 = c.f.frozen;
      return { short:sh, margin:margin, coinsAfterShort:c1, frozenAfterShort:fr1,
        call:call, coinsAfterCall:c2, frozenAfterCall:fr2,
        coinsDelta:c2-c1, frozenDelta:fr2-fr1 };
    });

    /* R5 第 12 层通关后没有终态，重复结算照样发钱 */
    seg('R5_abyssFloor12Repeat', () => {
      const a = A14.abyss();
      a.floor = 12; a.cleared = false; a.inBattle = false; a.best = 12;
      state.coins = 200000;
      const c0 = state.coins;
      const r1 = A14.endRun(true);
      const c1 = state.coins;
      const r2 = A14.endRun(true);
      const c2 = state.coins;
      return { r1:r1, r2:r2, floorAfter:a.floor, cleared:a.cleared,
        gain1:c1-c0, gain2:c2-c1, totalGain:c2-c0 };
    });

    /* R6 脏档字符串让层数直接跳到 12 */
    seg('R6_dirtyFloorString', () => {
      const a = A14.abyss();
      a.floor = '3'; a.runs = '5'; a.cleared = false;
      const r = A14.endRun(true);
      return { endRun:r, floor:a.floor, runs:a.runs, typeofFloor:typeof a.floor };
    });

    /* R7 finishHook 没有持久幂等键，连调两次重复计数 */
    seg('R7_finishHookNoIdempotency', () => {
      const c = clean();
      const b0 = { runs:c.f.bestiary.runs, crystals:c.f.crystals };
      let h1 = null, h2 = null;
      try { h1 = A22.finishHook(true); } catch(e){ h1 = String(e); }
      const b1 = { runs:c.f.bestiary.runs, crystals:c.f.crystals };
      try { h2 = A22.finishHook(true); } catch(e){ h2 = String(e); }
      const b2 = { runs:c.f.bestiary.runs, crystals:c.f.crystals };
      return { h1:h1, h2:h2, b0:b0, b1:b1, b2:b2,
        runsDelta:b2.runs-b0.runs, crystalsDelta:b2.crystals-b0.crystals };
    });

    /* R8 DEEP 股票读不到深渊层数，产业联动退化 */
    seg('R8_deepIndustryDead', () => {
      const a = A14.abyss(), r = (A18 && A18.run) ? A18.run() : {};
      r.deep = 9; r.wins = 0;
      const ind = F.industry ? F.industry('DEEP') : null;
      return { fx14Deep:a.deep, fx18Deep:r.deep, industryDEEP:ind,
        note:'wins=0 时 industry 应只由 deep 决定' };
    });

    /* R9 每日深渊固定种子的 RNG 接管状态（只读，不触发） */
    seg('R9_rngState', () => ({ hasRng:!!(A22 && A22._rng), mathRandomName:(Math.random.name||'') }));

    out._thrown = thrown;
    return { out:out, thrown:thrown };
  })()`, true);

  console.log('REPRO50 ' + JSON.stringify(R.out, null, 2));
  console.log('THROWN ' + JSON.stringify(R.thrown));
  console.log('CONSOLE_ERRORS ' + JSON.stringify(errors.slice(0, 6)));
  await win.destroy();
  app.exit(0);
});
