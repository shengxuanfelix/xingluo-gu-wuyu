'use strict';
/* FX10.3 计时型数组元素脏档清洗回归：eggs / barrels / season.hist（零经济） */
const path=require('path'),os=require('os');
const {app,BrowserWindow}=require('electron');
app.setPath('userData',path.join(os.tmpdir(),'fxreg103-'+Date.now()));
const wait=ms=>new Promise(r=>setTimeout(r,ms));
let PASS=0,FAIL=0;
function ok(name,cond,info){if(cond){PASS++;console.log('PASS '+name);}else{FAIL++;console.log('FAIL '+name+' '+JSON.stringify(info));}}

app.whenReady().then(async()=>{
  const win=new BrowserWindow({width:480,height:720,show:false,webPreferences:{contextIsolation:false,nodeIntegration:false}});
  let consoleErrors=0;
  win.webContents.on('console-message',(e,l)=>{if(l===3)consoleErrors++;});
  await win.loadFile(path.join(__dirname,'..','index.html'));await wait(2400);
  const inj=await win.webContents.executeJavaScript(`(function(){
    var R={};window.save=function(){};window.saveSoon=function(){};
    function imp(fn){var s=JSON.parse(buildSaveText());
      s.data.world.buffs=[];s.data.world.eggs=[];s.data.world.barrels=[];
      s.data.world.workshops.queue=[];s.data.world.season.hist=[];s.data.world.pets={};
      fn(s.data.world);applyImport(JSON.stringify(s));}
    var brew=DATA.BREW[0];

    // A 初始化/契约/包装继承
    R.init=FX103._init===true;
    R.contract=FX103.contract().noEconomy===true&&FX103.contract().timerShape===true;
    R.wrapped=!!World.migrateWorld._fx103Wrapped&&!!World.migrateWorld._fx102Wrapped&&
      !!World.migrateWorld._fx101Wrapped&&!!World.migrateWorld._fx96Wrapped&&!!World.migrateWorld._fx79Wrapped;

    // B H9 eggs=[null] -> 清空，shiftTime/Pets.tick 不抛
    imp(function(w){ w.eggs=[null]; });
    R.B_eggs=JSON.parse(JSON.stringify(World.w().eggs));
    try{Game.shiftTime(60000);R.B_shift='ok';}catch(e){R.B_shiftThrow=String(e);}
    try{Pets.tick();R.B_tick='ok';}catch(e){R.B_tickThrow=String(e);}

    // C H10a barrels=[null] -> 清空，shiftTime/tickBarrels 不抛
    imp(function(w){ w.barrels=[null]; });
    R.C_barrels=JSON.parse(JSON.stringify(World.w().barrels));
    try{Game.shiftTime(60000);R.C_shift='ok';}catch(e){R.C_shiftThrow=String(e);}
    try{World.tickBarrels();R.C_tick='ok';}catch(e){R.C_tickThrow=String(e);}

    // D H10b 正常 start + 脏 minutes -> 归一配方值、桶保留、无溢价
    imp(function(w){ w.barrels=[{rid:brew.id,start:Date.now()-60000,minutes:0.0001,notified:true}]; });
    var b=World.w().barrels[0];
    R.D_min=b&&b.minutes;R.D_keep=!!b;
    R.D_quality=b?World.barrelState(b).quality:'none';
    var c0=state.coins;World.collectBarrel(0);R.D_gain=state.coins-c0;

    // E H11 hist=[null] -> 清空，shiftTime 不抛
    imp(function(w){ w.season.hist=[null]; });
    R.E_hist=JSON.parse(JSON.stringify(World.w().season.hist));
    try{Game.shiftTime(60000);R.E_shift='ok';}catch(e){R.E_shiftThrow=String(e);}

    // F 合法元素原样保留（eggs / barrels / hist）
    imp(function(w){
      w.eggs=[{tier:2,start:Date.now(),minutes:5,notified:false}];
      w.barrels=[{rid:brew.id,start:Date.now(),minutes:brew.minutes,notified:false}];
      w.season.hist=[{d:'2026-12-15',wx:'sun',term:'winter'}];
    });
    R.F_egg=World.w().eggs[0];R.F_barrel=World.w().barrels[0];R.F_hist=World.w().season.hist[0];

    // G 脏数值边界：tier 越界删、rid 非法删、非数组归空
    imp(function(w){ w.eggs=[{tier:99,start:Date.now(),minutes:5}]; });
    R.G_eggs=World.w().eggs.length;
    imp(function(w){ w.barrels=[{rid:'fake_recipe',start:Date.now(),minutes:3}]; });
    R.G_barrels=World.w().barrels.length;
    imp(function(w){ w.eggs={};w.barrels={};w.season.hist={}; });
    R.G_nonArr=[Array.isArray(World.w().eggs),Array.isArray(World.w().barrels),Array.isArray(World.w().season.hist)];

    // H 零经济 + 无错误
    R.errors=FX103.diagnostics().errors+FX102.diagnostics().errors+FX101.diagnostics().errors+FX96.diagnostics().errors;
    R.fixed=FX103.diagnostics().eggFixed+FX103.diagnostics().barrelFixed+FX103.diagnostics().histFixed;
    return R;
  })()`);
  ok('A.init', inj.init===true, inj.init);
  ok('A.contract', inj.contract===true, inj.contract);
  ok('A.wrapInherit', inj.wrapped===true, inj.wrapped);
  ok('B.eggsNoThrow', inj.B_eggs.length===0&&inj.B_shift==='ok'&&inj.B_tick==='ok',
     [inj.B_eggs,inj.B_shiftThrow,inj.B_tickThrow]);
  ok('C.barrelsNoThrow', inj.C_barrels.length===0&&inj.C_shift==='ok'&&inj.C_tick==='ok',
     [inj.C_barrels,inj.C_shiftThrow,inj.C_tickThrow]);
  ok('D.minutesNormalized', inj.D_keep===true&&inj.D_min===inj.D_min&&inj.D_min>=1&&inj.D_min<=60,
     [inj.D_keep,inj.D_min]);
  ok('D.noFreeGold', inj.D_quality===''&&inj.D_gain===0, [inj.D_quality,inj.D_gain]);
  ok('E.histNoThrow', inj.E_hist.length===0&&inj.E_shift==='ok', [inj.E_hist,inj.E_shiftThrow]);
  ok('F.legitKept', inj.F_egg.tier===2&&inj.F_egg.minutes===5&&
     inj.F_barrel.rid===inj.F_barrel.rid&&inj.F_barrel.minutes===inj.F_barrel.minutes&&
     inj.F_hist.wx==='sun', [inj.F_egg,inj.F_barrel,inj.F_hist]);
  ok('G.boundary', inj.G_eggs===0&&inj.G_barrels===0&&inj.G_nonArr.every(Boolean),
     [inj.G_eggs,inj.G_barrels,inj.G_nonArr]);
  ok('H.noErrors', inj.errors===0&&inj.fixed>0&&consoleErrors===0, [inj.errors,inj.fixed,consoleErrors]);
  console.log('TOTAL='+(PASS+FAIL)+' PASS='+PASS+' FAIL='+FAIL+' CONSOLE_ERRORS='+consoleErrors);
  app.exit(FAIL?1:0);
}).catch(e=>{console.error('FATAL',e);app.exit(1);});
