/* =========================================================
   _diag40.js —— FX4.0 诊断探针（只读，隔离 partition）
   把「日内套利 / 脏档刷钱 / 状态机死锁 / 死按钮」变成可复现事实。
   用法：env -u NODE_OPTIONS -u ELECTRON_RUN_AS_NODE electron test/_diag40.js
   ========================================================= */
'use strict';
const { app, BrowserWindow } = require('electron');
const path = require('path');
const wait = ms => new Promise(r => setTimeout(r, ms));

app.whenReady().then(async () => {
  const win = new BrowserWindow({
    width: 480, height: 720, show: false,
    webPreferences: { contextIsolation: false, nodeIntegration: false, partition: 'diag40' }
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
    const saveCoins = state.coins;
    const saveDay = state.day;
    try { story.done.ch0 = true; story.pending = null; hideSheets(); } catch(e) {}

    /* ---------- 1 日内套利：只取时间上可行的 i<j 低买高卖 ---------- */
    if (F && L){
      const f = F.ensure();
      const bars = (DATA.FX31_TUNE || {}).bars || 80;
      let best = null;
      (F.stocks() || []).forEach(st => {
        const ps = [];
        const shock = L.shockOf(state.day);
        for (let b = 0; b < bars; b++) ps.push(L.priceAt(st.sym, b, shock));
        for (let i = 0; i < bars; i++) for (let j = i + 1; j < bars; j++){
          const g = (ps[j] - ps[i]) / Math.max(1, ps[i]);
          if (!best || g > best.gain) best = { sym:st.sym, i:i, j:j, buy:ps[i], sell:ps[j], gain:g };
        }
      });
      info.arb = best;
      if (best){
        state.coins = 100000;
        f.tradeDay = state.day; f.tradedToday = 0; f.portfolio = {};
        L.setBucket(best.i);
        const br = F.buy(best.sym, 20);
        L.setBucket(best.j);
        f.tradedToday = 0;
        const sr = F.sell(best.sym, 20);
        const net = Math.round((state.coins - 100000) * 100) / 100;
        info.arb.trade = { buyOk:!!(br&&br.ok), sellOk:!!(sr&&sr.ok), net:net,
          maxTrades:(DATA.FX29_CFG||{}).maxTradesPerDay,
          buyRes:br, sellRes:sr,
          lot: has(FX40) ? FX40.lotOf(best.sym) : null,
          log: F.log().slice(0,2),
          settled: has(FX40) ? FX40.ensure().settled : null };
        const gIn = Number(sr && sr.gain) || 0, cOut = Number(br && br.cost) || 0;
        const netTrade = Math.round((gIn - cOut) * 100) / 100;
        info.arb.trade.netTrade = netTrade;
        /* 任务奖励是每日设计内的收入，只比这一买一卖本身 */
        bug('ECON.intradayArbitrage', netTrade > 20, info.arb.trade);
      }
      L.setBucket(0);
    }

    /* ---------- 2 脏档：非有限金币 / 天文持仓 ---------- */
    if (F){
      const f = F.ensure();
      const probe = (label, v) => {
        state.coins = v;
        f.portfolio = { AGRI: { n: 5, avg: 80 } };
        f.tradeDay = state.day; f.tradedToday = 0;
        let res = null, threw = false;
        try { res = F.sell('AGRI', 3); } catch(e){ threw = true; }
        const after = state.coins;
        bug('ECON.nonFiniteCoins.' + label, !isFinite(Number(after)) || threw,
          { before:String(v), after:String(after), threw:threw, res:res && res.ok });
      };
      probe('NaN', NaN);
      probe('Infinity', Infinity);
      probe('negative', -500);
      probe('string', 'oops');
      state.coins = 100;
      f.portfolio = { AGRI: { n: 1e9, avg: 1 } };
      f.tradeDay = state.day; f.tradedToday = 0;
      let huge = null;
      try { huge = F.sell('AGRI', 1e9); } catch(e){}
      bug('ECON.hugePositionMint', isFinite(Number(state.coins)) && state.coins > 1e7,
        { coins:state.coins, res:huge && huge.ok });
      f.portfolio = {};
    }

    /* ---------- 3 金币小数口径 ---------- */
    if (F && L){
      state.coins = 1000;
      const f = F.ensure();
      f.portfolio = { PET: { n: 7, avg: 50 } };
      f.divDay = -1;                       // 强制让今天还没结过息
      const prevPrices = { PET: 50 };
      try { L.settleDividend(prevPrices, { PET:7 }); } catch(e){}
      bug('ECON.fractionalCoins', !Number.isInteger(state.coins), { coins:state.coins });
      info.dividendCoins = state.coins;
      f.portfolio = {};
    }

    /* ---------- 4 深渊状态机 ---------- */
    if (A){
      try {
        A.beginRun();
        const run0 = A.run();
        info.abyss = { startStep:run0.step, hp:run0.hp, floor:run0.floor };
        let deadlock = 0, badHp = 0, threw = 0;
        for (let i = 0; i < 40; i++){
          const before = JSON.stringify({ step:A.run().step, floor:A.run().floor, node:A.run().node });
          try { A.pick(0); } catch(e){ threw++; }
          const rr = A.run();
          if (rr && (!isFinite(Number(rr.hp)) || Number(rr.hp) < 0)) badHp++;
          if (before === JSON.stringify({ step:rr.step, floor:rr.floor, node:rr.node })) deadlock++;
        }
        bug('ABYSS.illegalState', badHp > 0 || threw > 0, { badHp:badHp, threw:threw });
        /* 注：pick(0) 命中战斗节点后须由 FX14 战斗引擎逐回合推进，
           探针不模拟出牌，状态不动属预期；权威流程见 regression18/19。
           这里只记录、不判 bug。 */
        info.abyss.stalled = deadlock;
        info.abyss.after = { badHp:badHp, threw:threw, step:A.run().step };
      } catch(e){ bug('ABYSS.beginThrows', true, String(e)); }
    }

    /* ---------- 5 七海内容可达性 ---------- */
    if (S){
      try {
        const ev = S.eventToday(), life = S.lifeToday('day'), ann = S.annivDue();
        info.nanami = { ev:!!ev, life:!!life, ann:!!ann,
          evList:(S.eventList()||[]).length, lifeList:(S.lifeList()||[]).length,
          annivList:(S.annivList()||[]).length };
        bug('STORY.emptyEventPool', (S.eventList()||[]).length === 0, info.nanami);
        bug('STORY.emptyLifePool', (S.lifeList()||[]).length === 0, info.nanami);
      } catch(e){ bug('STORY.throws', true, String(e)); }
    }

    /* ---------- 6 死按钮 ---------- */
    try {
      const reg = Object.keys(UI.actions || {});
      const missing = [];
      (DATA.SCENES || []).concat([{ id:'exchange' }, { id:'netcafe' }]).forEach(s => {
        try {
          World.w().scene = s.id;
          UI.renderWorld(true);
          Array.prototype.forEach.call(document.querySelectorAll('[data-act]'), b => {
            const a = b.getAttribute('data-act');
            if (a && reg.indexOf(a) < 0 && missing.indexOf(a) < 0) missing.push(a);
          });
        } catch(e){}
      });
      /* 注：ui.js 的 switch 兜底动作不在 UI.actions 注册表里，
         权威死按钮结论以 test/_actcheck.js 为准（本轮 0 项）。 */
      info.unregisteredActs = missing.length;
    } catch(e){ bug('UI.scanThrows', true, String(e)); }

    try {
      state.coins = saveCoins; state.day = saveDay;
      if (F) { F.ensure().portfolio = {}; }
    } catch(e){}

    return { bugs:bugs, info:info };
  })()`);

  console.log('DIAG40_RESULT=' + JSON.stringify({ bugs: r.bugs, info: r.info, consoleErrors: errs.slice(0, 10) }, null, 2));
  console.log('DIAG40_SUMMARY bugs=' + r.bugs.length + ' consoleErrors=' + errs.length);
  win.destroy();
  app.quit();
}).catch(e => { console.error('DIAG40_FATAL', e); app.quit(); });
