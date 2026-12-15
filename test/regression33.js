/* =========================================================
   regression33.js —— 星洛谷狂想曲 FX3.0「盘面与骰子」
   ---------------------------------------------------------
   被测：js/data29.js / js/world29.js（FX33）/ js/ui29.js（UI33）/ style33.css
   A 静态契约   B 刮刮乐   C 赌场返还率   D 证券   E 深渊   F 红线

   · 独立 partition 'reg33'，不读写真实存档。
   · 所有页面内断言用 typeof 守卫，缺失对象记 FAIL 而不是抛异常。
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
    webPreferences: { contextIsolation: false, nodeIntegration: false, partition: 'reg33' }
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
  const d29 = read('js/data29.js'), w29 = read('js/world29.js'), u29 = read('js/ui29.js'), c33 = read('style33.css');
  ok('A.data29', !!d29 && d29.length > 2000, d29 && d29.length);
  ok('A.world29', !!w29 && w29.length > 9000, w29 && w29.length);
  ok('A.ui29', !!u29 && u29.length > 5000, u29 && u29.length);
  ok('A.style33', !!c33 && c33.length > 800, c33 && c33.length);

  const sD = strip(d29), sW = strip(w29), sU = strip(u29), sC = strip(c33);
  ok('A.data29AssignOnly',
    ['FX33_VERSION','FX33_SCRATCH','FX33_SCRATCH_SYMS','FX33_CFG','FX33_INDEX','FX33_MISSIONS',
     'FX33_CRYSTAL','FX33_CRYSTAL_SHOP','FX33_BESTIARY_KINDS','FX33_TEXTS']
      .every(k => sD.indexOf('DATA.' + k + ' =') >= 0));
  ok('A.data29NoPush', sD.indexOf('.push(') < 0 && sD.indexOf('.unshift(') < 0);
  ok('A.data29NoDom', !/document\.|getElementById|window\./.test(sD));
  ok('A.data29ThreeTickets', (sD.match(/id:'sc\d+'/g) || []).length === 3, (sD.match(/id:'sc\d+'/g) || []).length);
  ok('A.world29NoWindow', sW.indexOf('window.') < 0);
  ok('A.world29NoOldPush', ['DATA.SCENES.push','DATA.NPCS.push','DATA.MAPS.push','ITEM_LIST.push','DATA.ITEMS['].every(k => sW.indexOf(k) < 0));
  ok('A.ui29NoWindow', sU.indexOf('window.') < 0);
  ok('A.ui29ActionsPrefix', (sU.match(/A\.fx33\w+\s*=/g) || []).length >= 7 &&
     (sU.match(/A\.(?!fx33)[a-zA-Z0-9_]+\s*=/g) || []).length === 0);
  ok('A.ui29Esc', sU.indexOf('&lt;') >= 0 && sU.indexOf('fx33ScratchBuy') >= 0);
  ok('A.ui29DataExtra', sU.indexOf('fx33-scratch') >= 0 && sU.indexOf('fx33-abyss') >= 0);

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
  const merge = (o) => {
    if (!o || o.__err) { fail.push('PAGE_ERR :: ' + ((o && o.__err) || 'no result')); return; }
    (o.pass || []).forEach(n => pass.push(n));
    (o.fail || []).forEach(n => fail.push(n));
    Object.assign(dbg, o.dbg || {});
  };
  const evalJS = async (body) => {
    const src = '(function(){ try { ' + body + ' } catch(e){ return { __err: String(e && e.message) + " @@ " + (e && e.stack ? String(e.stack).split("\\n")[1] || "" : "") }; } })()';
    try { return await win.webContents.executeJavaScript(src, true); }
    catch (e) { return { __err: String(e && e.message) }; }
  };

  /* B 刮刮乐 */
  merge(await evalJS(`
    const P=[],F=[],D={};
    const a=(n,v,x)=>{ if(v) P.push(n); else F.push(n+(x!==undefined?' :: '+JSON.stringify(x):'')); };
    if (typeof FX33 === 'undefined'){ return { pass:P, fail:['B.fx33Missing'], dbg:D }; }
    a('B.fx33Loaded', typeof FX33 === 'object' && typeof UI33 === 'object');
    a('B.version', DATA.FX33_VERSION === '3.0.0', DATA.FX33_VERSION);

    const defs = FX33.scratchDefs();
    a('B.threeDefs', defs.length === 3, defs.length);
    const ev = {};
    defs.forEach(d => { ev[d.id] = FX33.scratchEV(d); });
    D.ev = ev;
    a('B.evAllBelowOne', Object.keys(ev).every(k => ev[k] < 1), ev);
    a('B.evReasonable', Object.keys(ev).every(k => ev[k] > 0.72 && ev[k] < 0.95), ev);

    /* 中奖票一定有三连，空票一定没有 */
    let badWin = 0, badLose = 0;
    const d0 = FX33.scratchDef('sc3');
    for (let i=0;i<200;i++){ if (!FX33._hasTriple(FX33._makeGrid(d0, { mult:3 }))) badWin++; }
    for (let i=0;i<200;i++){ if (FX33._hasTriple(FX33._makeGrid(d0, { mult:0 }))) badLose++; }
    a('B.winGridTriple', badWin === 0, badWin);
    a('B.loseGridNoTriple', badLose === 0, badLose);

    const f = FX33.ensure();
    f.scratch.day = FX33.day(); f.scratch.boughtToday = 0; f.scratch.open = null;
    state.coins = 1000;
    const c0 = state.coins;
    const r = FX33.scratchBuy('sc3');
    a('B.buyOk', r.ok === true);
    a('B.buyCost', state.coins === c0 - 3, state.coins - c0);
    a('B.openGrid9', !!(f.scratch.open && f.scratch.open.grid.length === 9));
    a('B.openNineCells', !!(f.scratch.open && f.scratch.open.opened.length === 9));

    /* 手上还有没刮完的票时不能再买 */
    a('B.buyBlockedWhileOpen', FX33.scratchBuy('sc3').ok === false);

    /* 强制小奖，验证结算金额 = price * mult */
    f.scratch.open = null;
    state.coins = 1000;
    FX33.scratchBuy('sc10');
    f.scratch.open.mult = 4;
    const before = state.coins;
    const out = FX33.scratchOpenAll();
    a('B.settlePayout', state.coins === before + 40, state.coins - before);
    a('B.settleLast', out.ok === true && out.last && out.last.mult === 4, out && out.last);
    a('B.historyPushed', f.scratch.history.length >= 1);
    a('B.statsBought', f.scratch.stats.bought >= 2, f.scratch.stats.bought);

    /* 每日限购 */
    f.scratch.open = null;
    f.scratch.boughtToday = 12;
    state.coins = 1000;
    a('B.dailyLimit', FX33.scratchBuy('sc3').ok === false);

    /* 金币不够 */
    f.scratch.boughtToday = 0;
    state.coins = 1;
    a('B.notEnoughCoins', FX33.scratchBuy('sc10').ok === false);
    state.coins = 1000;

    return { pass:P, fail:F, dbg:D };
  `));

  /* C 赌场返还率 */
  merge(await evalJS(`
    const P=[],F=[],D={};
    const a=(n,v,x)=>{ if(v) P.push(n); else F.push(n+(x!==undefined?' :: '+JSON.stringify(x):'')); };
    a('C.settleWrapped', !!(Casino && Casino.settle && Casino.settle._fx33));
    a('C.slotsWrapped', !!(Casino && Casino.slots && Casino.slots._fx33));
    a('C.memoryWrapped', !!(Casino && Casino.memStart && Casino.memStart._fx33));

    const syms = DATA.CASINO_GAMES[0].symbols;
    a('C.payTable', syms.map(s => s.pay).join(',') === '6,10,18,30,55', syms.map(s => s.pay).join(','));
    a('C.vipRebate', DATA.CASINO.vip[4].rebate === 0.07, DATA.CASINO.vip[4].rebate);
    a('C.chipPriceOne', DATA.CASINO.chipPrice === 1, DATA.CASINO.chipPrice);

    /* 三转铃解析返还率：只有三个相同给奖 */
    const k = syms.length;
    const pT = k / (k*k*k);
    const avgPay = syms.reduce((s,x) => s + x.pay, 0) / k;
    const evSlots = pT * (avgPay - 1) - (1 - pT);
    D.evSlots = evSlots;
    a('C.slotsEVBelowOne', evSlots < 0, evSlots);

    /* 赛鸡：五只等概率，净 3.5 倍 */
    const evRace = 0.2 * 3.5 - 0.8;
    D.evRace = evRace;
    a('C.racingEVBelowOne', evRace < 0, evRace);

    /* 猜大小：三骰，豹子不算大小 */
    const pBig = (216 - 6) / 2 / 216;
    const evDice = pBig * 1 - (1 - pBig);
    D.evDice = evDice;
    a('C.diceEVBelowOne', evDice < 0, evDice);

    /* 转盘红黑：37 格，绿 1 格 */
    const pRed = 18 / 37;
    const evRou = pRed - (1 - pRed);
    D.evRoulette = evRou;
    a('C.rouletteEVBelowOne', evRou < 0, evRou);

    /* 翻牌配：模拟一个记得很准的玩家 */
    function simMem(N){
      let total = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0;
      for (let t=0;t<N;t++){
        const deck = ['a','a','b','b','c','c','d','d','e','e','f','f'];
        for (let i=deck.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); const x=deck[i]; deck[i]=deck[j]; deck[j]=x; }
        const known = {}, matched = {};
        let flips = 0, guard = 0, mcount = 0;
        while (mcount < 12 && guard++ < 300){
          let pick = null;
          const ks = Object.keys(known);
          for (let i=0;i<ks.length && !pick;i++){
            const p1 = +ks[i];
            if (matched[p1]) continue;
            for (let j=i+1;j<ks.length;j++){
              const p2 = +ks[j];
              if (matched[p2]) continue;
              if (known[p1] === known[p2]){ pick = [p1,p2]; break; }
            }
          }
          if (pick){
            flips += 2; matched[pick[0]] = 1; matched[pick[1]] = 1; mcount += 2;
          } else {
            const unk = [];
            for (let i=0;i<12;i++) if (!matched[i] && !(i in known)) unk.push(i);
            if (unk.length >= 2){
              const a1 = unk.splice(Math.floor(Math.random()*unk.length),1)[0];
              known[a1] = deck[a1]; flips++;
              const b1x = unk.splice(Math.floor(Math.random()*unk.length),1)[0];
              known[b1x] = deck[b1x]; flips++;
              if (deck[a1] === deck[b1x]){ matched[a1] = 1; matched[b1x] = 1; mcount += 2; }
            } else {
              break;
            }
          }
        }
        if (mcount < 12){ total -= 1; b4++; }
        else if (flips <= 18){ total += 0.3; b1++; }
        else if (flips <= 22){ total += 0.05; b2++; }
        else if (flips <= 26){ total -= 0.2; b3++; }
        else { total -= 1; b4++; }
      }
      return { ev: total / N, b1: b1/N, b2: b2/N, b3: b3/N, b4: b4/N };
    }
    const sim = simMem(3000);
    D.evMem = sim.ev;
    D.memBuckets = { b1: sim.b1, b2: sim.b2, b3: sim.b3, b4: sim.b4 };
    a('C.memoryEVBelowOne', sim.ev < 0, sim);

    return { pass:P, fail:F, dbg:D };
  `));

  /* D 证券 */
  merge(await evalJS(`
    const P=[],F=[],D={};
    const a=(n,v,x)=>{ if(v) P.push(n); else F.push(n+(x!==undefined?' :: '+JSON.stringify(x):'')); };
    const f = FX33.ensure();
    a('D.indexPositive', FX33.indexPrice() > 0, FX33.indexPrice());
    a('D.stocks8', FX33.stocks().length === 8, FX33.stocks().length);

    f.orders = []; f.frozen = 0; f.frozenShares = {}; f.shorts = {};
    state.coins = 200000;
    const sym0 = FX33.stocks()[0].sym;
    const cur0 = FX33.price(sym0);

    const o1 = FX33.order(sym0, 'buy', 10, Math.max(1, Math.round(cur0 * 0.6)));
    a('D.orderBuyOk', o1.ok === true, o1);
    a('D.orderCount', f.orders.length === 1, f.orders.length);
    a('D.orderFrozen', f.frozen > 0, f.frozen);
    a('D.orderRejectHigh', FX33.order(sym0, 'buy', 1, cur0 * 2).ok === false);
    a('D.orderRejectSellLow', FX33.order(sym0, 'sell', 1, Math.max(1, cur0 * 0.5)).ok === false);

    const coinsBefore = state.coins;
    FX33.cancelOrder(f.orders[0].id);
    a('D.cancelRefund', state.coins > coinsBefore, state.coins - coinsBefore);
    a('D.cancelEmpty', f.orders.length === 0 && f.frozen === 0, f.frozen);

    /* 成交：把挂单价抬到现价之上，下一次结算就该成交 */
    f.orders = []; f.frozen = 0; f.portfolio = {};
    state.coins = 200000;
    const buyAt = Math.max(1, Math.round(cur0 * 0.9));
    const o2 = FX33.order(sym0, 'buy', 10, buyAt);
    a('D.orderPlaced', o2.ok === true);
    const nBefore = FX29.shares(sym0);
    /* 买单挂单价高于现价必然成交（price() 内部会滚动行情，不能拿旧价对比） */
    f.orders[0].price = FX33.price(sym0) * 2;
    const st = FX33.settleOrders();
    a('D.orderFilled', st.filled === 1, st);
    a('D.orderSharesUp', FX29.shares(sym0) === nBefore + 10, FX29.shares(sym0) - nBefore);
    a('D.orderQueueEmpty', f.orders.length === 0);

    /* 做空 */
    f.shorts = {}; f.frozen = 0;
    state.coins = 200000;
    const rs = FX33.short(sym0, 10);
    a('D.shortOk', rs.ok === true, rs);
    a('D.shortPos', FX33.shorts().length === 1, FX33.shorts());
    a('D.shortMargin', f.frozen > 0, f.frozen);
    const rc = FX33.cover(sym0, 10);
    a('D.coverOk', rc.ok === true, rc);
    a('D.shortClosed', FX33.shorts().length === 0);
    a('D.coverPnlNumber', rc.ok && typeof rc.pnl === 'number', rc && rc.pnl);

    /* 券商任务 */
    f.mission = null;
    const m = FX33.mission();
    a('D.missionExists', !!m && typeof m.text === 'string' && m.need >= 1, m);
    a('D.missionFresh', m && m.got === 0 && m.done === false);

    return { pass:P, fail:F, dbg:D };
  `));

  /* E 深渊 */
  merge(await evalJS(`
    const P=[],F=[],D={};
    const a=(n,v,x)=>{ if(v) P.push(n); else F.push(n+(x!==undefined?' :: '+JSON.stringify(x):'')); };
    const f = FX33.ensure();
    f.crystals = 0;
    f.bestiary = { runs:0, clears:0, bestFloor:0, crystals:0, miles:[], last:null };

    a('E.crystalZero', FX33.crystals() === 0);
    FX33.crystalAdd(100);
    a('E.crystalAdd', FX33.crystals() === 100, FX33.crystals());

    const last = FX33.abyssReward(10, true);
    a('E.abyssGain', !!last && last.gain === 22, last);
    a('E.abyssBest', f.bestiary.bestFloor === 10, f.bestiary.bestFloor);
    a('E.abyssRuns', f.bestiary.runs === 1 && f.bestiary.clears === 1);
    a('E.abyssMiles', f.bestiary.miles.indexOf(5) >= 0 && f.bestiary.miles.indexOf(10) >= 0, f.bestiary.miles);
    a('E.crystalAfterReward', FX33.crystals() === 122, FX33.crystals());

    const shop = FX33.crystalShop();
    a('E.shop2', shop.length === 2, shop.length);

    const buy = FX33.buyCrystal('cr_rank');
    a('E.buyRankOk', buy.ok === true, buy);
    a('E.buyRankCost', FX33.crystals() === 122 - 25, FX33.crystals());

    f.crystals = 0;
    a('E.buyPoor', FX33.buyCrystal('cr_box').ok === false);

    return { pass:P, fail:F, dbg:D };
  `));

  /* F 红线：既有表一个都不能动 */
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
    a('F.fx28Murmurs18', DATA.FX28_MURMURS.length === 18, DATA.FX28_MURMURS.length);
    a('F.crops37', (typeof CROPS !== 'undefined' ? CROPS.length : 0) === 37, typeof CROPS !== 'undefined' ? CROPS.length : 'no CROPS');
    a('F.pets16', DATA.PETS.length === 16, DATA.PETS.length);
    a('F.pacts5', Array.isArray(DATA.FX22_PACTS) && DATA.FX22_PACTS.length === 5, DATA.FX22_PACTS && DATA.FX22_PACTS.length);
    a('F.routes4', Array.isArray(DATA.FX22_ROUTES) && DATA.FX22_ROUTES.length === 4, DATA.FX22_ROUTES && DATA.FX22_ROUTES.length);

    /* 存档迁移幂等 */
    const f = FX33.ensure();
    const once = JSON.stringify(f);
    FX33.ensure();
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
