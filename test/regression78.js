'use strict';
/* =========================================================
   regression78.js —— FX7.8 上线前修复回归
   宠物秀货币 / 会员限购 / 下次参赛日 / 引导条 / 小镇导航 /
   归来面板文案 / 小费按钮 / 短时离线 / 时钟回拨 / 跨日统计。
   ========================================================= */
const { app, BrowserWindow } = require('electron');
const path = require('path'), os = require('os');
const wait = ms => new Promise(r => setTimeout(r, ms));
app.setPath('userData', path.join(os.tmpdir(), 'reg78-' + Date.now()));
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

  const out = await win.webContents.executeJavaScript(`(async function(){
    window.save=function(){};window.saveSoon=function(){};
    var R={},w=World.w(),key=Season.today().key;
    R.version=String(DATA.FX78_VERSION||'');
    R.oldVersion=String(DATA.FX77_VERSION||'');
    R.collectTotal=DATA.collectTotal;
    R.initFx=FX78._init===true;R.initUi=UI78._init===true;
    R.wraps=FX78.diagnostics().wraps;
    R.wrapSet=!!Pets.show._fx78Wrapped && !!Pets.showInfo._fx78Wrapped &&
      !!Market.joinMember._fx78Wrapped && !!load._fx78Wrapped && !!gameTick._fx78Wrapped &&
      !!UI71.go._fx78Wrapped && !!UI72.render._fx78Wrapped && !!UI3.dinerHTML._fx78Wrapped;
    R.keepOld=!!UI72.render._fx76PanelWrapped && !!toggleTodo._fx77Wrapped && !!toggleTodo._fx64Wrapped;

    /* A1 宠物秀：金币照发，爪印币不重复 */
    var pid=Object.keys(DATA.PETS)[0];
    w.pets={};w.pets[pid]={id:pid,name:'测试',lv:1,bond:10,mood:70,hungry:70,
      produceAt:Date.now()+600000,skills:{gather:0,luck:0,speed:0,fetch:0},job:null};
    w.petShow={lastDay:0,best:0};state.day=10;
    var pc0=w.petCoins||0,co0=state.coins;
    Pets.show();
    R.a1_petCoin=(w.petCoins||0)-pc0;
    R.a1_coin=state.coins-co0;

    /* A2 会员不清当日限购 */
    state.coins=5000;
    w.shop={member:false,day:key,stock:[{id:'x',tier:'rare'}],boughtToday:{0:2}};
    Market.joinMember();
    R.a2_bought=JSON.stringify(w.shop.boughtToday||{});
    R.a2_member=w.shop.member===true;

    /* A3 下次参赛日 */
    state.day=9;w.petShow={lastDay:9,best:0};
    R.a3_next=Pets.showInfo().nextDay;
    R.a3_should=9+DATA.PET_SHOW.interval;

    /* B1 农场页种下后引导条推进 */
    state.day=2;w._fx71Tutorial={done:false,step:0,steps:{}};
    var farm=document.querySelector('.tab[data-tab="farm"]');if(farm)farm.click();
    UI71.renderGuide();
    var guide=document.querySelector('[data-extra="fx71-guide"]');
    R.b1_before=(guide.querySelector('.fx71-gtxt')||{}).textContent||'';
    Hooks.fire('plant',{});
    R.b1_after=(guide.querySelector('.fx71-gtxt')||{}).textContent||'';
    R.b1_step=w._fx71Tutorial.step;

    /* B2 带我去小镇 */
    w.scene='pethome';
    UI71.go('focusTown');
    await new Promise(function(r){setTimeout(r,180);});
    R.b2_scene=w.scene;

    /* B3 归来面板底部文案 */
    w.pets={};w.pets[pid]={id:pid,name:'测试',produceAt:Date.now()-1000,skills:{speed:0},hungry:80};
    w.eggs=[];w.barrels=[];
    UI.renderWorld(true);
    var panel=document.querySelector('[data-extra="fx72-panel"]');
    panel.classList.add('open');UI72.render();
    R.b3_foot=(panel.querySelector('.fx72-foot')||{}).textContent||'';
    R.b3_items=(FX72.scan()||[]).length;

    /* B4 当日小费按钮 */
    w._fx77TipDay=key;
    var dh=UI3.dinerHTML();
    R.b4_paid=String(dh).indexOf('今日小费已领')>=0;
    R.b4_disabled=String(dh).indexOf('data-act="dinerTip" disabled')>=0;
    R.b4_raw=String(dh).indexOf('收摊领小费（限当日全部做完）')>=0;

    /* C3 时钟回拨不再冻结 */
    state.dayStart=Date.now()+600000;
    gameTick();
    R.c3_clock=state.clockMin;
    R.c3_text=(document.getElementById('clock')||{}).textContent||'';
    state.dayStart=Date.now();

    /* C4 跨现实日专注统计归零 */
    state.statDate='2000-01-01';state.pomoToday=5;state.focusMinToday=20;
    Hooks.fire('seasonDay',{});
    R.c4_date=state.statDate;R.c4_pomo=state.pomoToday;R.c4_min=state.focusMinToday;

    R.fxDiag=FX78.diagnostics();R.uiDiag=UI78.diagnostics();
    R.pomoStill=typeof pomoTick==='function'&&typeof startTimer==='function';
    return R;
  })()`);

  if (out.fatal) ok('fatal', false, out.fatal);
  else {
    ok('A.version', out.version==='7.8.0', out.version); /* BUMP-KEEP 历史层版本锁，勿随版本升级 */
    ok('A.oldVersionKept', out.oldVersion==='7.7.0', out.oldVersion); /* BUMP-KEEP 历史层版本锁，勿随版本升级 */
    ok('A.init', out.initFx===true && out.initUi===true);
    ok('A.wraps', out.wraps===5 && out.wrapSet===true, {wraps:out.wraps,set:out.wrapSet});
    ok('A.keepOld', out.keepOld===true);
    ok('hard.collect', out.collectTotal===294, out.collectTotal);

    ok('A1.petCoinNoGain', out.a1_petCoin===0, out.a1_petCoin);
    ok('A1.coinKept', out.a1_coin>0, out.a1_coin);
    ok('A2.boughtKept', out.a2_bought==='{"0":2}', out.a2_bought);
    ok('A2.memberOn', out.a2_member===true);
    ok('A3.nextDay', out.a3_next===out.a3_should && out.a3_next===19, out.a3_next);

    ok('B1.guideStaleFixed', out.b1_before.indexOf('挑一包种子')>=0 &&
      out.b1_after.indexOf('睡一觉')>=0 && out.b1_step===2, {before:out.b1_before,after:out.b1_after});
    ok('B2.townScene', out.b2_scene==='town', out.b2_scene);
    ok('B3.footFixed', out.b3_items>0 && out.b3_foot==='', {items:out.b3_items,foot:out.b3_foot});
    ok('B4.paidButton', out.b4_paid===true && out.b4_disabled===true && out.b4_raw===false,
      {paid:out.b4_paid,disabled:out.b4_disabled,raw:out.b4_raw});

    ok('C3.clockPositive', out.c3_clock>=360 && String(out.c3_text||'').indexOf('-')<0,
      {clock:out.c3_clock,text:out.c3_text});
    ok('C4.statsReset', out.c4_date!=='2000-01-01' && out.c4_pomo===0 && out.c4_min===0,
      {date:out.c4_date,pomo:out.c4_pomo,min:out.c4_min});
    ok('diag.fxNoErrors', out.fxDiag.errors===0, out.fxDiag);
    ok('diag.uiNoErrors', out.uiDiag.errors===0, out.uiDiag);
  }

  /* C1 短时离线：写档 → reload → 日余数必须保留 */
  await win.webContents.executeJavaScript(`(function(){
    window.save=function(){};window.saveSoon=function(){};
    var s=JSON.parse(JSON.stringify(state)),now=Date.now();
    s.day=5;s.lastTick=now-120000;s.dayStart=now-210000;
    localStorage.setItem(SAVE_KEY,JSON.stringify(s));
  })()`);
  await win.webContents.reload();
  await wait(2200);
  const off = await win.webContents.executeJavaScript(`(function(){
    return {day:state.day,left:Date.now()-state.dayStart};
  })()`);
  ok('C1.offlineRemainder', off.day===5 && off.left>110000 && off.left<135000, off);

  ok('old.pomoIntact', out.pomoStill===true);
  ok('Z.consoleErrors', consoleErrors.length===0, consoleErrors.slice(0,3));
  const pass = RESULTS.filter(r=>r.pass).length, fail = RESULTS.length-pass;
  RESULTS.forEach(r => console.log((r.pass?'PASS':'FAIL')+' '+r.name+(r.pass?'':' :: '+JSON.stringify(r.extra))));
  console.log('TOTAL='+RESULTS.length+' PASS='+pass+' FAIL='+fail+' CONSOLE_ERRORS='+consoleErrors.length);
  app.exit(fail?1:0);
}).catch(e => { console.log('TOTAL=1 PASS=0 FAIL=1 FATAL='+e.stack); app.exit(1); });
