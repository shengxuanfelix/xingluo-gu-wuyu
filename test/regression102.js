'use strict';
/* FX10.2 增益元素脏档清洗回归：buffs[] 元素结构（零经济） */
const path=require('path'),os=require('os');
const {app,BrowserWindow}=require('electron');
app.setPath('userData',path.join(os.tmpdir(),'fxreg102-'+Date.now()));
const wait=ms=>new Promise(r=>setTimeout(r,ms));
let PASS=0,FAIL=0;
function ok(name,cond,info){if(cond){PASS++;console.log('PASS '+name);}else{FAIL++;console.log('FAIL '+name+' '+JSON.stringify(info));}}

app.whenReady().then(async()=>{
  const win=new BrowserWindow({width:480,height:720,show:false,webPreferences:{contextIsolation:false,nodeIntegration:false}});
  let consoleErrors=0;
  win.webContents.on('console-message',(e,l)=>{if(l===3)consoleErrors++;});
  await win.loadFile(path.join(__dirname,'..','index.html'));await wait(2400);
  const injected=await win.webContents.executeJavaScript(`(function(){
    var R={};window.save=function(){};window.saveSoon=function(){};
    function imp(fn){var s=JSON.parse(buildSaveText());fn(s.data.world);applyImport(JSON.stringify(s));}

    // A 初始化/契约/包装继承
    R.init=FX102._init===true;
    R.contract=FX102.contract().noEconomy===true&&FX102.contract().buffShape===true;
    R.wrapped=!!World.migrateWorld._fx102Wrapped&&!!World.migrateWorld._fx101Wrapped&&
      !!World.migrateWorld._fx96Wrapped&&!!World.migrateWorld._fx82Wrapped&&!!World.migrateWorld._fx79Wrapped;

    // B H6 证红修复：buffs=[null] -> 清空，buffVal/shiftTime 不抛
    imp(function(w){ w.buffs=[null]; });
    R.B_buffs=JSON.parse(JSON.stringify(World.w().buffs));
    try{ R.B_buffVal=Season.buffVal('sale'); R.B_valOK=true; }catch(e){ R.B_valOK=false; R.B_valErr=String(e); }
    try{ Game.shiftTime(60000); R.B_shiftOK=true; }catch(e){ R.B_shiftOK=false; R.B_shiftErr=String(e); }

    // C 混合脏元素：null / 数字 / 字符串 / 缺 kind / val字符串 / until字符串
    imp(function(w){ w.buffs=[null, 42, 'x', {val:1,until:1,name:'a'},
      {kind:'sale',val:'0.05',until:String(Date.now()+1000)},
      {kind:'luck',val:0.06,until:Number(Date.now()+2000),name:'ok'}]; });
    R.C_buffs=JSON.parse(JSON.stringify(World.w().buffs));
    R.C_types=World.w().buffs.map(function(b){return [typeof b.val,typeof b.until];});

    // D 合法 buff 原样保留（含已过期、负 val 减益）
    var now=Date.now();
    imp(function(w){ w.buffs=[
      {kind:'sale',val:0.05,until:now+86400000,name:'草原长风'},
      {kind:'luck',val:-0.02,until:now-1000,name:'已过期减益'}
    ]; });
    R.D_buffs=JSON.parse(JSON.stringify(World.w().buffs));
    R.D_val=Season.buffVal('sale');

    // E 非数组归空
    imp(function(w){ w.buffs={0:{kind:'sale',val:1,until:1}}; });
    R.E_buffs=World.w().buffs;

    // F 零经济 + 无错误
    R.errors=FX102.diagnostics().errors+FX101.diagnostics().errors+
      FX96.diagnostics().errors+FX82.diagnostics().errors;
    R.fixed=FX102.diagnostics().buffFixed;
    return R;
  })()`);
  ok('A.init', injected.init===true, injected.init);
  ok('A.contract', injected.contract===true, injected.contract);
  ok('A.wrapInherit', injected.wrapped===true, injected.wrapped);
  ok('B.nullCleared', injected.B_buffs.length===0, injected.B_buffs);
  ok('B.noThrow', injected.B_valOK===true&&injected.B_shiftOK===true&&injected.B_buffVal===0,
     [injected.B_valErr,injected.B_shiftErr,injected.B_buffVal]);
  ok('C.dirtyFiltered', injected.C_buffs.length===2&&
     injected.C_buffs[0].kind==='sale'&&injected.C_buffs[1].kind==='luck'&&
     injected.C_buffs[0].val===0.05, injected.C_buffs);
  ok('C.numNormalized', injected.C_types.every(function(t){return t[0]==='number'&&t[1]==='number';}), injected.C_types);
  ok('D.legitKept', injected.D_buffs.length===2&&injected.D_buffs[0].name==='草原长风'&&
     injected.D_buffs[1].val===-0.02&&injected.D_val===0.05, injected.D_buffs);
  ok('E.nonArray', Array.isArray(injected.E_buffs)&&injected.E_buffs.length===0, injected.E_buffs);
  ok('F.noErrors', injected.errors===0&&injected.fixed>0&&consoleErrors===0,
     [injected.errors,injected.fixed,consoleErrors]);
  console.log('TOTAL='+(PASS+FAIL)+' PASS='+PASS+' FAIL='+FAIL+' CONSOLE_ERRORS='+consoleErrors);
  app.exit(FAIL?1:0);
}).catch(e=>{console.error('FATAL',e);app.exit(1);});
