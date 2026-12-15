'use strict';
/* =========================================================
   regression84.js —— 诊断聚合门面回归（纯只读，零副作用）
   聚合数量/错误计数/异常捕获/只读性/自身纳入/无 console 错误。
   ========================================================= */
const { app, BrowserWindow } = require('electron');
const path = require('path'), os = require('os');
const wait = ms => new Promise(r => setTimeout(r, ms));
app.setPath('userData', path.join(os.tmpdir(), 'reg84-' + Date.now()));
const R=[]; const ok=(n,c,x)=>R.push({n,pass:!!c,x:x===undefined?undefined:x});

app.whenReady().then(async () => {
  const win=new BrowserWindow({width:480,height:760,show:false,
    webPreferences:{contextIsolation:false,nodeIntegration:false}});
  const errs=[];
  win.webContents.on('console-message',(e,l,m)=>{const s=String(m||'');if((l===2||l===3)&&s.trim()&&!/Security Warning|Not allowed|favicon|CSP/i.test(s))errs.push(s);});
  await win.loadFile(path.join(__dirname,'..','index.html'));
  await wait(2400);
  const o=await win.webContents.executeJavaScript(`(function(){
    window.save=function(){};window.saveSoon=function(){};
    var O={};
    O.init=FXDiag._init===true;
    O.contract=FXDiag.contract().readOnly===true&&FXDiag.contract().aggregate===true;
    O.wrappers=FXDiag.contract().wrappers;
    var a=FXDiag.all();
    O.count=a.count;
    O.hasCore=['FX79','FX80','FX81','FX82','FX83'].every(k=>k in a.modules);
    O.hasUI=['UI71','UI72','UI75','UI83'].every(k=>k in a.modules);
    O.selfIncluded=!!a.modules.FXDiag;
    O.totalErrors=a.totalErrors;
    O.failed=a.failed;
    O.errorCount=FXDiag.errorCount();
    // 只读性：调用前后 state 不变
    var snap=JSON.stringify({d:state.day,c:state.coins,s:World.w().scene});
    FXDiag.all(); FXDiag.errorCount();
    O.readOnly=snap===JSON.stringify({d:state.day,c:state.coins,s:World.w().scene});
    // 异常捕获：注入一个会抛错的 diagnostics 对象
    globalThis.__FXBadDiag={diagnostics:function(){throw new Error('boom');}};
    var b=FXDiag.all();
    O.caught=b.failed.some(x=>x.indexOf('__FXBadDiag')>=0);
    delete globalThis.__FXBadDiag;
    var c=FXDiag.all();
    O.cleanAfter=c.failed.length===0;
    return O;
  })()`);

  ok('A.init',o.init===true);
  ok('A.contract',o.contract===true);
  ok('A.noWrappers',o.wrappers===0,o.wrappers);
  ok('B.count',o.count>=30,o.count);
  ok('B.hasWorldLayers',o.hasCore===true,o.hasCore);
  ok('B.hasUILayers',o.hasUI===true,o.hasUI);
  ok('B.selfIncluded',o.selfIncluded===true,o.selfIncluded);
  ok('C.zeroErrors',o.totalErrors===0&&o.errorCount===0,{t:o.totalErrors,e:o.errorCount});
  ok('D.readOnly',o.readOnly===true,o.readOnly);
  ok('E.caughtThrow',o.caught===true,o.caught);
  ok('E.cleanAfter',o.cleanAfter===true,o.cleanAfter);
  ok('F.consoleClean',errs.length===0,errs.slice(0,3));

  const total=R.length,pass=R.filter(r=>r.pass).length;
  R.forEach(r=>console.log((r.pass?'PASS ':'FAIL ')+r.n+(r.x!==undefined?' :: '+JSON.stringify(r.x):'')));
  console.log('TOTAL='+total+' PASS='+pass+' FAIL='+(total-pass)+' CONSOLE_ERRORS='+errs.length);
  app.exit(pass===total?0:1);
}).catch(e=>{console.error(e);app.exit(1);});
