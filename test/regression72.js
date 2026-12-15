/* =========================================================
   regression72.js —— FX7.2 归来状态面板回归
   验证：四类状态聚合（宠物产出/孵蛋/派遣/酒桶）纯读 /
   可收高亮角标 / 进行中倒计时不高亮 / 展开清单 / 直达场景 /
   幂等 / 隐藏空态 / 不调用领取函数不产币 / 硬断言表不变。
   ========================================================= */
'use strict';
const path = require('path'), fs = require('fs'), os = require('os');
const { app, BrowserWindow } = require('electron');
const wait = ms => new Promise(r => setTimeout(r, ms));

app.setPath('userData', path.join(os.tmpdir(), 'reg72-' + Date.now()));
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
    R.version=String(DATA.FX72_VERSION||'');
    R.initFx=FX72._init===true;
    R.initUi=UI72._init===true;
    R.collectTotal=DATA.collectTotal;
    var coinsBefore=state.coins;

    /* 空态隐藏 */
    UI.renderWorld(true);
    var host=document.querySelector('[data-extra="fx72-panel"]');
    R.hostExists=!!host;
    R.emptyHidden=host?host.classList.contains('hidden'):false;

    /* 构造四类可收 */
    var w=World.w(),pid=Object.keys(DATA.PETS)[0];
    w.pets={};w.pets[pid]={id:pid,name:'测试',produceAt:Date.now()-1000,
      job:{target:'mine',end:Date.now()-1000,ready:true},skills:{speed:0},hungry:80};
    w.eggs=[{tier:1,start:Date.now()-999999,minutes:1,notified:false}];
    w.barrels=[{rid:(DATA.BREW&&DATA.BREW[0]&&DATA.BREW[0].id)||'x',start:Date.now()-999999,minutes:1,notified:false}];
    var scan=FX72.scan();
    R.keys=scan.map(function(x){return x.key;}).sort().join(',');
    R.readyN=scan.filter(function(x){return x.ready;}).length;
    R.readOnly=(state.coins===coinsBefore); // 纯读不产币

    UI72.render();
    R.hot=host.classList.contains('hot');
    R.badge=!!document.querySelector('.fx72-badge');
    R.sum=(document.querySelector('.fx72-sum')||{}).textContent||'';
    UI.actions.fx72Toggle();
    R.rows=document.querySelectorAll('.fx72-row').length;
    R.readyRows=document.querySelectorAll('.fx72-row.ready').length;
    R.sceneActs=[].slice.call(document.querySelectorAll('.fx72-row.ready')).map(function(x){return x.getAttribute('data-id');}).sort().join(',');

    /* 幂等 */
    UI.renderWorld(true);UI.renderWorld(true);
    R.panelCount=document.querySelectorAll('[data-extra="fx72-panel"]').length;

    /* 进行中态：无可收不高亮 */
    w.pets={};w.pets[pid]={id:pid,name:'测试',produceAt:Date.now()+30*60000,skills:{speed:0},hungry:80};
    w.eggs=[];w.barrels=[];
    UI72.render();
    R.midHot=host.classList.contains('hot');
    R.midSum=(document.querySelector('.fx72-sum')||{}).textContent||'';
    UI.actions.fx72Toggle(); // 收起
    R.midBadge=!!document.querySelector('.fx72-badge');

    R.fxDiag=FX72.diagnostics();
    R.uiDiag=UI72.diagnostics();
    return R;
  })()`);

  if (out.fatal) ok('fatal', false, out.fatal);
  else {
    ok('A.version', out.version === '7.2.0', out.version); /* BUMP-KEEP 历史层版本锁，勿随版本升级 */
    ok('A.initFx', out.initFx === true);
    ok('A.initUi', out.initUi === true);
    ok('hard.collect', out.collectTotal === 294, out.collectTotal);
    ok('empty.hidden', out.emptyHidden === true, out.emptyHidden);
    ok('scan.fourKinds', out.keys === 'barrelReady,eggReady,jobReady,petReady', out.keys);
    ok('scan.allReady', out.readyN === 4, out.readyN);
    ok('scan.readOnly', out.readOnly === true);
    ok('ui.hot', out.hot === true);
    ok('ui.badge', out.badge === true);
    ok('ui.summary', out.sum.indexOf('4 件可收') >= 0, out.sum.slice(0,40));
    ok('ui.rows', out.rows === 4, out.rows);
    ok('ui.readyRows', out.readyRows === 4, out.readyRows);
    ok('ui.sceneTargets', out.sceneActs === 'cellar,pethome,pethome,pethome', out.sceneActs);
    ok('ui.idempotent', out.panelCount === 1, out.panelCount);
    ok('mid.notHot', out.midHot === false, out.midHot);
    ok('mid.noBadge', out.midBadge === false, out.midBadge);
    ok('mid.noDuplicateMinute', out.midSum.indexOf('分钟 分钟') < 0, out.midSum.slice(0,40));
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
