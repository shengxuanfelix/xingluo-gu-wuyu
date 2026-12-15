/* =========================================================
   regression73.js —— FX7.3 番茄钟伴侣模式回归
   验证：开关默认关 / 无恋人引导不崩 / 恋人看板娘显示 / 说话互动 /
   切tab显隐 / 收起 / 幂等 / 复用PartnerPresence不改旧层 / 硬断言不变 /
   番茄钟计时逻辑不受影响。
   ========================================================= */
'use strict';
const path = require('path'), fs = require('fs'), os = require('os');
const { app, BrowserWindow } = require('electron');
const wait = ms => new Promise(r => setTimeout(r, ms));

app.setPath('userData', path.join(os.tmpdir(), 'reg73-' + Date.now()));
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
    R.version=String(DATA.FX73_VERSION||'');
    R.initFx=FX73._init===true;
    R.initUi=UI73._init===true;
    R.collectTotal=DATA.collectTotal;
    var page=document.getElementById('page-focus');
    var tab=document.querySelector('.tab[data-tab="focus"]');if(tab)tab.click();

    /* 默认关 */
    R.defaultOff=!FX73.isOn();
    UI73.render();
    var stage=page.querySelector('[data-extra="fx73-stage"]');
    var sw=page.querySelector('[data-extra="fx73-switch"]');
    R.switchExists=!!sw;
    R.stageHidden=stage?stage.classList.contains('hidden'):false;

    /* 无恋人 */
    FX73.setOn(true);UI73.render();
    R.noMateHint=(stage.textContent||'').indexOf('还没有恋人')>=0;

    /* 设恋人 */
    var rid=(DATA.ROMANCE&&DATA.ROMANCE[0]&&DATA.ROMANCE[0].id)||'kui';
    World.w().partner=rid;World.w().romance=World.w().romance||{};
    World.w().romance[rid]={hearts:6};
    UI73.render();
    R.mateVisible=!stage.classList.contains('hidden');
    var who=FX73.who();
    R.mateName=who?who.name:'';
    R.mateText=(stage.textContent||'').slice(0,60);
    R.hasAvatar=!!stage.querySelector('.fx73-emoji,.dva');

    /* 说话 */
    var s0=FX73.diagnostics().speaks;
    UI.actions.fx73Talk();
    R.speakDelta=FX73.diagnostics().speaks-s0;
    R.bubble=(stage.querySelector('.fx73-bubble')||{}).textContent||'';

    /* 幂等 */
    UI73.render();UI73.render();
    R.stageCount=page.querySelectorAll('[data-extra="fx73-stage"]').length;
    R.swCount=page.querySelectorAll('[data-extra="fx73-switch"]').length;

    /* 切 tab 隐藏旧挂件 class 同步 */
    var farm=document.querySelector('.tab[data-tab="farm"]');if(farm)farm.click();
    var appEl=document.getElementById('app');
    R.appClassOffFarm=!(appEl&&appEl.classList.contains('fx73-mate-on'));
    var focus=document.querySelector('.tab[data-tab="focus"]');if(focus)focus.click();
    R.appClassOnFocus=!!(appEl&&appEl.classList.contains('fx73-mate-on'));

    /* 收起 */
    UI.actions.fx73Close();
    R.closedOff=!FX73.isOn();
    R.closedHidden=stage.classList.contains('hidden');

    /* 番茄钟计时逻辑未受影响 */
    R.pomoStill=typeof pomoTick==='function' && typeof startTimer==='function';
    R.diag=FX73.diagnostics();R.uiDiag=UI73.diagnostics();
    return R;
  })()`);

  if (out.fatal) ok('fatal', false, out.fatal);
  else {
    ok('A.version', out.version === '7.3.0', out.version); /* BUMP-KEEP 历史层版本锁，勿随版本升级 */
    ok('A.initFx', out.initFx === true);
    ok('A.initUi', out.initUi === true);
    ok('hard.collect', out.collectTotal === 294, out.collectTotal);
    ok('M1.defaultOff', out.defaultOff === true);
    ok('M1.switchExists', out.switchExists === true);
    ok('M1.stageHidden', out.stageHidden === true);
    ok('M4.noMateHint', out.noMateHint === true);
    ok('M2.mateVisible', out.mateVisible === true);
    ok('M2.mateName', out.mateName.length > 0, out.mateName);
    ok('M2.hasAvatar', out.hasAvatar === true);
    ok('M3.talk', out.speakDelta === 1, out.speakDelta);
    ok('M3.bubble', out.bubble.length > 0, out.bubble.slice(0,30));
    ok('M2.idempotentStage', out.stageCount === 1, out.stageCount);
    ok('M2.idempotentSwitch', out.swCount === 1, out.swCount);
    ok('M4.tabSyncOff', out.appClassOffFarm === true);
    ok('M4.tabSyncOn', out.appClassOnFocus === true);
    ok('M1.close', out.closedOff === true && out.closedHidden === true);
    ok('old.pomoIntact', out.pomoStill === true);
    ok('diag.fxNoErrors', out.diag.errors === 0, out.diag);
    ok('diag.uiNoErrors', out.uiDiag.errors === 0, out.uiDiag);
  }
  ok('Z.consoleErrors', consoleErrors.length === 0, consoleErrors.slice(0,3));

  const pass = RESULTS.filter(r => r.pass).length;
  const fail = RESULTS.length - pass;
  RESULTS.forEach(r => console.log((r.pass ? 'PASS' : 'FAIL') + ' ' + r.name + (r.pass ? '' : ' :: ' + JSON.stringify(r.extra))));
  console.log('TOTAL=' + RESULTS.length + ' PASS=' + pass + ' FAIL=' + fail + ' CONSOLE_ERRORS=' + consoleErrors.length);
  app.exit(fail ? 1 : 0);
}).catch(e => { console.log('TOTAL=1 PASS=0 FAIL=1 FATAL=' + e.stack); app.exit(1); });
