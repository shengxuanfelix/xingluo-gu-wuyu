'use strict';
/* FX8.2 扩展（R93）：casino.plays 字符串污染 + season.seen 字符串展开成数字键 */
const path = require('path'), os = require('os');
const { app, BrowserWindow } = require('electron');
app.setPath('userData', path.join(os.tmpdir(), 'fxreg93-' + Date.now()));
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
    // A casino.plays 字符串 -> 0，后续 +1 不拼接
    imp(function(d){ d.world.casino={chips:500,plays:'abc',day:'',boughtToday:0,won:0,lost:0,streak:0,pityWins:0,prizes:{}}; });
    var c=World.w().casino;
    R.playsType=typeof c.plays;
    c.plays=(c.plays||0)+1;
    R.playsAfter={type:typeof c.plays,val:c.plays};
    // B season.seen 字符串 -> 数字键被清，只剩真实节气键
    imp(function(d){ d.world.season={seen:'abcdef',today:'',termId:'',festId:'',festSeen:'xyz',tomorrow:'sun',hist:[]}; });
    var sn=World.w().season.seen||{};
    var keys=Object.keys(sn);
    R.seen={digitKeys:keys.filter(function(k){return /^\\d+$/.test(k);}).length,keys:keys.slice(0,8)};
    var fs=World.w().season.festSeen||{};
    R.festSeen={digitKeys:Object.keys(fs).filter(function(k){return /^\\d+$/.test(k);}).length};
    // C 合法数据不误清：真实节气键 + 合法 plays
    imp(function(d){ d.world.casino.plays=7; d.world.season.seen={daxue:3,lichun:1}; d.world.season.festSeen={spring:2}; });
    R.legit={plays:World.w().casino.plays,seen:JSON.parse(JSON.stringify(World.w().season.seen)),
      fest:JSON.parse(JSON.stringify(World.w().season.festSeen))};
    R.ecoFixed=FX82.diagnostics().ecoFixed;
    R.errors=FX82.diagnostics().errors+FX83.diagnostics().errors;
    return R;
  })()`);
  ok('A.playsCleaned', o.playsType === 'number' && o.playsAfter && o.playsAfter.type === 'number' && o.playsAfter.val === 1, o);
  ok('B.seenDigitCleared', o.seen && o.seen.digitKeys === 0, o.seen);
  ok('B2.festSeenCleared', o.festSeen && o.festSeen.digitKeys === 0, o.festSeen);
  ok('C.legitKept', o.legit && o.legit.plays === 7 && o.legit.seen && o.legit.seen.daxue === 3 && o.legit.seen.lichun === 1 && o.legit.fest && o.legit.fest.spring === 2, o.legit);
  ok('D.cleanedCount', o.ecoFixed >= 2, o.ecoFixed);
  ok('E.noErrors', o.errors === 0 && consoleErrors === 0, [o.errors, consoleErrors]);
  console.log('TOTAL=' + (PASS + FAIL) + ' PASS=' + PASS + ' FAIL=' + FAIL + ' CONSOLE_ERRORS=' + consoleErrors);
  app.exit(FAIL ? 1 : 0);
}).catch(e => { console.error('FATAL', e); app.exit(1); });
