/* =========================================================
   _fx51_audit.js —— FX5.1 上线前审计（只读复现，不改产品）
   隔离 partition audit51 + 假档，save 系列置 no-op。
   覆盖：经济仿真 / 脏档 fuzz / 存档往返 / 包装幂等 / 上版留档 8 项
   用法：env -u NODE_OPTIONS -u ELECTRON_RUN_AS_NODE ./node_modules/.bin/electron test/_fx51_audit.js
   ========================================================= */
'use strict';
const { app, BrowserWindow } = require('electron');
const path = require('path');
const wait = ms => new Promise(r => setTimeout(r, ms));
const ONLY = String(process.env.AUDIT_ONLY || '');

app.whenReady().then(async () => {
  const win = new BrowserWindow({
    width: 480, height: 720, show: false,
    webPreferences: { contextIsolation: false, nodeIntegration: false, partition: 'audit51' }
  });
  const errors = [];
  win.webContents.on('console-message', (e, lvl, msg) => {
    const m = String(msg);
    if (m.indexOf('FUZZ_') === 0){ console.log(m); return; }
    if (lvl >= 2 && !/Security Warning|deprecated|Electron Security|Autofill|GPU state|ERR_FILE_NOT_FOUND|Failed to load resource|net::ERR|portraits\//i.test(m))
      errors.push(m.slice(0, 200));
  });
  try { await win.webContents.session.clearStorageData({ storages: ['localstorage'] }); } catch(e){}
  await win.loadFile(path.join(__dirname, '..', 'index.html'));
  await wait(2600);

  const R = await win.webContents.executeJavaScript(`(function(){
    const out = {}, thrown = [];
    const ONLY = '${ONLY}';
    const seg = (k, fn) => {
      if (ONLY && !ONLY.split(',').some(x => x && k.indexOf(x) === 0)) return;
      try { out[k] = fn(); } catch(e){ out[k] = {ERR:String(e && e.stack || e).slice(0,400)}; }
    };
    try {
      window.save = function(){}; window.saveSoon = function(){};
      if (typeof World !== 'undefined' && World) World.save = function(){};
    } catch(e){ thrown.push('save-guard'); }

    const F  = (typeof FX29 !== 'undefined') ? FX29 : null;
    const K  = (typeof FX33 !== 'undefined') ? FX33 : null;
    const T  = (typeof FX40 !== 'undefined') ? FX40 : null;
    const A14= (typeof FX14 !== 'undefined') ? FX14 : null;
    const A18= (typeof FX18 !== 'undefined') ? FX18 : null;
    const A22= (typeof FX22 !== 'undefined') ? FX22 : null;
    const G  = (typeof FX50 !== 'undefined') ? FX50 : null;
    const W  = (typeof World !== 'undefined' && World.w) ? World.w() : null;
    out._modules = { FX29:!!F, FX33:!!K, FX40:!!T, FX14:!!A14, FX18:!!A18, FX22:!!A22, FX50:!!G, world:!!W };
    if (!F || !K || !A14 || !W) return {out:out, thrown:thrown};

    const day0 = state.day;
    const clean = () => {
      const sf = F.ensure(), f = K.ensure();
      sf.portfolio = {}; sf.stats = {buys:0,sells:0,volume:0,realized:0};
      sf.log = []; sf.day = state.day; sf.tradeDay = state.day; sf.tradedToday = 0;
      sf.prices = {}; F.stocks().forEach(st => { sf.prices[st.sym] = st.base; });
      f.orders = []; f.frozen = 0; f.frozenShares = {}; f.shorts = {};
      f.stats = {ordersFilled:0,volume:0,shortPnl:0,missionsDone:0};
      f.mission = null;
      if (W.fx40) W.fx40.lot = {day:state.day, rows:{}};
      const s = G.ensure();
      s.run = {id:1,settled:false}; s.tally = {normal:0,elite:0,boss:0,other:0}; s.notices = [];
      state.coins = 200000;
      return {sf:sf,f:f,s:s};
    };
    const withPrice = (v, fn) => {
      const prev = K.price; K.price = function(){ return v; };
      try { return fn(); } finally { K.price = prev; }
    };
    const finite = v => typeof v === 'number' && isFinite(v);
    const inv = (tag, c) => {
      const sf = F.ensure(), f = K.ensure();
      const problems = [];
      if (!finite(state.coins) || state.coins < 0) problems.push('coins=' + state.coins);
      if (!finite(f.frozen) || f.frozen < 0) problems.push('frozen=' + f.frozen);
      Object.keys(sf.portfolio||{}).forEach(sym => {
        const p = sf.portfolio[sym];
        if (!finite(p.n) || p.n < 0) problems.push('pos.' + sym + '=' + p.n);
        if (!finite(p.avg) || p.avg < 0) problems.push('avg.' + sym + '=' + p.avg);
      });
      Object.keys(f.frozenShares||{}).forEach(sym => {
        if (!finite(f.frozenShares[sym]) || f.frozenShares[sym] < 0) problems.push('frzSh.' + sym);
      });
      Object.keys(f.shorts||{}).forEach(sym => {
        const s2 = f.shorts[sym];
        if (!finite(s2.n) || s2.n < 0) problems.push('short.' + sym + '=' + s2.n);
        if (!finite(s2.margin) || s2.margin < 0) problems.push('margin.' + sym + '=' + s2.margin);
      });
      return { tag:tag, ok:problems.length === 0, problems:problems.slice(0,6) };
    };

    /* ---------- S1 长时间经济仿真（确定性操作序列，300 天） ---------- */
    seg('S1_econSim', () => {
      const c = clean();
      const bad = [];
      const ops = ['buy','sell','orderBuy','orderSell','short','cover','cancel','settle','roll'];
      let h = 123456789;
      const rnd = () => { h = (Math.imul(h,1664525) + 1013904223) >>> 0; return h / 4294967296; };
      const syms = F.stocks().slice(0,4).map(s => s.sym);
      for (let d = 0; d < 120; d++){
        state.day = day0 + d;
        F.rollDay();
        const sym = syms[Math.floor(rnd()*syms.length)];
        const op = ops[Math.floor(rnd()*ops.length)];
        try {
          if (op === 'buy') F.buy(sym, 1 + Math.floor(rnd()*5));
          else if (op === 'sell') F.sell(sym, 1 + Math.floor(rnd()*5));
          else if (op === 'orderBuy') K.order(sym,'buy',1,Math.max(1,Math.round(c.sf.prices[sym]*0.8)));
          else if (op === 'orderSell') K.order(sym,'sell',1,Math.round(c.sf.prices[sym]*1.2));
          else if (op === 'short') K.short(sym, 1 + Math.floor(rnd()*3));
          else if (op === 'cover') K.cover(sym, 1);
          else if (op === 'cancel' && c.f.orders.length) K.cancelOrder(c.f.orders[0].id);
          else if (op === 'settle') K.settleOrders();
          else F.rollDay();
        } catch(e){ bad.push('day' + d + ':' + op + ':' + String(e).slice(0,60)); }
        const v = inv('d' + d, c);
        if (!v.ok) bad.push('day' + d + ':' + v.problems.join(','));
        if (bad.length > 8) break;
      }
      return { days:120, bad:bad.slice(0,8), coins:state.coins, frozen:c.f.frozen,
        orders:c.f.orders.length, positions:Object.keys(c.sf.portfolio).length };
    });

    /* ---------- S8 追查 Hooks.fire 里的抛错 ---------- */
    seg('S8_hookErrors', () => {
      const orig = console.error;
      const caught = [];
      console.error = function(){
        caught.push(Array.prototype.map.call(arguments, x =>
          String((x && x.message) || x)).join(' | ').slice(0, 220));
      };
      try { clean(); F.buy('AGRI', 2); } catch(e){ caught.push('BUY_THREW ' + String(e).slice(0,120)); }
      try { clean(); F.sell('AGRI', 1); } catch(e){ caught.push('SELL_THREW ' + String(e).slice(0,120)); }
      try { World.w().scene = 'exchange'; UI.renderWorld(true); } catch(e){ caught.push('RENDER_THREW ' + String(e).slice(0,120)); }
      try { UI.actions.fx51Tidy('y:tidy'); } catch(e){ caught.push('TIDY_THREW ' + String(e).slice(0,120)); }
      console.error = orig;
      return { count:caught.length, samples:caught.slice(0,8) };
    });

    /* ---------- S2 脏档 fuzz ---------- */
    seg('S2_dirtyFuzz', () => {
      /* 规则层 fuzz 不需要真实渲染，临时关掉 refresh/toast 避免上千次 DOM 重建 */
      const savedRefresh = (typeof World !== 'undefined') ? World.refresh : null;
      const savedToast = (typeof toast !== 'undefined') ? toast : null;
      try { if (World) World.refresh = function(){}; } catch(e){}
      try { if (typeof window !== 'undefined') window.toast = function(){}; } catch(e){}
      const dirty = [null, '3', 'bad', [], NaN, Infinity, -7, 1e12];
      const targets = [
        ['fx29.portfolio.AGRI.n', (v)=>{ F.ensure().portfolio.AGRI = {n:v,avg:100}; }],
        ['fx29.prices.AGRI', (v)=>{ F.ensure().prices.AGRI = v; }],
        ['fx29.day', (v)=>{ F.ensure().day = v; }],
        ['fx33.frozen', (v)=>{ K.ensure().frozen = v; }],
        ['fx33.frozenShares.AGRI', (v)=>{ K.ensure().frozenShares.AGRI = v; }],
        ['fx33.orders', (v)=>{ K.ensure().orders = v; }],
        ['fx33.shorts.AGRI.n', (v)=>{ K.ensure().shorts.AGRI = {n:v,avg:100,margin:500}; }],
        ['fx50.note.day', (v)=>{ G.ensure().note.day = v; }],
        ['fx50.echo.count', (v)=>{ G.ensure().echo.count = v; }],
        ['fx14.abyss.floor', (v)=>{ A14.abyss().floor = v; }]
      ];
      const calls = [
        ['rollDay', ()=>F.rollDay()],
        ['settleOrders', ()=>K.settleOrders()],
        ['shares', ()=>F.shares('AGRI')],
        ['buy', ()=>F.buy('AGRI',1)],
        ['sell', ()=>F.sell('AGRI',1)],
        ['short', ()=>K.short('AGRI',1)],
        ['checkShortCall', ()=>K.checkShortCall()],
        ['noteText', ()=>G.noteText()],
        ['ensure50', ()=>G.ensure()],
        ['endRun', ()=>A14.endRun(true)]
      ];
      const snap = JSON.stringify(W);
      const problems = [];
      targets.forEach(t => {
        try { console.log('FUZZ_T ' + t[0]); } catch(e){}
        dirty.forEach(v => {
          try { console.log('FUZZ_V ' + t[0] + ' ' + String(v)); } catch(e){}
          try { clean(); } catch(e){}
          try {
            try { t[1](v); } catch(e){}
            calls.forEach(c => {
              try { console.log('FUZZ_C ' + t[0] + '/' + c[0]); } catch(e){}
              try { c[1](); } catch(e){ problems.push(t[0] + '/' + c[0] + ' THREW ' + String(e).slice(0,50)); }
            });
            if (!finite(state.coins)) problems.push(t[0] + ' coins=' + state.coins);
            /* 脏值累积不还原，下一轮覆盖；函数必须自己扛住 */
            try { F.ensure(); K.ensure(); G.ensure(); A14.ensure(); } catch(e){}
          } catch(e){ problems.push(t[0] + ' OUTER ' + String(e).slice(0,50)); }
        });
      });
      state.coins = 200000;
      try { if (World && savedRefresh) World.refresh = savedRefresh; } catch(e){}
      try { if (savedToast && typeof window !== 'undefined') window.toast = savedToast; } catch(e){}
      return { cases:targets.length*dirty.length*calls.length, problems:problems.slice(0,12),
        problemCount:problems.length };
    });

    /* ---------- S2b 读档式全量自愈：多字段同时脏 ---------- */
    seg('S2b_fullSanitize', () => {
      clean();
      const sf = F.ensure(), kf = K.ensure(), ab = A14.abyss(), r = A18.ensure();
      sf.day = null; sf.tradeDay = 'bad'; sf.prices.AGRI = Infinity;
      sf.portfolio.AGRI = {n:'3',avg:NaN};
      kf.frozen = NaN; kf.frozenShares.AGRI = 'x'; kf.orders = 'bad';
      kf.shorts.AGRI = {n:Infinity,avg:'x',margin:null};
      ab.floor = '3'; r.deep = NaN; r.step = '9';
      const G51 = (typeof FX51 !== 'undefined') ? FX51 : null;
      const fixes = G51 ? G51.sanitize() : -1;
      console.log('FUZZ_C S2b sanitize done fixes=' + fixes);
      const rolled = F.rollDay();
      console.log('FUZZ_C S2b rollDay done');
      const after = {
        day:sf.day, tradeDay:sf.tradeDay, price:sf.prices.AGRI,
        posN:sf.portfolio.AGRI.n, frozen:kf.frozen, orders:Array.isArray(kf.orders),
        floor:ab.floor, step:r.step, coins:state.coins
      };
      return { fixes:fixes, rolled:rolled, after:after,
        allFinite:Object.keys(after).every(k => typeof after[k] !== 'number' || isFinite(after[k])) };
    });

    /* ---------- S3 存档往返 ---------- */
    seg('S3_saveRoundTrip', () => {
      const c = clean();
      c.sf.portfolio.AGRI = {n:7,avg:88.5};
      c.f.frozen = 123; c.f.frozenShares.AGRI = 3; c.f.orders = [{id:'x1',sym:'AGRI',side:'buy',n:2,price:80,day:state.day}];
      const dumped = JSON.stringify(W);
      const parsed = JSON.parse(dumped);
      const check = (o, tag) => {
        const bad = [];
        if (!o.fx29 || !o.fx29.portfolio || o.fx29.portfolio.AGRI.n !== 7) bad.push('fx29.portfolio');
        if (!o.fx33 || o.fx33.frozen !== 123) bad.push('fx33.frozen');
        if (!o.fx50 || !o.fx50.note) bad.push('fx50.note');
        return { tag:tag, bad:bad };
      };
      return { jsonLen:dumped.length, parsed:check(parsed,'parsed'),
        hasNaN:/NaN|Infinity/.test(dumped), ensureAfter:(function(){
          try { F.ensure(); K.ensure(); G.ensure(); return true; } catch(e){ return String(e); } })() };
    });

    /* ---------- S4 包装幂等 ---------- */
    seg('S4_patchIdempotent', () => {
      const before = { endRun:A14.endRun, sell:F.sell, settle:K.settleOrders, hook:A22.finishHook };
      let r = null; try { r = G.init(); } catch(e){ r = String(e); }
      return { allFalseAlready: r && Object.keys(r).every(k => r[k] === false),
        sameRefs: A14.endRun === before.endRun && F.sell === before.sell &&
          K.settleOrders === before.settle && A22.finishHook === before.hook,
        initResult:r };
    });

    /* ---------- L1 做空无到期、无借贷成本 ---------- */
    seg('L1_shortNoCarry', () => {
      const c = clean();
      const sh = withPrice(100, ()=>K.short('AGRI',60));
      const c0 = state.coins, fr0 = c.f.frozen, n0 = c.f.shorts.AGRI.n;
      for (let i=1;i<=30;i++){ state.day = day0 + 100 + i; F.rollDay(); }
      K.checkShortCall();
      const c1 = state.coins;
      return { short:sh, coinsAfterShort:c0, frozenAfterShort:fr0, shortN:n0,
        coinsAfter30Days:c1, frozenAfter:c.f.frozen, shortNAfter:c.f.shorts.AGRI.n,
        carryCost:c0-c1, stillOpen:c.f.shorts.AGRI.n > 0 };
    });

    /* ---------- L2 离线 30 天只结一次账务 ---------- */
    seg('L2_offlineSettlement', () => {
      const c = clean();
      const sf = F.ensure();
      sf.day = day0 - 30;
      state.day = day0;
      const divBefore = (W.fx31||{}).divDay;
      const lotBefore = (W.fx40||{}).lot && W.fx40.lot.day;
      const rolled = F.rollDay();
      return { rolled:rolled, marketDay:sf.day, stateDay:state.day,
        stepsAdvanced:sf.day - (day0 - 30),
        divDayBefore:divBefore, divDayAfter:(W.fx31||{}).divDay,
        lotDayBefore:lotBefore, lotDayAfter:(W.fx40||{}).lot && W.fx40.lot.day };
    });

    /* ---------- L3 frozen 单标量混用 ---------- */
    seg('L3_frozenMixed', () => {
      const c = clean();
      c.sf.prices.AGRI = 100;
      const ob = withPrice(100, ()=>K.order('AGRI','buy',1,80));
      const sh = withPrice(100, ()=>K.short('FISH',10));
      const mixed = c.f.frozen;
      const ids = c.f.orders.slice();
      if (ids.length) K.cancelOrder(ids[0].id);
      const afterCancel = c.f.frozen;
      withPrice(300, ()=>K.checkShortCall());
      return { orderBuy:ob, short:sh, mixedFrozen:mixed, afterCancel:afterCancel,
        afterCall:c.f.frozen, consistent:afterCancel >= 0 && c.f.frozen >= 0 };
    });

    /* ---------- L4 挂单极端价占用槽位 ---------- */
    seg('L4_extremeOrderPrice', () => {
      const c = clean();
      c.sf.prices.AGRI = 100;
      const a = withPrice(100, ()=>K.order('AGRI','buy',1,0.01));
      c.sf.portfolio.AGRI = {n:1,avg:100};
      const b = withPrice(100, ()=>K.order('AGRI','sell',1,999999));
      return { lowBuy:a, highSell:b, orders:c.f.orders.length,
        frozen:c.f.frozen, frozenShares:c.f.frozenShares.AGRI,
        note:'极端价不报错但长期占 orderMax 槽位' };
    });

    /* ---------- L5 FX19 isBoss 取层数时机 ---------- */
    seg('L5_isBossTiming', () => {
      const src = (typeof window.__fx16src === 'string') ? window.__fx16src : '';
      return { note:'静态项：world16.js:742 在 origFloorWin 之后取 a.floor，已被 endRun +1',
        floorNow:A14.abyss().floor };
    });

    /* ---------- L6 每日 8 层与 endRun 12 层口径 ---------- */
    seg('L6_dailyFloorsMismatch', () => {
      const before = A18.floors ? A18.floors() : null;
      let entered = null;
      try { entered = A22.dailyEnter(); } catch(e){ entered = String(e); }
      const during = A18.floors ? A18.floors() : null;
      let exited = null;
      try { exited = A22.dailyExit(); } catch(e){ exited = String(e); }
      return { floorsBefore:before, entered:entered, floorsDuringDaily:during,
        exited:exited, hardCap:(typeof DATA !== 'undefined' && DATA.ABYSS) ? DATA.ABYSS.floors : null };
    });

    /* ---------- L7 RNG 接管后中断不恢复 ---------- */
    seg('L7_rngLeak', () => {
      const orig = Math.random;
      let entered = null;
      try { entered = A22.dailyEnter(); } catch(e){ entered = String(e); }
      const replaced = Math.random !== orig;
      const leakedName = String(Math.random.name || '');
      /* 模拟中断：不调 finishHook / dailyExit */
      const sample1 = Math.random(), sample2 = Math.random();
      /* 主动恢复，避免污染后续 */
      try { A22._restoreRandom(); } catch(e){}
      const restored = Math.random === orig;
      return { entered:entered, replaced:replaced, leakedName:leakedName,
        deterministicPair:[sample1,sample2], restoredAfterManual:restored,
        note:'中断路径若不恢复，全局随机永久退化' };
    });

    /* ---------- S0 包装挂载自检 ---------- */
    seg('S0_probe', () => ({
      init:(typeof FX51 !== 'undefined') ? FX51._init : null,
      ensureWrapped:!!(F.ensure && F.ensure._fx51Wrapped),
      orderWrapped:!!(K.order && K.order._fx51Wrapped),
      sceneWrapped:!!(typeof UI !== 'undefined' && UI.renderScene && UI.renderScene._fx51Wrapped),
      dayBefore:F.ensure().day, stateDay:state.day
    }));
    seg('S0b_dayNull', () => {
      const sf = F.ensure(); sf.day = null;
      const afterEnsure = F.ensure().day;
      console.log('FUZZ_C S0b before rollDay day=' + afterEnsure);
      const r = F.rollDay();
      console.log('FUZZ_C S0b after rollDay');
      return { afterEnsure:afterEnsure, rolled:r, dayAfter:F.ensure().day };
    });

    /* ---------- L7b 场景/行情守卫能否把 RNG 还回去 ---------- */
    seg('L7b_rngGuard', () => {
      const orig = Math.random;
      let entered = null;
      try { entered = A22.dailyEnter(); } catch(e){ entered = String(e); }
      const replaced = Math.random !== orig;
      /* 模拟玩家中断后打开任意行情/交易页面，ensure 守卫应介入 */
      try { F.ensure(); } catch(e){}
      const restoredByEnsure = Math.random === orig;
      try { A22._restoreRandom(); } catch(e){}
      try { A22.dailyExit(); } catch(e){}
      return { entered:entered, replaced:replaced, restoredByEnsure:restoredByEnsure,
        finalRestored:Math.random === orig };
    });

    /* ---------- L8 战斗内部随机不受固定种子控制 ---------- */
    seg('L8_battleRng', () => {
      let hasSetRNG = false;
      try { hasSetRNG = typeof CardBattle !== 'undefined' && typeof CardBattle.setRNG === 'function'; } catch(e){}
      return { createBattleTakesRng:true, engineUsesOptsRng:false, hasSetRNG:hasSetRNG,
        note:'静态项：card_engine.js createBattle 不调 setRNG' };
    });

    /* ---------- S5 DOM 转义 ---------- */
    seg('S5_escape', () => {
      const U = (typeof UI50 !== 'undefined') ? UI50 : null;
      if (!U) return { skipped:true };
      const s = U.esc('<script>alert(1)</script> & "q"');
      return { escaped:s, hasRawTag:s.indexOf('<script>') < 0, hasAmp:s.indexOf('&amp;') >= 0 };
    });

    /* ---------- S6 深渊终态组合路径 ---------- */
    seg('S6_abyssCombo', () => {
      const c = clean();
      const ab = A14.abyss();
      ab.floor = 12; ab.cleared = false; ab.inBattle = false;
      state.coins = 200000;
      const c0 = state.coins;
      A14.endRun(true); const c1 = state.coins;
      A18.beginRun(); const c2 = state.coins;
      A14.endRun(true); const c3 = state.coins;
      A22.finishHook(true); A22.finishHook(true);
      const b = K.ensure().bestiary;
      return { firstGain:c1-c0, afterBegin:c2-c1, secondGain:c3-c2,
        cleared:ab.cleared, floor:ab.floor,
        bestiaryRuns:b && b.runs, note:'beginRun 后不应重新打开已通关的奖励' };
    });

    state.day = day0;
    out._thrown = thrown;
    return { out:out, thrown:thrown };
  })()`, true);

  console.log('AUDIT51 ' + JSON.stringify(R.out, null, 2));
  console.log('THROWN ' + JSON.stringify(R.thrown));
  console.log('CONSOLE_ERRORS ' + JSON.stringify(errors.slice(0, 6)));
  await win.destroy();
  app.exit(0);
});
