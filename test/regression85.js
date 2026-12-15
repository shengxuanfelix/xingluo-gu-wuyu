'use strict';
/* =========================================================
   regression85.js —— migrate 清洗契约门面回归（纯只读）
   契约声明/运行时核对/负向缺标记检测/只读性/无 console 错误。
   ========================================================= */
const { app, BrowserWindow } = require('electron');
const path = require('path'), os = require('os');
const wait = ms => new Promise(r => setTimeout(r, ms));
app.setPath('userData', path.join(os.tmpdir(), 'reg85-' + Date.now()));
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
    var O={},c=FXMigrate.contract();
    O.init=FXMigrate._init===true;
    O.readonly=c.readOnly===true&&c.wrappers===0;
    O.migrateIds=c.migrate.map(x=>x.id).join(',');
    O.importIds=c.importChain.map(x=>x.id).join(',');
    var v=FXMigrate.verify();
    O.verifyOk=v.ok===true&&v.checked===4&&v.missing.length===0&&v.importMissing.length===0;
    // 负向：临时删掉一个标记，verify 应报缺失
    var mig=World.migrateWorld, had=mig._fx83Wrapped;
    try{ delete mig._fx83Wrapped; }catch(e){ mig._fx83Wrapped=undefined; }
    var v2=FXMigrate.verify();
    O.detectMissing=(v2.ok===false&&v2.missing.some(x=>x.indexOf('fx83')>=0));
    mig._fx83Wrapped=had;
    var v3=FXMigrate.verify();
    O.recovered=(v3.ok===true&&v3.missing.length===0);
    // 只读性
    var snap=JSON.stringify({d:state.day,c:state.coins,s:World.w().scene});
    FXMigrate.contract();FXMigrate.verify();
    O.readOnly=snap===JSON.stringify({d:state.day,c:state.coins,s:World.w().scene});
    return O;
  })()`);

  ok('A.init',o.init===true);
  ok('A.readonly',o.readonly===true,o.readonly);
  ok('B.migrateLayers',o.migrateIds==='fx79,fx81,fx82,fx83',o.migrateIds);
  ok('B.importLayers',o.importIds==='fx80',o.importIds);
  ok('C.verifyOk',o.verifyOk===true,o.verifyOk);
  ok('D.detectMissing',o.detectMissing===true,o.detectMissing);
  ok('D.recovered',o.recovered===true,o.recovered);
  ok('E.readOnly',o.readOnly===true,o.readOnly);
  ok('F.consoleClean',errs.length===0,errs.slice(0,3));

  const total=R.length,pass=R.filter(r=>r.pass).length;
  R.forEach(r=>console.log((r.pass?'PASS ':'FAIL ')+r.n+(r.x!==undefined?' :: '+JSON.stringify(r.x):'')));
  console.log('TOTAL='+total+' PASS='+pass+' FAIL='+(total-pass)+' CONSOLE_ERRORS='+errs.length);
  app.exit(pass===total?0:1);
}).catch(e=>{console.error(e);app.exit(1);});
