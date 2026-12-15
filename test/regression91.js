'use strict';
/* FX8.3 一致性加固（R91）：孤儿里程碑标记校验（导入脏档足迹数不足却带_m标记） */
const path = require('path'), os = require('os');
const { app, BrowserWindow } = require('electron');
app.setPath('userData', path.join(os.tmpdir(), 'fxreg91-' + Date.now()));
const wait = ms => new Promise(r => setTimeout(r, ms));
let PASS = 0, FAIL = 0;
function ok(name, cond, info){ if (cond) { PASS++; console.log('PASS ' + name); } else { FAIL++; console.log('FAIL ' + name + ' ' + JSON.stringify(info)); } }

app.whenReady().then(async () => {
  const win = new BrowserWindow({ width:480, height:760, show:false, webPreferences:{ contextIsolation:false, nodeIntegration:false } });
  let consoleErrors = 0;
  win.webContents.on('console-message', (e, level) => { if (level === 3) consoleErrors++; });
  await win.loadFile(path.join(__dirname, '..', 'index.html'));
  await wait(2200);
  const o = await win.webContents.executeJavaScript(`(function(){
    window.save=function(){}; window.saveSoon=function(){};
    var R={};
    function imp(fn){ var s=JSON.parse(buildSaveText()); fn(s.data); applyImport(JSON.stringify(s)); }
    // A 孤儿标记：只有 _ms5，无足迹 -> 徽章0、标记被清
    imp(function(d){ d.world._fx83Foot={_ms5:1}; });
    R.orphan={got:FX83.milestonesGot().length,mark:FX83.foot()._ms5,seen:FX83.seenCount()};
    UI.renderWorld(true);
    var h=document.querySelector('[data-extra="fx83-foot"]');
    R.orphanBadges=h?h.querySelectorAll('.fx83-badge').length:-1;
    // B 足额标记：5处足迹 + _ms5 -> 徽章1、标记保留
    var foot={}; DATA.SCENES.slice(0,5).forEach(function(s){ foot[s.id]={day:1,at:Date.now()}; }); foot._ms5=1;
    imp(function(d){ d.world._fx83Foot=foot; });
    R.legit={got:FX83.milestonesGot().length,mark:FX83.foot()._ms5,seen:FX83.seenCount()};
    UI.renderWorld(true);
    var h2=document.querySelector('[data-extra="fx83-foot"]');
    R.legitBadges=h2?h2.querySelectorAll('.fx83-badge').length:-1;
    // C 部分足额：3处足迹 + _ms5(需5) -> 标记清除
    var foot2={}; DATA.SCENES.slice(0,3).forEach(function(s){ foot2[s.id]={day:1,at:Date.now()}; }); foot2._ms5=1;
    imp(function(d){ d.world._fx83Foot=foot2; });
    R.partial={got:FX83.milestonesGot().length,mark:FX83.foot()._ms5,seen:FX83.seenCount()};
    // D 幂等：多次读取不再重复计数
    var c0=FX83.diagnostics().cleaned;
    FX83.milestonesGot(); FX83.milestonesGot();
    R.idempotent=(FX83.diagnostics().cleaned===c0);
    R.errors=FX83.diagnostics().errors+UI83.diagnostics().errors+FX88UI.diagnostics().errors;
    return R;
  })()`);
  ok('A.orphanCleared', o.orphan && o.orphan.got === 0 && o.orphan.mark === undefined && o.orphanBadges === 0, o);
  ok('B.legitKept', o.legit && o.legit.got === 1 && o.legit.mark === 1 && o.legit.seen === 5 && o.legitBadges === 1, o);
  ok('C.partialCleared', o.partial && o.partial.got === 0 && o.partial.mark === undefined && o.partial.seen === 3, o.partial);
  ok('D.idempotent', o.idempotent === true, o.idempotent);
  ok('E.noErrors', o.errors === 0 && consoleErrors === 0, [o.errors, consoleErrors]);
  console.log('TOTAL=' + (PASS + FAIL) + ' PASS=' + PASS + ' FAIL=' + FAIL + ' CONSOLE_ERRORS=' + consoleErrors);
  app.exit(FAIL ? 1 : 0);
}).catch(e => { console.error('FATAL', e); app.exit(1); });
