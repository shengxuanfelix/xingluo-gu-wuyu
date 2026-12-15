'use strict';
/* FX7.5 回归：UI72 签名去重 / bumpver 历史断言根治 / 旧契约不破坏 */
const { app, BrowserWindow } = require('electron');
const path=require('path'),os=require('os'),fs=require('fs');
const wait=ms=>new Promise(r=>setTimeout(r,ms));
app.setPath('userData',path.join(os.tmpdir(),'reg75-'+Date.now()));
const RESULTS=[];const ok=(n,c,x)=>RESULTS.push({name:n,pass:!!c,extra:x===undefined?undefined:x});
app.whenReady().then(async()=>{
  const win=new BrowserWindow({width:480,height:760,show:false,webPreferences:{contextIsolation:false,nodeIntegration:false}});
  const consoleErrors=[];
  win.webContents.on('console-message',(e,l,m)=>{
    const s=String(m||'');
    if((l===2||l===3)&&s.trim()&&!/Security Warning|Not allowed|favicon|CSP/i.test(s)) consoleErrors.push(s);
  });
  await win.loadFile(path.join(__dirname,'..','index.html'));await wait(2400);
  const out=await win.webContents.executeJavaScript(`(function(){
    window.save=function(){};window.saveSoon=function(){};
    var R={version:String(DATA.FX75_VERSION||''),collectTotal:DATA.collectTotal};
    R.initFx=FX75._init===true;R.initUi=UI75._init===true;
    R.wrap=!!UI72.render._fx75Wrapped;
    var w=World.w(),pid=Object.keys(DATA.PETS)[0];
    w.pets={};w.pets[pid]={id:pid,name:'测试',produceAt:Date.now()-1000,skills:{speed:0},hungry:80};
    w.eggs=[];w.barrels=[];
    UI.renderWorld(true);
    var host=document.querySelector('[data-extra="fx72-panel"]');
    if(host){var d=Object.getOwnPropertyDescriptor(Element.prototype,'innerHTML');var os=d.set;
      Object.defineProperty(host,'innerHTML',{set:function(v){window.__w=(window.__w||0)+1;os.call(this,v);},get:function(){return d.get.call(this);}});}
    window.__w=0;FX75.reset();
    R.firstSig=host?host.getAttribute('data-fx75sig'):null;
    /* 连续 render 5 次，内容不变 */
    for(var i=0;i<5;i++)UI72.render();
    R.writesAfter5=window.__w;
    R.skipped=FX75.diag.skipped72;
    R.renders=FX75.diag.renders72;
    R.content=(host.textContent||'').slice(0,30);
    /* 内容变化应触发重绘 */
    w.pets={};w.pets[pid]={id:pid,name:'测试',produceAt:Date.now()+30*60000,skills:{speed:0},hungry:80};
    w.eggs=[];w.barrels=[];
    window.__w=0;
    UI72.render();
    R.writesOnChange=window.__w;
    R.newSig=host?host.getAttribute('data-fx75sig'):null;
    R.sigChanged=R.newSig!==R.firstSig;
    R.diag=FX75.diagnostics();R.uiDiag=UI75.diagnostics();
    return R;
  })()`);

  /* bumpver 根治：静态检查脚本已改为只处理 _pkgcheck */
  const bumpSrc=fs.readFileSync(path.join(__dirname,'_bumpver.js'),'utf8');
  if(out.fatal) ok('fatal',false,out.fatal);
  else{
    ok('A.version',out.version==='7.5.0',out.version); /* BUMP-KEEP 历史层版本锁，勿随版本升级 */
    ok('A.initFx',out.initFx===true);
    ok('A.initUi',out.initUi===true);
    ok('hard.collect',out.collectTotal===294,out.collectTotal);
    ok('P1.wrapped',out.wrap===true);
    ok('P1.firstSig',!!out.firstSig,out.firstSig);
    ok('P2.noRewrite',out.writesAfter5<=1,out.writesAfter5);
    ok('P2.skipped',out.skipped>=4,out.skipped);
    ok('P2.rendersOnce',out.renders<=1,out.renders);
    ok('P2.contentOK',String(out.content||'').indexOf('可收')>=0,out.content);
    ok('P3.changeRedraw',out.writesOnChange===1,out.writesOnChange);
    ok('P3.sigChanged',out.sigChanged===true);
    ok('diag.noErrors',out.diag.errors===0,out.diag);
    ok('diag.uiNoErrors',out.uiDiag.errors===0,out.uiDiag);
  }
  ok('B1.bumpKeepGuard',bumpSrc.indexOf("line.indexOf('BUMP-KEEP') >= 0")>=0);
  ok('B1.reg70Keep',fs.readFileSync(path.join(__dirname,'regression70.js'),'utf8').indexOf('BUMP-KEEP')>=0);
  ok('B1.reg73Keep',fs.readFileSync(path.join(__dirname,'regression73.js'),'utf8').indexOf('BUMP-KEEP')>=0);
  ok('Z.consoleErrors',consoleErrors.length===0,consoleErrors.slice(0,3));
  const pass=RESULTS.filter(r=>r.pass).length,fail=RESULTS.length-pass;
  RESULTS.forEach(r=>console.log((r.pass?'PASS':'FAIL')+' '+r.name+(r.pass?'':' :: '+JSON.stringify(r.extra))));
  console.log('TOTAL='+RESULTS.length+' PASS='+pass+' FAIL='+fail+' CONSOLE_ERRORS='+consoleErrors.length);
  app.exit(fail?1:0);
}).catch(e=>{console.error(e);app.exit(1);});
