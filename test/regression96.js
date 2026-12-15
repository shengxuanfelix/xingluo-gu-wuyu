'use strict';
/* FX9.6 计数型字段脏档清洗：限购绕过 / 等级钉死 / 统计拼接修复回归（零经济） */
const path = require('path'), os = require('os');
const { app, BrowserWindow } = require('electron');
app.setPath('userData', path.join(os.tmpdir(), 'fxreg96-' + Date.now()));
const wait = ms => new Promise(r => setTimeout(r, ms));
let PASS = 0, FAIL = 0;
function ok(name, cond, info){ if (cond) { PASS++; console.log('PASS ' + name); } else { FAIL++; console.log('FAIL ' + name + ' ' + JSON.stringify(info)); } }

app.whenReady().then(async () => {
  const win = new BrowserWindow({ width:480, height:760, show:false, webPreferences:{ contextIsolation:false, nodeIntegration:false } });
  let consoleErrors = 0;
  win.webContents.on('console-message', (e, level) => { if (level === 3) consoleErrors++; });
  await win.loadFile(path.join(__dirname, '..', 'index.html'));
  await wait(2300);
  const o = await win.webContents.executeJavaScript(`(function(){
    window.save=function(){}; window.saveSoon=function(){};
    var R={};
    function imp(fn){ var s=JSON.parse(buildSaveText()); s.data.coins=500000; fn(s.data.world); applyImport(JSON.stringify(s)); }
    var key=(typeof Season!=='undefined'&&Season.today)?Season.today().key:todayStr();

    // A 初始化/契约/包装
    R.init=FX96._init===true;
    R.contract=FX96.contract().noEconomy===true&&FX96.contract().wrappers===1;
    R.wrapped=!!World.migrateWorld._fx96Wrapped;
    R.inherits=(!!World.migrateWorld._fx82Wrapped&&!!World.migrateWorld._fx79Wrapped);

    // B 限购绕过修复：脏串 boughtToday=abc -> 0，连买只给上限40
    imp(function(w){ w.casino.day=key; w.casino.boughtToday="abc"; w.shop.day=key; w.shop.boughtToday={0:"abc",1:-5}; });
    var w0=World.w();
    R.B_casinoBT=[w0.casino.boughtToday,typeof w0.casino.boughtToday];
    R.B_shopBT=[w0.shop.boughtToday[0],w0.shop.boughtToday[1]];
    state.coins=500000; var c0=w0.casino.chips;
    for(var i=0;i<3;i++) Casino.buyChips(20);
    R.B_gain=(World.w().casino.chips||0)-c0;
    R.B_btAfter=World.w().casino.boughtToday;

    // C 数字串归一为 number（防 + 拼接）
    imp(function(w){ w.casino.won="500"; w.casino.lost="300"; w.casino.streak="99";
      w.diner.rep="99"; w.diner.rev="100"; w.diner.served="5"; w.shop.bought="7"; });
    var w1=World.w();
    R.C_won=[w1.casino.won,typeof w1.casino.won];
    R.C_lost=[w1.casino.lost,typeof w1.casino.lost];
    R.C_streak=[w1.casino.streak,typeof w1.casino.streak];
    R.C_rep=[w1.diner.rep,typeof w1.diner.rep];
    R.C_rev=[w1.diner.rev,typeof w1.diner.rev];
    R.C_served=[w1.diner.served,typeof w1.diner.served];
    R.C_bought=[w1.shop.bought,typeof w1.shop.bought];
    // 累加是真加法（不是拼接）
    w1.diner.rep=w1.diner.rep+1; w1.casino.won=w1.casino.won+1;
    R.C_repAdd=w1.diner.rep; R.C_wonAdd=w1.casino.won;

    // D 饭馆等级钉死修复：lv="99" -> 合法默认1
    imp(function(w){ w.diner.lv="99"; });
    R.D_lv=[World.w().diner.lv,typeof World.w().diner.lv];
    R.D_level=(typeof Diner!=='undefined')?Diner.level().lv:null;

    // E 负数/NaN/null 归零
    imp(function(w){ w.daily.exchange=-99; w.casino.pityWins=null; w.shop.bought=NaN; });
    var w2=World.w();
    R.E_exchange=w2.daily.exchange;
    R.E_pity=w2.casino.pityWins;
    R.E_bought=w2.shop.bought;

    // F 合法值原样保留（含0与正常正整数）
    imp(function(w){ w.casino.won=321; w.casino.lost=0; w.diner.rep=24; w.diner.lv=3;
      w.casino.boughtToday=12; w.shop.boughtToday={0:2}; w.daily.exchange=1; });
    var w3=World.w();
    R.F_keep=[w3.casino.won,w3.casino.lost,w3.diner.rep,w3.diner.lv,
      w3.casino.boughtToday,w3.shop.boughtToday[0],w3.daily.exchange];

    // G 诊断无错误 + 零经济（导入不改金币，除买筹码正常扣费外）
    R.errors=FX96.diagnostics().errors+FX82.diagnostics().errors;
    R.cleaned=FX96.diagnostics().countersFixed+FX96.diagnostics().mapFixed+FX96.diagnostics().lvFixed;
    return R;
  })()`);

  ok('A.init', o.init === true && o.contract === true, o);
  ok('A.wrapped', o.wrapped === true && o.inherits === true, [o.wrapped, o.inherits]);
  ok('B.casinoBoughtToday', o.B_casinoBT && o.B_casinoBT[0] === 0 && o.B_casinoBT[1] === 'number', o.B_casinoBT);
  ok('B.shopBoughtToday', o.B_shopBT && String(o.B_shopBT[0]) === 'undefined' && String(o.B_shopBT[1]) === 'undefined', o.B_shopBT);
  ok('B.limitBlocked', o.B_gain === 40 && o.B_btAfter === 40, [o.B_gain, o.B_btAfter]);
  ok('C.wonNumber', o.C_won && o.C_won[0] === 500 && o.C_won[1] === 'number', o.C_won);
  ok('C.lostNumber', o.C_lost && o.C_lost[0] === 300 && o.C_lost[1] === 'number', o.C_lost);
  ok('C.streakNumber', o.C_streak && o.C_streak[0] === 99 && o.C_streak[1] === 'number', o.C_streak);
  ok('C.repNumber', o.C_rep && o.C_rep[0] === 99 && o.C_rep[1] === 'number', o.C_rep);
  ok('C.revNumber', o.C_rev && o.C_rev[0] === 100 && o.C_rev[1] === 'number', o.C_rev);
  ok('C.servedNumber', o.C_served && o.C_served[0] === 5 && o.C_served[1] === 'number', o.C_served);
  ok('C.boughtNumber', o.C_bought && o.C_bought[0] === 7 && o.C_bought[1] === 'number', o.C_bought);
  ok('C.realAdd', o.C_repAdd === 100 && o.C_wonAdd === 501, [o.C_repAdd, o.C_wonAdd]);
  ok('D.levelUnstuck', o.D_lv && o.D_lv[0] === 1 && o.D_lv[1] === 'number' && o.D_level === 1, [o.D_lv, o.D_level]);
  ok('E.negativeNullNaN', o.E_exchange === 0 && o.E_pity === 0 && o.E_bought === 0, [o.E_exchange, o.E_pity, o.E_bought]);
  ok('F.keepLegal', JSON.stringify(o.F_keep) === JSON.stringify([321,0,24,3,12,2,1]), o.F_keep);
  ok('G.diag', o.errors === 0 && o.cleaned > 0 && consoleErrors === 0, [o.errors, o.cleaned, consoleErrors]);
  console.log('TOTAL=' + (PASS + FAIL) + ' PASS=' + PASS + ' FAIL=' + FAIL + ' CONSOLE_ERRORS=' + consoleErrors);
  app.exit(FAIL ? 1 : 0);
}).catch(e => { console.error('FATAL', e); app.exit(1); });
