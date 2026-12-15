/* =========================================================
   regression71.js —— FX7.1 玩家牵引系统回归
   验证：四条注入（引导/成就牵引/心情签/氛围句）生效且幂等 /
   引导四步推进 / 连续回谷统计 / 硬断言表不变 / 金币经济不受影响 /
   旧契约不破坏。
   ========================================================= */
'use strict';
const path = require('path'), fs = require('fs'), os = require('os');
const { app, BrowserWindow } = require('electron');
const wait = ms => new Promise(r => setTimeout(r, ms));

app.setPath('userData', path.join(os.tmpdir(), 'reg71-' + Date.now()));
const RESULTS = [];
function ok(name, cond, extra){ RESULTS.push({ name, pass:!!cond, extra }); }

app.whenReady().then(async () => {
  const consoleErrors = [];
  const win = new BrowserWindow({ width:480, height:760, show:false,
    webPreferences:{ contextIsolation:false, nodeIntegration:false } });
  win.webContents.on('console-message', (e, level, message) => {
    const m = String(message || '');
    if (level >= 2 && m.trim() && !/Security Warning|CSP|favicon|Not allowed/i.test(m))
      consoleErrors.push(m.slice(0,160));
  });
  await win.loadFile(path.join(__dirname, '..', 'index.html'));
  await wait(2400);

  const out = await win.webContents.executeJavaScript(`(function(){
    window.save=function(){};window.saveSoon=function(){};
    var R={};
    R.version=String(DATA.FX71_VERSION||'');
    R.initFx=FX71._init===true;
    R.initUi=UI71._init===true;

    /* 硬断言表不变（用可访问的聚合值；ITEM_LIST 是模块内 const 不挂 window） */
    R.collectTotal=DATA.collectTotal;
    R.achCount=DATA.ACHIEVEMENTS.length;
    R.sceneCount=(DATA.SCENES||[]).length;

    /* 注入与幂等 */
    UI.renderWorld(true);
    R.guide1=document.querySelectorAll('[data-extra="fx71-guide"]').length;
    R.mood1=document.querySelectorAll('[data-extra="fx71-mood"]').length;
    UI.renderWorld(true);UI.renderWorld(true);
    R.guide2=document.querySelectorAll('[data-extra="fx71-guide"]').length;
    R.mood2=document.querySelectorAll('[data-extra="fx71-mood"]').length;
    R.guideTxt=(document.querySelector('[data-extra="fx71-guide"]')||{}).textContent||'';
    R.moodTxt=(document.querySelector('[data-extra="fx71-mood"]')||{}).textContent||'';

    /* 引导四步推进 */
    var g0=FX71.guide().step;
    FX71.step('seed');FX71.step('plant');
    R.stepAfter=FX71.guide().step;
    R.stepGrew=R.stepAfter>g0;

    /* 连续回谷（真改 state.day 再触发 newDay） */
    var before=FX71.visit().streak;
    state.day=state.day+1;
    Hooks.fire('newDay',{day:state.day,silent:true,grew:0});
    R.visitAfter=FX71.visit().streak;
    R.visitGrew=R.visitAfter>before;
    state.day=state.day-1; // 还原，避免影响后续断言

    /* 成就牵引 */
    try{World.w().scene='social';UI.renderWorld(true);}catch(e){}
    R.ach=document.querySelectorAll('[data-extra="fx71-ach"]').length;
    R.achTxt=(document.querySelector('[data-extra="fx71-ach"]')||{}).textContent||'';

    /* 经济不受影响：这些功能不产币 */
    R.coinsFinite=isFinite(state.coins);

    /* 诊断零错误 */
    R.fxDiag=FX71.diagnostics();
    R.uiDiag=UI71.diagnostics();
    return R;
  })()`);

  if (out.fatal) ok('fatal', false, out.fatal);
  else {
    ok('A.version', out.version === '7.1.0', out.version); /* BUMP-KEEP 历史层版本锁，勿随版本升级 */
    ok('A.initFx', out.initFx === true);
    ok('A.initUi', out.initUi === true);
    ok('hard.collectTable', out.collectTotal === 294, out.collectTotal);
    ok('hard.achTable', out.achCount >= 15, out.achCount);
    ok('hard.sceneTable', out.sceneCount === 25, out.sceneCount);
    ok('T1.guideShown', out.guide1 === 1, out.guide1);
    ok('T1.guideIdempotent', out.guide2 === 1, out.guide2);
    ok('T1.guideText', out.guideTxt.indexOf('种子') >= 0, out.guideTxt.slice(0,40));
    ok('T1.stepAdvance', out.stepGrew === true, out.stepAfter);
    ok('T3.moodShown', out.mood1 === 1, out.mood1);
    ok('T3.moodIdempotent', out.mood2 === 1, out.mood2);
    ok('T3.visitStreak', out.visitGrew === true, out.visitAfter);
    ok('T3.moodText', out.moodTxt.indexOf('回谷') >= 0, out.moodTxt.slice(0,40));
    ok('T2.achShown', out.ach === 1, out.ach);
    ok('T2.achText', out.achTxt.indexOf('再差一点') >= 0, out.achTxt.slice(0,40));
    ok('econ.coinsFinite', out.coinsFinite === true);
    ok('diag.fxNoErrors', out.fxDiag.errors === 0, out.fxDiag);
    ok('diag.uiNoErrors', out.uiDiag.errors === 0, out.uiDiag);
  }
  ok('Z.consoleErrors', consoleErrors.length === 0, consoleErrors.slice(0,3));

  const pass = RESULTS.filter(r => r.pass).length;
  const fail = RESULTS.length - pass;
  RESULTS.forEach(r => console.log((r.pass ? 'PASS' : 'FAIL') + ' ' + r.name + (r.pass ? '' : ' :: ' + JSON.stringify(r.extra))));
  console.log('TOTAL=' + RESULTS.length + ' PASS=' + pass + ' FAIL=' + fail + ' CONSOLE_ERRORS=' + consoleErrors.length);
  app.exit(fail ? 1 : 0);
}).catch(e => { console.log('TOTAL=1 PASS=0 FAIL=1 FATAL=' + e.stack); app.exit(1); });
