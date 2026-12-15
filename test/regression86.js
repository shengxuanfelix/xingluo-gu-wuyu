'use strict';
/* =========================================================
   regression86.js —— 足迹里程碑回归（纯展示，零经济）
   阈值触发/不重复/标记清洗保留/零经济/叠栈/无 console 错误。
   ========================================================= */
const { app, BrowserWindow } = require('electron');
const path = require('path'), os = require('os');
const wait = ms => new Promise(r => setTimeout(r, ms));
app.setPath('userData', path.join(os.tmpdir(), 'reg86-' + Date.now()));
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
    var O={},w=World.w(),c0=state.coins,p0=w.petCoins||0;
    O.marks=(DATA.FX83.milestones||[]).map(m=>m.n).join(',');
    O.noAwardHint=(DATA.FX83.milestones||[]).every(m=>m.text&&m.text.indexOf('+')<0&&m.text.indexOf('金币')<0);
    w._fx83Foot={};
    var ids=DATA.SCENES.slice(0,25).map(s=>s.id);
    var m0=FX83.diagnostics().milestones;
    ids.slice(0,5).forEach(id=>Hooks.fire('sceneSwitch',{id:id}));
    O.at5={m:FX83.diagnostics().milestones-m0,ms:!!w._fx83Foot._ms5};
    ids.slice(5,15).forEach(id=>Hooks.fire('sceneSwitch',{id:id}));
    O.at15={m:FX83.diagnostics().milestones-m0,ms:!!w._fx83Foot._ms15};
    ids.slice(15,25).forEach(id=>Hooks.fire('sceneSwitch',{id:id}));
    O.at25={m:FX83.diagnostics().milestones-m0,ms:!!w._fx83Foot._ms25};
    // 不重复
    var before=FX83.diagnostics().milestones;
    Hooks.fire('sceneSwitch',{id:ids[0]});Hooks.fire('sceneSwitch',{id:ids[10]});
    O.noRepeat=(FX83.diagnostics().milestones===before);
    // 脏档清洗保留里程碑标记
    var s=JSON.parse(buildSaveText());s.data.world._fx83Foot=w._fx83Foot;
    applyImport(JSON.stringify(s));
    O.keepMs=!!(World.w()._fx83Foot._ms25);
    // 里程碑标记不污染场景计数
    O.countStill25=FX83.seenCount();
    O.noEco=(state.coins===c0&&(World.w().petCoins||0)===p0);
    O.errors=FX83.diagnostics().errors;
    return O;
  })()`);

  ok('A.marks',o.marks==='5,15,25',o.marks);
  ok('A.noAwardText',o.noAwardHint===true,o.noAwardHint);
  ok('B.at5',o.at5&&o.at5.m===1&&o.at5.ms===true,o.at5);
  ok('B.at15',o.at15&&o.at15.m===2&&o.at15.ms===true,o.at15);
  ok('B.at25',o.at25&&o.at25.m===3&&o.at25.ms===true,o.at25);
  ok('C.noRepeat',o.noRepeat===true,o.noRepeat);
  ok('D.keepMs',o.keepMs===true,o.keepMs);
  ok('D.countClean',o.countStill25===25,o.countStill25);
  ok('E.noEconomy',o.noEco===true,o.noEco);
  ok('F.noErrors',o.errors===0,o.errors);
  ok('G.consoleClean',errs.length===0,errs.slice(0,3));

  const total=R.length,pass=R.filter(r=>r.pass).length;
  R.forEach(r=>console.log((r.pass?'PASS ':'FAIL ')+r.n+(r.x!==undefined?' :: '+JSON.stringify(r.x):'')));
  console.log('TOTAL='+total+' PASS='+pass+' FAIL='+(total-pass)+' CONSOLE_ERRORS='+errs.length);
  app.exit(pass===total?0:1);
}).catch(e=>{console.error(e);app.exit(1);});
