'use strict';
/* =========================================================
   regression81.js —— 歌姬脏档清洗回归（无版本升级）
   验证：divas[id] 非对象时重建、合法进度不误清、双伴侣与world79叠加、
   导入路径生效、幂等、无 console 错误。
   ========================================================= */
const { app, BrowserWindow } = require('electron');
const path = require('path'), os = require('os');
const wait = ms => new Promise(r => setTimeout(r, ms));
app.setPath('userData', path.join(os.tmpdir(), 'reg81-' + Date.now()));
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
    var R={}, did=(DATA.DIVAS&&DATA.DIVAS[0])?DATA.DIVAS[0].id:'tianyi';
    R.did=did;
    R.init=FX81._init===true;
    R.wraps=FX81.diagnostics().wraps;
    R.wrapped=typeof World.migrateWorld==='function' && !!World.migrateWorld._fx81Wrapped;
    R.contract=FX81.contract().divaShapeSafe===true && FX81.contract().migrateSanitize===true;
    // 叠加检查：world79 也包装了 migrateWorld
    R.stack=!!World.migrateWorld._fx81Wrapped && !!World.migrateWorld._fx79Wrapped;

    function importWith(val){
      var s=JSON.parse(buildSaveText());
      s.data.world.divas=s.data.world.divas||{};
      s.data.world.divas[did]=val;
      applyImport(JSON.stringify(s));
    }
    function probeOps(){
      var bad=[];
      try{ Diva.hearts(did); }catch(e){bad.push('hearts');}
      try{ Diva.status(did); }catch(e){bad.push('status');}
      try{ Diva.checkEvent(did,true); }catch(e){bad.push('checkEvent');}
      try{ Diva.pendingEvent(did); }catch(e){bad.push('pendingEvent');}
      return bad;
    }

    // 1) 四种脏类型都重建且接口不崩
    var allBad=[];
    ['garbage',123,[1,2],true].forEach(function(v){ importWith(v); allBad=allBad.concat(probeOps()); });
    R.dirtyBad=allBad;
    var r=Diva.rec(did);
    R.rebuilt=!!(r && typeof r==='object' && !Array.isArray(r) && Array.isArray(r.events));
    R.sanitized=FX81.diagnostics().sanitized;

    // 2) 合法进度不误清
    var s2=JSON.parse(buildSaveText());
    s2.data.world.divas[did]={hearts:8,events:[0,1],pending:null,confessed:true,
      lastListenDay:'x',listenCount:5,songs:{a:1}};
    applyImport(JSON.stringify(s2));
    var r2=Diva.rec(did);
    R.keep={hearts:r2.hearts,events:(r2.events||[]).join(','),confessed:r2.confessed,listenCount:r2.listenCount};

    // 3) 双伴侣叠加：world79 保留 divaPartner，world81 不破坏
    Wedding._fx14Patched=true;
    var s3=JSON.parse(buildSaveText());
    s3.data.world.partner='kui'; s3.data.world.divaPartner=did;
    s3.data.world.divas[did]={hearts:10,events:[],pending:null,confessed:true,songs:{}};
    applyImport(JSON.stringify(s3));
    var w=World.w();
    R.stackResult={partner:w.partner,diva:w.divaPartner,confessed:!!(w.divas[did]&&w.divas[did].confessed)};

    // 4) 幂等：多次 import 不重复污染
    var before=FX81.diagnostics().sanitized;
    importWith('dirty1'); importWith('dirty2');
    R.afterTwo=probeOps();
    R.errors=FX81.diagnostics().errors;
    return R;
  })()`);

  ok('A.init', out.init === true);
  ok('A.wraps', out.wraps === 1, out.wraps);
  ok('A.wrapped', out.wrapped === true);
  ok('A.contract', out.contract === true);
  ok('A.stack79', out.stack === true, out.stack);
  ok('B.dirtyNoCrash', Array.isArray(out.dirtyBad) && out.dirtyBad.length === 0, out.dirtyBad);
  ok('B.rebuilt', out.rebuilt === true, out.rebuilt);
  ok('B.sanitized', typeof out.sanitized === 'number' && out.sanitized >= 4, out.sanitized);
  ok('C.keepHearts', out.keep && out.keep.hearts === 8, out.keep);
  ok('C.keepEvents', out.keep && out.keep.events === '0,1', out.keep);
  ok('C.keepConfessed', out.keep && out.keep.confessed === true, out.keep);
  ok('C.keepListen', out.keep && out.keep.listenCount === 5, out.keep);
  ok('D.stackPartner', out.stackResult && out.stackResult.partner === 'kui', out.stackResult);
  ok('D.stackDiva', out.stackResult && out.stackResult.diva === out.did, out.stackResult);
  ok('D.stackConfessed', out.stackResult && out.stackResult.confessed === true, out.stackResult);
  ok('E.idempotent', Array.isArray(out.afterTwo) && out.afterTwo.length === 0, out.afterTwo);
  ok('F.noErrors', out.errors === 0, out.errors);
  ok('G.consoleClean', consoleErrors.length === 0, consoleErrors.slice(0,3));

  const total = RESULTS.length, pass = RESULTS.filter(r=>r.pass).length;
  RESULTS.forEach(r => console.log((r.pass?'PASS ':'FAIL ')+r.name+(r.extra!==undefined?' :: '+JSON.stringify(r.extra):'')));
  console.log('TOTAL='+total+' PASS='+pass+' FAIL='+(total-pass)+' CONSOLE_ERRORS='+consoleErrors.length);
  app.exit(pass===total ? 0 : 1);
}).catch(e => { console.error(e); app.exit(1); });
