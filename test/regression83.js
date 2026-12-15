'use strict';
/* =========================================================
   regression83.js —— FX8.3 山谷足迹回归（零经济改动）
   记录/去重/非法场景过滤/DOM幂等/展开/脏档清洗/叠栈/无错误。
   ========================================================= */
const { app, BrowserWindow } = require('electron');
const path = require('path'), os = require('os');
const wait = ms => new Promise(r => setTimeout(r, ms));
app.setPath('userData', path.join(os.tmpdir(), 'reg83-' + Date.now()));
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
    O.init=FX83._init===true&&UI83._init===true;
    O.contract=FX83.contract().noEconomy===true&&FX83.contract().footprint===true;
    O.total=UI83.total();
    O.stack=!!World.migrateWorld._fx83Wrapped&&!!World.migrateWorld._fx82Wrapped;
    var coins0=state.coins,pet0=World.w().petCoins||0;
    // 1) 首次记录 + 去重
    var s0=FX83.seenCount();
    Hooks.fire('sceneSwitch',{id:'museum'});
    Hooks.fire('sceneSwitch',{id:'museum'});
    O.dedup=FX83.seenCount()-s0;
    // 2) 非法场景不记
    var s1=FX83.seenCount();
    Hooks.fire('sceneSwitch',{id:'__ghost__'});
    Hooks.fire('sceneSwitch',{id:null});
    O.badIgnored=FX83.seenCount()===s1;
    // 3) DOM 注入幂等 + 展开
    UI.renderWorld(true); UI.renderWorld(true);
    var hosts=document.querySelectorAll('[data-extra="fx83-foot"]');
    O.domOnce=hosts.length===1;
    O.domText=hosts[0]?hosts[0].textContent:'';
    var closedHtml=h2html=hosts[0]?hosts[0].innerHTML:'';
    if(UI.actions.fx83Toggle) UI.actions.fx83Toggle('x:foot');
    var h2=document.querySelector('[data-extra="fx83-foot"]');
    O.domOpen=!!h2&&h2.innerHTML.indexOf('fx83-list')>=0&&h2.innerHTML.length>closedHtml.length;
    // 4) 零经济改动
    O.noEco=(state.coins===coins0&&(World.w().petCoins||0)===pet0);
    // 5) 脏档清洗
    var s=JSON.parse(buildSaveText());
    s.data.world._fx83Foot={town:{day:1,at:1},bad:{day:1,at:1},museum:'garbage'};
    applyImport(JSON.stringify(s));
    var f=FX83.foot();
    O.clean=!f.bad&&(!f.museum||typeof f.museum==='object');
    O.errors=FX83.diagnostics().errors+UI83.diagnostics().errors;
    return O;
  })()`);

  ok('A.init',o.init===true);
  ok('A.contract',o.contract===true);
  ok('A.total25',o.total===25,o.total);
  ok('A.stack',o.stack===true,o.stack);
  ok('B.dedup',o.dedup===1,o.dedup);
  ok('B.badIgnored',o.badIgnored===true,o.badIgnored);
  ok('C.domOnce',o.domOnce===true,o.domOnce);
  ok('C.domHasCount',typeof o.domText==='string'&&o.domText.indexOf('/ 25')>=0,o.domText);
  ok('C.domOpen',o.domOpen===true,o.domOpen);
  ok('D.noEconomy',o.noEco===true,o.noEco);
  ok('E.clean',o.clean===true,o.clean);
  ok('F.noErrors',o.errors===0,o.errors);
  ok('G.consoleClean',errs.length===0,errs.slice(0,3));

  const total=R.length,pass=R.filter(r=>r.pass).length;
  R.forEach(r=>console.log((r.pass?'PASS ':'FAIL ')+r.n+(r.x!==undefined?' :: '+JSON.stringify(r.x):'')));
  console.log('TOTAL='+total+' PASS='+pass+' FAIL='+(total-pass)+' CONSOLE_ERRORS='+errs.length);
  app.exit(pass===total?0:1);
}).catch(e=>{console.error(e);app.exit(1);});
