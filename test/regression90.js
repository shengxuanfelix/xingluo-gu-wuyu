'use strict';
/* FX8.3 清洗加固（R90）：足迹/里程碑天数上限 + at 时间戳脏值，导入路径可达 */
const path = require('path'), os = require('os');
const { app, BrowserWindow } = require('electron');
app.setPath('userData', path.join(os.tmpdir(), 'fxreg90-' + Date.now()));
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
    var day=state.day;
    // A 里程碑未来天数 -> 删除
    imp(function(d){ d.world._fx83Foot={_ms5:99999}; });
    R.msFuture=FX83.foot()._ms5;
    R.msGotFuture=(FX83.milestonesGot().length===0);
    // B at 字符串 -> 只清 at，保留条目
    imp(function(d){ d.world._fx83Foot={town:{day:1,at:'__bad__'}}; });
    R.atStr={town:FX83.foot().town,seen:FX83.seenCount()};
    // C 里程碑 0/负 -> 删除（既有行为）
    imp(function(d){ d.world._fx83Foot={_ms5:0,_ms15:-3}; });
    R.msZero={m5:FX83.foot()._ms5,m15:FX83.foot()._ms15};
    // D 足迹未来天数 -> 删除整条
    imp(function(d){ d.world._fx83Foot={town:{day:9999,at:Date.now()}}; });
    R.dayFuture=FX83.foot().town;
    // E at 负数 -> 只清 at
    imp(function(d){ d.world._fx83Foot={town:{day:1,at:-5}}; });
    R.atNeg=FX83.foot().town;
    // F 合法数据不误清：5处足迹(满足_ms5阈值)，day=当前，at=现在，里程碑=当前
    var now=Date.now();var foot={};
    DATA.SCENES.slice(0,5).forEach(function(sc){ foot[sc.id]={day:day,at:now}; });foot._ms5=day;
    imp(function(d){ d.world._fx83Foot=foot; });
    R.keep={town:FX83.foot().town,ms:FX83.foot()._ms5,got:FX83.milestonesGot().length,seen:FX83.seenCount()};
    R.errors=FX83.diagnostics().errors+UI83.diagnostics().errors+FX88UI.diagnostics().errors;
    return R;
  })()`);
  ok('A.msFutureCleared', o.msFuture === undefined && o.msGotFuture === true, o);
  ok('B.atStrCleaned', o.atStr && o.atStr.town && o.atStr.town.day === 1 && o.atStr.town.at === undefined && o.atStr.seen === 1, o.atStr);
  ok('C.msNonPositive', o.msZero && o.msZero.m5 === undefined && o.msZero.m15 === undefined, o.msZero);
  ok('D.dayFutureCleared', o.dayFuture === undefined, o.dayFuture);
  ok('E.atNegCleaned', o.atNeg && o.atNeg.day === 1 && o.atNeg.at === undefined, o.atNeg);
  ok('F.legitKept', o.keep && o.keep.town && o.keep.town.day >= 1 && o.keep.town.at > 0 && o.keep.ms >= 1 && o.keep.got === 1 && o.keep.seen === 5, o.keep);
  ok('G.noErrors', o.errors === 0 && consoleErrors === 0, [o.errors, consoleErrors]);
  console.log('TOTAL=' + (PASS + FAIL) + ' PASS=' + PASS + ' FAIL=' + FAIL + ' CONSOLE_ERRORS=' + consoleErrors);
  app.exit(FAIL ? 1 : 0);
}).catch(e => { console.error('FATAL', e); app.exit(1); });
