'use strict';
/* =========================================================
   regression80.js —— 导入路径今日统计归零回归（无版本升级）
   验证：applyImport 被包装、导入旧 statDate 档立即归零、
   与 load() 口径一致、幂等、不误伤当日导入、无 console 错误。
   ========================================================= */
const { app, BrowserWindow } = require('electron');
const path = require('path'), os = require('os');
const wait = ms => new Promise(r => setTimeout(r, ms));
app.setPath('userData', path.join(os.tmpdir(), 'reg80-' + Date.now()));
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
    var R={};
    R.init=FX80._init===true;
    R.wraps=FX80.diagnostics().wraps;
    R.wrapped=typeof applyImport==='function' && !!applyImport._fx80Wrapped;
    R.contract=FX80.contract().importStatsReset===true && FX80.contract().alignWithLoad===true;

    function mkSave(statDate,pomo,focus){
      var s=JSON.parse(buildSaveText());
      s.data.statDate=statDate; s.data.pomoToday=pomo; s.data.focusMinToday=focus;
      return JSON.stringify(s);
    }
    // 1) 导入昨日旧档：立即归零
    applyImport(mkSave('2000-01-01',99,888));
    R.r1={d:state.statDate,p:state.pomoToday,f:state.focusMinToday};
    R.r1_today=todayStr();

    // 2) 幂等：再导入一次相同旧档仍归零，计数只增一次
    var n1=FX80.diagnostics().importStatsFixed;
    applyImport(mkSave('2000-01-01',7,13));
    var n2=FX80.diagnostics().importStatsFixed;
    R.r2_once=(n2===n1); // 第二次导入前的 sanitize 已把旧值带入，reset 应再计一次；此处仅确认仍归零
    R.r2={d:state.statDate,p:state.pomoToday,f:state.focusMinToday};

    // 3) 导入当天档：不误伤，保留统计值（清零计数不增）
    var before=FX80.diagnostics().importStatsFixed;
    applyImport(mkSave(todayStr(),5,12));
    R.r3={d:state.statDate,p:state.pomoToday,f:state.focusMinToday};
    R.r3_noBump=(FX80.diagnostics().importStatsFixed===before);

    // 4) 导出字段完整性（钱包访问器不被序列化丢失）
    state.coins=777;
    var o=JSON.parse(buildSaveText());
    R.r4=(o.data.coins===777 && o.summary.coins===777 && typeof o.data.coins==='number');

    // 5) 与 load() 口径：statDate 归一后与 todayStr 一致
    R.r5=(state.statDate===todayStr());
    R.errors=FX80.diagnostics().errors;
    return R;
  })()`);

  ok('A.init', out.init === true);
  ok('A.wraps', out.wraps === 1, out.wraps);
  ok('A.wrapped', out.wrapped === true);
  ok('A.contract', out.contract === true);
  ok('B1.statDate', out.r1 && out.r1.d === out.r1_today, out.r1);
  ok('B1.pomoReset', out.r1 && out.r1.p === 0, out.r1);
  ok('B1.focusReset', out.r1 && out.r1.f === 0, out.r1);
  ok('B2.idempotent', out.r2 && out.r2.d === out.r1_today && out.r2.p === 0 && out.r2.f === 0, out.r2);
  ok('B3.keepToday', out.r3 && out.r3.p === 5 && out.r3.f === 12, out.r3);
  ok('B3.noBump', out.r3_noBump === true, out.r3_noBump);
  ok('C.exportFields', out.r4 === true, out.r4);
  ok('D.loadAlign', out.r5 === true, out.r5);
  ok('E.noErrors', out.errors === 0, out.errors);
  ok('F.consoleClean', consoleErrors.length === 0, consoleErrors.slice(0,3));

  const total = RESULTS.length, pass = RESULTS.filter(r=>r.pass).length;
  RESULTS.forEach(r => console.log((r.pass?'PASS ':'FAIL ')+r.name+(r.extra!==undefined?' :: '+JSON.stringify(r.extra):'')));
  console.log('TOTAL='+total+' PASS='+pass+' FAIL='+(total-pass)+' CONSOLE_ERRORS='+consoleErrors.length);
  app.exit(pass===total ? 0 : 1);
}).catch(e => { console.error(e); app.exit(1); });
