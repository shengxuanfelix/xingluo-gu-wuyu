'use strict';
/* =========================================================
   regression77.js —— FX7.7 回归
   饭馆小费同日只领一次 / 次日仍可领 / 空单不发 /
   待办反复勾选不吞经验 / 旧包装标记继承与硬断言不破坏。
   ========================================================= */
const { app, BrowserWindow } = require('electron');
const path = require('path'), os = require('os');
const wait = ms => new Promise(r => setTimeout(r, ms));
app.setPath('userData', path.join(os.tmpdir(), 'reg77-' + Date.now()));
const RESULTS = [];
const ok = (n, c, x) => RESULTS.push({ name:n, pass:!!c, extra:x===undefined?undefined:x });

app.whenReady().then(async () => {
  const win = new BrowserWindow({ width:480, height:760, show:false,
    webPreferences:{ contextIsolation:false, nodeIntegration:false } });
  const consoleErrors = [];
  win.webContents.on('console-message', (e, l, m) => {
    const s = String(m || '');
    if ((l===2 || l===3) && s.trim() && !/Security Warning|Not allowed|favicon|CSP/i.test(s)) consoleErrors.push(s);
  });
  await win.loadFile(path.join(__dirname, '..', 'index.html'));
  await wait(2400);

  const out = await win.webContents.executeJavaScript(`(function(){
    window.save=function(){};window.saveSoon=function(){};
    var R={},w=World.w(),key=Season.today().key;
    R.version=String(DATA.FX77_VERSION||'');
    R.oldVersion=String(DATA.FX76_VERSION||'');
    R.collectTotal=DATA.collectTotal;
    R.init=FX77._init===true;
    R.wrapTip=!!Diner.tip._fx77Wrapped;
    R.wrapTodo=!!toggleTodo._fx77Wrapped;
    R.keep64=!!toggleTodo._fx64Wrapped;
    R.keep76=!!UI72.render._fx76PanelWrapped;
    R.wraps=FX77.diagnostics().wraps;

    /* === 饭馆：同日只领一次 === */
    w.diner=w.diner||{};
    w.diner.day=key;w.diner.lv=w.diner.lv||1;w.diner.rev=w.diner.rev||0;
    w.diner.served=w.diner.served||0;w.diner.rep=w.diner.rep||0;
    function orders(done){
      return [0,1].map(function(i){return {dish:(DATA.DISHES[0]||{}).id,
        guest:(DATA.DINER_GUESTS[0]||{}).id,qty:1,reward:100,done:done};});
    }
    w.diner.orders=orders(true);
    var c0=state.coins;
    Diner.tip();
    var first=state.coins-c0;
    var regenerated=w.diner.orders.length;
    w.diner.orders.forEach(function(o){o.done=true;});
    Diner.tip();
    var second=state.coins-c0-first;
    R.a_key=key;R.a_first=first;R.a_second=second;
    R.a_ledger=w._fx77TipDay||'';R.a_regenerated=regenerated;
    R.a_blocked=FX77.diagnostics().tipBlocked;

    /* === 空单不能领 === */
    w.diner.orders=[];
    var c1=state.coins;
    Diner.tip();
    R.a_emptyGain=state.coins-c1;

    /* === 次日仍可领（用替身时钟，只包住这一次调用） === */
    var realToday=Season.today;
    try {
      Season.today=function(){return {key:'fx77-next-day'};};
      w.diner.orders=orders(true);
      var c2=state.coins;
      Diner.tip();
      R.a_nextGain=state.coins-c2;
      R.a_nextLedger=w._fx77TipDay||'';
    } catch(e){ R.a_nextErr=String(e&&e.message); }
    finally { Season.today=realToday; }

    /* === 待办：反复勾选不吞经验 === */
    state.todos=[{id:'fx77todo',text:'探针',done:false,rewarded:false,at:Date.now()}];
    state.exp=5;
    var exp=[state.exp],coins=[state.coins];
    for(var i=0;i<6;i++){ toggleTodo('fx77todo');exp.push(state.exp);coins.push(state.coins); }
    R.b_exp=exp.join(',');R.b_final=state.exp;
    R.b_coinNet=coins[coins.length-1]-coins[0];
    R.b_ledger=String(w._fx77TodoExp&&w._fx77TodoExp.fx77todo);
    R.b_restored=FX77.diagnostics().expRestored;

    R.diag=FX77.diagnostics();
    R.pomoStill=typeof pomoTick==='function'&&typeof startTimer==='function';
    return R;
  })()`);

  if (out.fatal || out.a_nextErr) ok('fatal', false, out.fatal || out.a_nextErr);
  else {
    ok('A.version', out.version==='7.7.0', out.version); /* BUMP-KEEP 历史层版本锁，勿随版本升级 */
    ok('A.oldVersionKept', out.oldVersion==='7.6.0', out.oldVersion); /* BUMP-KEEP 历史层版本锁，勿随版本升级 */
    ok('A.init', out.init===true);
    ok('A.wraps', out.wrapTip===true && out.wrapTodo===true && out.wraps===2, out.wraps);
    ok('A.keep64', out.keep64===true);
    ok('A.keep76', out.keep76===true);
    ok('hard.collect', out.collectTotal===294, out.collectTotal);

    ok('A1.firstTip', out.a_first>0, out.a_first);
    ok('A1.secondTipZero', out.a_second===0, out.a_second);
    ok('A1.ledgerSameDay', out.a_ledger===out.a_key, {ledger:out.a_ledger,key:out.a_key});
    ok('A2.ordersStillPlayable', out.a_regenerated===2, out.a_regenerated);
    ok('A2.blockedCount', out.a_blocked===1, out.a_blocked);
    ok('A3.emptyNoTip', out.a_emptyGain===0, out.a_emptyGain);
    ok('A4.nextDayTip', out.a_nextGain>0, out.a_nextGain);
    ok('A4.nextDayLedger', out.a_nextLedger==='fx77-next-day', out.a_nextLedger);

    ok('B1.expStable', out.b_exp==='5,8,5,5,5,5,5', out.b_exp);
    ok('B1.noExpLoss', out.b_final===5, out.b_final);
    ok('B1.coinNetZero', out.b_coinNet===0, out.b_coinNet);
    ok('B1.ledgerCleared', out.b_ledger==='false', out.b_ledger);
    ok('B1.restoredCount', out.b_restored>=2, out.b_restored);

    ok('diag.noErrors', out.diag.errors===0, out.diag);
    ok('old.pomoIntact', out.pomoStill===true);
  }
  ok('Z.consoleErrors', consoleErrors.length===0, consoleErrors.slice(0,3));
  const pass = RESULTS.filter(r=>r.pass).length, fail = RESULTS.length-pass;
  RESULTS.forEach(r => console.log((r.pass?'PASS':'FAIL')+' '+r.name+(r.pass?'':' :: '+JSON.stringify(r.extra))));
  console.log('TOTAL='+RESULTS.length+' PASS='+pass+' FAIL='+fail+' CONSOLE_ERRORS='+consoleErrors.length);
  app.exit(fail?1:0);
}).catch(e => { console.log('TOTAL=1 PASS=0 FAIL=1 FATAL='+e.stack); app.exit(1); });
