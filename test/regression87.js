'use strict';
/* =========================================================
   regression87.js —— 伴侣舞台关态渲染去重回归（纯性能）
   包装标记/关态跳过/开态不误伤/状态切换正确/零经济/无错误。
   ========================================================= */
const { app, BrowserWindow } = require('electron');
const path = require('path'), os = require('os');
const wait = ms => new Promise(r => setTimeout(r, ms));
app.setPath('userData', path.join(os.tmpdir(), 'reg87-' + Date.now()));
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
    var O={},c0=state.coins;
    O.wrapped=!!UI73.render._fx87Wrapped;
    O.contract=FX87UI.contract().renderDedup===true&&FX87UI.contract().noEconomy===true;
    O.wraps=FX87UI.diagnostics().wraps;
    // 关态收敛后连续渲染应全跳过
    FX73.setOn(false);UI73.render();
    var s0=FX87UI.diagnostics().skipped;
    for(var i=0;i<6;i++)UI73.render();
    O.idleSkip=FX87UI.diagnostics().skipped-s0;
    // 开态不跳过
    FX73.setOn(true);
    var s1=FX87UI.diagnostics().skipped;
    UI73.render();UI73.render();
    O.onNoSkip=(FX87UI.diagnostics().skipped===s1);
    O.onStill=FX73.isOn();
    // 再关：第一次应真渲染（清舞台），之后跳过
    FX73.setOn(false);
    var s2=FX87UI.diagnostics().skipped;
    UI73.render();
    O.firstCloseRenders=(FX87UI.diagnostics().skipped===s2);
    UI73.render();
    O.thenSkip=(FX87UI.diagnostics().skipped===s2+1);
    O.noEco=(state.coins===c0);
    O.errors=FX87UI.diagnostics().errors;
    return O;
  })()`);

  ok('A.wrapped',o.wrapped===true);
  ok('A.contract',o.contract===true);
  ok('A.wraps',o.wraps===1,o.wraps);
  ok('B.idleSkip',o.idleSkip===6,o.idleSkip);
  ok('B.onNoSkip',o.onNoSkip===true,o.onNoSkip);
  ok('B.onStill',o.onStill===true,o.onStill);
  ok('C.firstCloseRenders',o.firstCloseRenders===true,o.firstCloseRenders);
  ok('C.thenSkip',o.thenSkip===true,o.thenSkip);
  ok('D.noEconomy',o.noEco===true,o.noEco);
  ok('E.noErrors',o.errors===0,o.errors);
  ok('F.consoleClean',errs.length===0,errs.slice(0,3));

  const total=R.length,pass=R.filter(r=>r.pass).length;
  R.forEach(r=>console.log((r.pass?'PASS ':'FAIL ')+r.n+(r.x!==undefined?' :: '+JSON.stringify(r.x):'')));
  console.log('TOTAL='+total+' PASS='+pass+' FAIL='+(total-pass)+' CONSOLE_ERRORS='+errs.length);
  app.exit(pass===total?0:1);
}).catch(e=>{console.error(e);app.exit(1);});
