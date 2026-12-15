/* =========================================================
   _diag41.js —— FX4.0 全系统实机体检（隔离 partition，只读用户盘）
   把「渲染会不会炸 / 金币会不会变脏 / 状态机会不会走飞 /
   导入存档后扩展层还在不在」变成可复现事实。
   用法：env -u NODE_OPTIONS -u ELECTRON_RUN_AS_NODE electron test/_diag41.js
   ========================================================= */
'use strict';
const { app, BrowserWindow } = require('electron');
const path = require('path');
const wait = ms => new Promise(r => setTimeout(r, ms));

app.whenReady().then(async () => {
  const win = new BrowserWindow({
    width: 480, height: 720, show: false,
    webPreferences: { contextIsolation: false, nodeIntegration: false, partition: 'diag41' }
  });
  const errs = [];
  win.webContents.on('console-message', (e, lvl, msg) => {
    const m = String(msg);
    if (lvl >= 2 && !/Security Warning|deprecated|Electron Security|Autofill|GPU state|ERR_FILE_NOT_FOUND|Failed to load resource|net::ERR|portraits\//i.test(m))
      errs.push(m.slice(0, 240));
  });
  try { await win.webContents.session.clearStorageData({ storages: ['localstorage'] }); } catch (e) {}
  await win.loadFile(path.join(__dirname, '..', 'index.html'));
  await wait(2400);

  const r = await win.webContents.executeJavaScript(`(function(){
    const bugs = [], info = {};
    const bug = (id, cond, extra) => { if (cond) bugs.push({ id:id, extra:extra }); };
    const has = o => typeof o !== 'undefined' && o !== null;
    const F = has(FX29) ? FX29 : null;
    const L = has(FX31) ? FX31 : null;
    const A = has(FX18) ? FX18 : null;
    const S = has(FX39) ? FX39 : null;
    const B = has(FX41) ? FX41 : null;
    const saveCoins = state.coins, saveDay = state.day, saveScene = World.w().scene;
    try { story.done.ch0 = true; story.pending = null; hideSheets(); } catch(e){}
    /* ========== 1 全场景渲染扫描 ========== */
    const sceneIds = (DATA.SCENES || []).map(s => s.id).concat(['exchange','netcafe','tavern']);
    const renderThrows = [], dupIds = [], dirtyCoins = [];
    const seenActs = {};
    sceneIds.forEach(id => {
      try {
        World.w().scene = id;
        UI.renderWorld(true);
        Array.prototype.forEach.call(document.querySelectorAll('[data-act]'), b => {
          const k = b.getAttribute('data-act'); if (k) seenActs[k] = 1;
        });
        const ids = {};
        Array.prototype.forEach.call(document.querySelectorAll('[id]'), el => {
          const k = el.id;
          if (ids[k] && k.indexOf('fx') === 0) dupIds.push(id + ':' + k);
          ids[k] = 1;
        });
        if (!isFinite(Number(state.coins))) dirtyCoins.push(id);
      } catch(e){ renderThrows.push({ scene:id, err:String(e) }); }
    });
    info.scenes = { count:sceneIds.length, throws:renderThrows, dupIds:dupIds.slice(0,8),
      dirtyCoins:dirtyCoins, actKinds:Object.keys(seenActs).length };
    bug('RENDER.sceneThrows', renderThrows.length > 0, renderThrows.slice(0,6));
    bug('RENDER.duplicateFxIds', dupIds.length > 0, dupIds.slice(0,6));
    bug('COINS.dirtyAfterRender', dirtyCoins.length > 0, dirtyCoins);
    World.w().scene = saveScene;
    /* ========== 2 死按钮（只记录，权威结论看 _actcheck.js） ========== */
    const missing = Object.keys(seenActs).filter(k => typeof UI.actions[k] !== 'function');
    info.unregisteredActs = missing.length;
    info.unregisteredSample = missing.slice(0, 10);
    /* ========== 3 钱包 / 导入存档边界 ========== */
    try {
      const snap = JSON.parse(JSON.stringify(state));
      state.coins = NaN; state.coins = Infinity; state.coins = 'oops';
      bug('WALLET.dirtyAccepted', !Number.isInteger(state.coins), state.coins);
      state.coins = 4321.6;
      bug('WALLET.fractionAccepted', state.coins !== 4322, state.coins);
      const json = JSON.stringify(state);
      bug('WALLET.privateLeaked', json.indexOf('__fx40') >= 0);
      bug('WALLET.noCoinsKey', json.indexOf('"coins":') < 0);
      /* 真走一遍导入：core.js 会整体替换 state */
      const before = state.coins;
      applyImport(JSON.stringify({ data: snap }));
      const okWallet = state.__fx40Wallet === true;
      const okBar = !!World.w().fx41 && Array.isArray(FX41.roll()) && FX41.roll().length === 3;
      const okInt = Number.isInteger(state.coins);
      info.import = { wallet:okWallet, bar:okBar, int:okInt, coins:state.coins };
      bug('IMPORT.walletLost', !okWallet, info.import);
      bug('IMPORT.barLost', !okBar, info.import);
      bug('IMPORT.coinsDirty', !okInt, info.import);
      state.coins = NaN;
      bug('IMPORT.walletDeadAfter', !Number.isInteger(state.coins), state.coins);
      state.coins = before;
    } catch(e){ bug('IMPORT.throws', true, String(e)); }
    Hooks.fire('stateReset', { import:true });
    bug('IMPORT.hookLostWallet', state.__fx40Wallet !== true);
    /* ========== 4 股票 ========== */
    if (F && L){
      try {
        const f = F.ensure();
        const shock = L.shockOf(state.day);
        const p1 = L.priceAt('AGRI', 17, shock), p2 = L.priceAt('AGRI', 17, shock);
        bug('STOCK.priceUnstable', p1 !== p2 || !isFinite(p1), [p1,p2]);
        bug('STOCK.priceNonPositive', !(p1 > 0), p1);
        /* 极端天数不炸 */
        const d0 = state.day;
        [0, -3, 99999].forEach(d => {
          state.day = d;
          try {
            const q = L.priceAt('PET', 3, L.shockOf(d));
            bug('STOCK.extremeDayNaN.' + d, !isFinite(q), q);
          } catch(e){ bug('STOCK.extremeDayThrows.' + d, true, String(e)); }
        });
        state.day = d0;
        /* 极端天数会顺手把行情日也推到前面，拉回来再继续，
           否则后面的 price() 每查一次都要跑一遍跨天结算 */
        if (B && typeof B.syncMarketDay === 'function') B.syncMarketDay();
        /* 当日低买高卖不该白拿钱 */
        const bars = (DATA.FX31_TUNE || {}).bars || 80;
        let best = null;
        (F.stocks() || []).forEach(st => {
          const ps = [], sh = L.shockOf(state.day);
          for (let b = 0; b < bars; b++) ps.push(L.priceAt(st.sym, b, sh));
          for (let i = 0; i < bars; i++) for (let j = i + 1; j < bars; j++){
            const g = (ps[j] - ps[i]) / Math.max(1, ps[i]);
            if (!best || g > best.g) best = { sym:st.sym, i:i, j:j, g:g };
          }
        });
        state.coins = 100000;
        f.tradeDay = state.day; f.tradedToday = 0; f.portfolio = {};
        FX40.lot().day = 0; FX40.lot().rows = {};
        L.setBucket(best.i);
        const br = F.buy(best.sym, 20);
        L.setBucket(best.j); f.tradedToday = 0;
        const sr = F.sell(best.sym, 20);
        const net = (Number(sr && sr.gain) || 0) - (Number(br && br.cost) || 0);
        info.arb = { sym:best.sym, gain:best.g, net:net, sameDay:sr && sr.sameDay };
        bug('STOCK.intradayArbitrage', net > 20, info.arb);
        bug('STOCK.settleNotMarked', !(sr && sr.sameDay), sr);
        L.setBucket(0);
        /* 股息只落整数金币 */
        state.coins = 1000; f.portfolio = { PET:{ n:7, avg:50 } }; f.divDay = -1;
        try { L.settleDividend({ PET:50 }, { PET:7 }); } catch(e){}
        bug('STOCK.fractionalDividend', !Number.isInteger(state.coins), state.coins);
        f.portfolio = {};
      } catch(e){ bug('STOCK.throws', true, String(e)); }
    }
    /* ========== 5 深渊 ========== */
    if (A){
      try {
        A.beginRun();
        const r0 = A.run();
        info.abyss = { startStep:r0.step, hp:r0.hp };
        let bad = 0, threw = 0;
        for (let i = 0; i < 30; i++){
          try { A.pick(0); } catch(e){ threw++; }
          const rr = A.run();
          if (!rr || !isFinite(Number(rr.hp)) || Number(rr.hp) < 0) bad++;
        }
        bug('ABYSS.illegalHp', bad > 0, bad);
        bug('ABYSS.pickThrows', threw > 0, threw);
        if (has(FX21) && typeof FX21.routeOptions === 'function'){
          const opts = FX21.routeOptions();
          bug('ABYSS.routesNot3', !Array.isArray(opts) || opts.length !== 3, opts && opts.length);
        }
        if (has(FX33) && typeof FX33.crystals === 'function'){
          const c0 = FX33.crystals();
          A.finishRun('lose');
          const dc = FX33.crystals() - c0;
          info.abyss.crystalDelta = dc;
          bug('ABYSS.crystalMint', dc < 0 || dc > 20, dc);
        }
        if (typeof A.restartRun === 'function'){
          A.restartRun();
          const rr = A.run();
          bug('ABYSS.restartDirty', !!(rr && rr.seen && rr.seen.length), rr && rr.seen && rr.seen.length);
        }
      } catch(e){ bug('ABYSS.throws', true, String(e)); }
    }
    /* ========== 6 七海 / 网吧 ========== */
    if (S && has(UI38)){
      try {
        const ev = (S.eventList() || []).length, life = (S.lifeList() || []).length,
              ann = (S.annivList() || []).length;
        info.nanami = { ev:ev, life:life, ann:ann };
        bug('STORY.emptyPool', ev === 0 || life === 0 || ann === 0, info.nanami);
        const html = UI38.netcafeHTML();
        bug('STORY.netcafeEmpty', typeof html !== 'string' || html.length < 100, html && html.length);
        bug('STORY.netcafeLostFx40', html.indexOf('fx40-cafe') < 0, html && html.length);
        if (has(FX38) && typeof FX38.eggScript === 'function'){
          const beats = FX38.eggScript() || [];
          bug('STORY.eggEmpty', beats.length === 0, beats.length);
          bug('STORY.eggNoSpeaker', beats.some(b => b && b.t === 'q' && !b.w), beats.length);
        }
      } catch(e){ bug('STORY.throws', true, String(e)); }
    }
    /* ========== 7 赌场筹码账本 ========== */
    if (has(Casino)){
      try {
        const c = World.w().casino;
        const oldChips = c.chips, oldBought = c.boughtToday;
        state.coins = 5000;
        c.boughtToday = 0; c.day = Season.today().key;
        Casino.buyChips(5);
        const got = c.chips - oldChips;
        info.casino = { chips:got, coins:state.coins, price:(DATA.CASINO||{}).chipPrice };
        bug('CASINO.chipsNotCredited', got !== 5, info.casino);
        bug('CASINO.coinsNotCharged', state.coins !== 5000 - 5 * (DATA.CASINO||{}).chipPrice, info.casino);
        bug('CASINO.fractionCoins', !Number.isInteger(state.coins), state.coins);
        c.chips = oldChips; c.boughtToday = oldBought;
      } catch(e){ bug('CASINO.throws', true, String(e)); }
    }
    /* ========== 8 酒馆：多轮递酒不刷钱、不炸 ========== */
    if (B && has(UI41)){
      try {
        const f = B.ensure();
        f.day = 0; f.guests = []; f.served = {}; f.told = {}; f.heard = [];
        f.earned = 0; f.earnedDay = state.day; f.last = {};
        state.coins = 1000;
        let total = 0, badCoin = 0, thrown = 0;
        for (let day = 1; day <= 12; day++){
          state.day = 300 + day;
          f.day = 0; f.guests = []; f.served = {}; f.earned = 0; f.earnedDay = state.day;
          B.roll();
          (B.guests() || []).forEach(g => {
            const w = B.byId(g.id).want;
            B.clearMix();
            B.setMix('base', w.base); B.setMix('mixer', w.mixer); B.setMix('method', w.method);
            try {
              const rr = B.serve(g.id);
              if (rr && rr.ok) total += rr.net;
            } catch(e){ thrown++; }
            if (!Number.isInteger(state.coins)) badCoin++;
          });
        }
        info.bar = { serves:total, coins:state.coins, badCoin:badCoin, thrown:thrown,
          heard:B.notebook().length, cap:B.cfg('netDailyCap',60) };
        bug('BAR.serveThrows', thrown > 0, thrown);
        bug('BAR.fractionCoins', badCoin > 0, badCoin);
        bug('BAR.dailyCapBypassed', total > 12 * B.cfg('netDailyCap', 60), info.bar);
        bug('BAR.coinsNegative', state.coins < 0, state.coins);
        state.day = saveDay;
        f.day = 0; f.guests = []; f.served = {}; f.earned = 0; f.earnedDay = state.day;
        f.told = {}; f.heard = []; f.last = {};
        B.clearMix();
        const h = UI41.tavernHTML();
        bug('BAR.htmlEmpty', typeof h !== 'string' || h.length < 200, h && h.length);
        bug('BAR.htmlNaN', h.indexOf('NaN') >= 0 || h.indexOf('undefined') >= 0,
          h && h.slice(0, 160));
      } catch(e){ bug('BAR.throws', true, String(e)); }
    }
    /* ========== 9 序列化 / 全局不变量 ========== */
    try {
      const j = JSON.stringify(state);
      bug('STATE.notSerializable', typeof j !== 'string' || j.length < 200);
      bug('STATE.privateLeaked', j.indexOf('__fx40') >= 0);
      bug('STATE.fx41Missing', j.indexOf('"fx41"') < 0);
      bug('BASE.scenesGrew', (DATA.SCENES||[]).length !== 25, (DATA.SCENES||[]).length);
      bug('BASE.npcsGrew', (DATA.NPCS||[]).length !== 20, (DATA.NPCS||[]).length);
      bug('BASE.mapsGrew', (DATA.MAPS||[]).length !== 9, (DATA.MAPS||[]).length);
      bug('BASE.stocksGrew', (DATA.FX29_STOCKS||[]).length !== 8);
      bug('BASE.walletLost', state.__fx40Wallet !== true);
      bug('BASE.markLost', !(UI.renderScene._fx29Wrapped && UI.renderScene._fx41Wrapped));
    } catch(e){ bug('STATE.throws', true, String(e)); }

    try { state.coins = saveCoins; state.day = saveDay; World.w().scene = saveScene; } catch(e){}
    return { bugs:bugs, info:info };
  })()`);

  console.log('DIAG41_RESULT=' + JSON.stringify({ bugs: r.bugs, info: r.info, consoleErrors: errs.slice(0, 10) }, null, 2));
  console.log('DIAG41_SUMMARY bugs=' + r.bugs.length + ' consoleErrors=' + errs.length);
  win.destroy();
  app.quit();
}).catch(e => { console.error('DIAG41_FATAL', e); app.quit(); });
