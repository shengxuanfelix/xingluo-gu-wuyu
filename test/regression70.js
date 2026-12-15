/* =========================================================
   regression70.js —— FX7.0 全游戏 Bug 修复回归
   验证 5 项确证修复由红转绿 + 无副作用 + 旧契约不破坏：
     F1 肥料成熟/未浇水不白扣，正常生长照常扣
     F2 harvestBy 脏档清洗
     F3 fx64DotClose 死标记清除（圆点关闭功能不变）
     F4 存储健康检查可用
     F5 离线 lastTick 未来值归一
   ========================================================= */
'use strict';
const path = require('path'), fs = require('fs'), os = require('os');
const { app, BrowserWindow } = require('electron');
const wait = ms => new Promise(r => setTimeout(r, ms));

app.setPath('userData', path.join(os.tmpdir(), 'reg70-' + Date.now()));
const RESULTS = [];
function ok(name, cond, extra){ RESULTS.push({ name, pass:!!cond, extra }); }

app.whenReady().then(async () => {
  const consoleErrors = [];
  const win = new BrowserWindow({ width:480, height:760, show:false,
    webPreferences:{ contextIsolation:false, nodeIntegration:false } });
  win.webContents.on('console-message', (e, level, message) => {
    const m = String(message || '');
    if (level >= 2 && m.indexOf('Security Warning') < 0 && m.trim() && !/favicon|Not allowed|CSP/i.test(m))
      consoleErrors.push(m.slice(0,160));
  });
  await win.loadFile(path.join(__dirname, '..', 'index.html'));
  await wait(2300);

  const out = await win.webContents.executeJavaScript(`(function(){
    window.save=function(){};window.saveSoon=function(){};
    var R={};
    R.version=String(DATA.FX70_VERSION||'');
    R.init=FX70._init||{};
    R.diag0=FX70.diagnostics();

    var cropKey=Object.keys(CROP_MAP)[0],cd=CROP_MAP[cropKey].days;
    // F1a 成熟地块不扣肥
    state.plots=[];state.plots[0]={crop:cropKey,growth:cd,watered:true,fert:3};
    advanceDay(true);
    R.F1_mature=state.plots[0].fert;
    // F1b 正常生长照常扣
    state.plots=[];state.plots[0]={crop:cropKey,growth:0,watered:true,fert:3};
    advanceDay(true);
    R.F1_grow_fert=state.plots[0].fert;
    R.F1_grow_growth=state.plots[0].growth;
    // F1c 未浇水不扣肥
    state.plots=[];state.plots[0]={crop:cropKey,growth:0,watered:false,fert:3};
    advanceDay(true);
    R.F1_dry=state.plots[0].fert;

    // F2 脏 harvestBy
    var b={day:5,coins:100,harvestBy:null,chickens:[],plots:[],notes:[],todos:[],doneLog:[],seeds:{},world:{}};
    R.F2_result=JSON.stringify(sanitizeLoadedState(b).harvestBy);
    // F2b 合法 harvestBy 保留
    var b3={day:5,coins:100,harvestBy:{carrot:7},chickens:[],plots:[],notes:[],todos:[],doneLog:[],seeds:{},world:{}};
    R.F2_keep=JSON.stringify(sanitizeLoadedState(b3).harvestBy);

    // F3 死标记
    R.F3_remaining=document.querySelectorAll('.dots i[data-act="fx64DotClose"]').length;
    R.F3_removed=UI70.diagnostics().marksRemoved;
    R.F3_dots=document.querySelectorAll('.dots i').length;

    // F5 lastTick 归一
    var b2={day:5,coins:100,lastTick:Date.now()+999999999,harvestBy:{},chickens:[],plots:[],notes:[],todos:[],doneLog:[],seeds:{},world:{}};
    sanitizeLoadedState(b2);
    R.F5_normalized=b2.lastTick<=Date.now()+100;

    // F4 存储健康
    R.F4_storageOK=FX70.storageOK===true;

    // 旧契约：核心状态仍可用
    R.old_day=state.day;
    R.old_coinsFinite=isFinite(state.coins);
    R.old_hasChickens=Array.isArray(state.chickens);
    return R;
  })()`);

  if (out.fatal){ ok('fatal', false, out.fatal); }
  else {
    ok('A.version', out.version === '7.0.0', out.version); /* BUMP-KEEP 历史层版本锁，勿随版本升级 */
    ok('A.initSanitize', out.init.sanitize === true);
    ok('A.initAdvance', out.init.advance === true);
    ok('A.initStorage', out.init.storage === true);
    ok('F1.matureNoDeduct', out.F1_mature === 3, out.F1_mature);
    ok('F1.growingDeduct', out.F1_grow_fert === 2, out.F1_grow_fert);
    ok('F1.growingGrows', out.F1_grow_growth > 0, out.F1_grow_growth);
    ok('F1.dryNoDeduct', out.F1_dry === 3, out.F1_dry);
    ok('F2.nullCleaned', out.F2_result === '{}', out.F2_result);
    ok('F2.validKept', out.F2_keep === '{"carrot":7}', out.F2_keep);
    ok('F3.noDeadMark', out.F3_remaining === 0, out.F3_remaining);
    ok('F3.dotsIntact', out.F3_dots >= 3, out.F3_dots);
    ok('F5.lastTickNorm', out.F5_normalized === true);
    ok('F4.storageOK', out.F4_storageOK === true);
    ok('old.coinsFinite', out.old_coinsFinite === true);
    ok('old.chickensArray', out.old_hasChickens === true);
  }
  ok('Z.consoleErrors', consoleErrors.length === 0, consoleErrors.slice(0,3));

  const pass = RESULTS.filter(r => r.pass).length;
  const fail = RESULTS.length - pass;
  RESULTS.forEach(r => console.log((r.pass ? 'PASS' : 'FAIL') + ' ' + r.name + (r.pass ? '' : ' :: ' + JSON.stringify(r.extra))));
  console.log('TOTAL=' + RESULTS.length + ' PASS=' + pass + ' FAIL=' + fail + ' CONSOLE_ERRORS=' + consoleErrors.length);
  app.exit(fail ? 1 : 0);
}).catch(e => { console.log('TOTAL=1 PASS=0 FAIL=1 FATAL=' + e.stack); app.exit(1); });
