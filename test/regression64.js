/* =========================================================
   regression64.js —— FX6.4 第二轮界面优化与缺陷修复
   被测 data64 / world64 / ui64
   A 便签脏字段  B 待办反刷  C 切页关 sheet  D 跨日统计  E 圆点
   F 证伪项保持不变（chickens/order 脏档安全） G 静态  Z 控制台
   隔离：临时 userData + 清 localstorage + save no-op。
   ========================================================= */
'use strict';
const { app, BrowserWindow } = require('electron');
const path = require('path');
const fs = require('fs');
const os = require('os');

const ROOT = path.join(__dirname, '..');
const PKG = require(path.join(ROOT, 'package.json'));
const VER = PKG.version;
const wait = ms => new Promise(r => setTimeout(r, ms));
const RESULTS = [];
function ok(name, cond, extra){ RESULTS.push({ name:name, pass:!!cond, extra:extra }); }

app.setPath('userData', path.join(os.tmpdir(), 'reg64-' + Date.now()));

app.whenReady().then(async () => {
  const win = new BrowserWindow({
    width: 480, height: 760, show: false, useContentSize: true,
    webPreferences: { contextIsolation: false, nodeIntegration: false, partition: 'reg64' }
  });
  const consoleErrors = [];
  win.webContents.on('console-message', (e, lvl, msg) => {
    if (lvl >= 2 && !/Security Warning|ERR_FILE_NOT_FOUND|Failed to load resource/i.test(String(msg)))
      consoleErrors.push(String(msg).slice(0, 200));
  });
  try { await win.webContents.session.clearStorageData({ storages:['localstorage'] }); } catch(e){}
  await win.loadFile(path.join(ROOT, 'index.html'));
  await wait(2400);

  const out = await win.webContents.executeJavaScript(`(function(){
    try {
      window.save=function(){};window.saveSoon=function(){};try{World.save=function(){}}catch(e){}
      var out={};
      var D=DATA,FX=FX64,U64=UI64;
      if(!D||!FX||!U64) return {fatal:'modules '+[!!D,!!FX,!!U64].join(',')};
      function tryFn(fn){try{return {ok:true,v:fn()};}catch(e){return {ok:false,err:String(e&&e.message||e)};}}

      out.version = D.FX64_VERSION === '6.4.0';

      /* A. 便签脏字段归一：NaN 消失 */
      out.A={};
      try {
        sanitizeLoadedState({day:2,notes:[{id:'x',title:'y'},{id:'z',at:'bad',title:'t'}]});
        if(typeof renderNotes==='function') renderNotes();
        var host=document.getElementById('noteList')||document.body;
        out.A.clean=host.innerHTML.indexOf('NaN')<0;
        out.A.atValid=state.notes.every(function(n){return isFinite(n.at)&&n.at>0;});
        out.A.strValid=state.notes.every(function(n){return typeof n.title==='string'&&typeof n.body==='string';});
      } catch(e){ out.A.err=String(e&&e.message||e); }

      /* B. 待办反刷：勾选→取消→勾选，经验不增；且首次勾选仍给奖 */
      out.B={};
      try {
        sanitizeLoadedState({day:2,coins:0,exp:0,level:1});
        state.todos=[{id:'e1',text:'test',done:false,at:Date.now()}];
        if(typeof renderTodos==='function') renderTodos();
        toggleTodo('e1'); var c1=state.coins|0,e1=state.exp|0;
        toggleTodo('e1'); var c2=state.coins|0,e2=state.exp|0;
        toggleTodo('e1'); var c3=state.coins|0,e3=state.exp|0;
        toggleTodo('e1'); var c4=state.coins|0,e4=state.exp|0;
        out.B.firstReward = (c1===8 && e1===3);
        /* 首次勾选 +3；取消回滚到 0；之后反复勾选/取消都不再给经验。 */
        out.B.noFarmExp = (e2===0 && e2===e3 && e3===e4);
        out.B.expSeq=[e1,e2,e3,e4];
        out.B.coinSeq=[c1,c2,c3,c4];
      } catch(e){ out.B.err=String(e&&e.message||e); }

      /* C. 切页签关 sheet */
      out.C={};
      try {
        sanitizeLoadedState({day:2});
        var sheet=document.querySelector('.sheet');
        if(sheet && typeof showSheet==='function') showSheet(sheet.id);
        var before=sheet?!sheet.classList.contains('hidden'):false;
        var tab=document.querySelector('.tab[data-tab=farm]');
        if(tab)tab.click();
        var after=sheet?!sheet.classList.contains('hidden'):false;
        var scrim=document.querySelector('.scrim');
        out.C.before=before;out.C.after=after;
        out.C.scrimClosed=scrim?scrim.classList.contains('hidden'):true;
        if(typeof hideSheets==='function')hideSheets();
      } catch(e){ out.C.err=String(e&&e.message||e); }

      /* D. 跨现实日统计重置（Hooks newDay） */
      out.D={};
      try {
        state.statDate='2000-01-01';state.pomoToday=9;state.focusMinToday=999;
        Hooks.fire('newDay',{day:state.day,silent:true,grew:[]});
        out.D.reset=(state.pomoToday===0&&state.focusMinToday===0&&state.statDate!=='2000-01-01');
        out.D.after={p:state.pomoToday,f:state.focusMinToday,d:state.statDate};
      } catch(e){ out.D.err=String(e&&e.message||e); }

      /* E. 圆点三态一致 */
      out.E={};
      try {
        var dots=document.querySelectorAll('.dots i');
        out.E.count=dots.length;
        out.E.allPointer=Array.prototype.slice.call(dots).every(function(d){return getComputedStyle(d).cursor==='pointer';});
        out.E.allTitle=Array.prototype.slice.call(dots).every(function(d){return !!d.getAttribute('title');});
      } catch(e){ out.E.err=String(e&&e.message||e); }

      /* F. 证伪项：脏档 chickens/order 仍安全（未引入回归） */
      out.F={};
      try {
        out.F.chickens=tryFn(function(){sanitizeLoadedState({day:2,chickens:[null,{x:1}]});buildCritters();return true;}).ok;
        out.F.order=tryFn(function(){sanitizeLoadedState({day:2,order:{crop:'bogus'}});renderOrder();return true;}).ok;
      } catch(e){ out.F.err=String(e&&e.message||e); }

      /* G. 新层标记与硬断言 */
      out.G={};
      try {
        out.G.init=!!(FX._init&&FX._init.sanitize&&FX._init.todo&&FX._init.stats);
        out.G.uiInit=!!(U64._init&&U64._init.tabSheet&&U64._init.dots);
        out.G.wraps=!!(typeof sanitizeLoadedState==='function'&&sanitizeLoadedState._fx64Wrapped&&
          typeof toggleTodo==='function'&&toggleTodo._fx64Wrapped);
        out.G.tables=D.SCENES.length===25&&D.NPCS.length===20&&typeof ITEM_LIST!=='undefined'&&ITEM_LIST.length===383;
      } catch(e){ out.G.err=String(e&&e.message||e); }

      // 复位干净档
      try{sanitizeLoadedState(null);}catch(e){}
      return out;
    } catch(err){ return {fatal:String(err&&err.stack||err)}; }
  })()`);

  if (out && out.fatal){
    ok('runtime', false, out.fatal);
  } else {
    ok('V.version', out.version, out.version ? '' : VER);
    ok('A.noNaN', out.A && out.A.clean === true, out.A && out.A.err);
    ok('A.atValid', out.A && out.A.atValid === true);
    ok('A.strValid', out.A && out.A.strValid === true);
    ok('B.firstReward', out.B && out.B.firstReward === true, out.B && out.B.coinSeq);
    ok('B.noExpFarm', out.B && out.B.noFarmExp === true, out.B && out.B.expSeq);
    ok('C.sheetClosed', out.C && out.C.before === true && out.C.after === false, out.C && out.C.err);
    ok('C.scrimClosed', out.C && out.C.scrimClosed === true);
    ok('D.statReset', out.D && out.D.reset === true, out.D && out.D.after);
    ok('E.dotsPointer', out.E && out.E.count === 3 && out.E.allPointer === true);
    ok('E.dotsTitle', out.E && out.E.allTitle === true);
    ok('F.chickensSafe', out.F && out.F.chickens === true);
    ok('F.orderSafe', out.F && out.F.order === true);
    ok('G.worldInit', out.G && out.G.init === true);
    ok('G.uiInit', out.G && out.G.uiInit === true);
    ok('G.wraps', out.G && out.G.wraps === true);
    ok('G.tables', out.G && out.G.tables === true);
  }

  const idx = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  ok('S.mountOrder', idx.indexOf('js/data64.js') < idx.indexOf('js/core.js') &&
     idx.indexOf('js/world64.js') > idx.indexOf('js/world59.js') &&
     idx.indexOf('js/world64.js') < idx.indexOf('js/ui46.js') &&
     idx.indexOf('js/ui64.js') > idx.indexOf('js/ui63.js') &&
     idx.indexOf('js/ui64.js') < idx.indexOf('js/boot.js'));
  ok('Z.consoleErrors', consoleErrors.length === 0, consoleErrors.slice(0, 3));

  const pass = RESULTS.filter(x => x.pass).length;
  const fail = RESULTS.length - pass;
  console.log('TOTAL=' + RESULTS.length + ' PASS=' + pass + ' FAIL=' + fail + ' CONSOLE_ERRORS=' + consoleErrors.length);
  RESULTS.filter(x => !x.pass).forEach(x => console.log('  ✗ ' + x.name + (x.extra !== undefined ? ' :: ' + JSON.stringify(x.extra) : '')));
  app.quit();
}).catch(e => {
  console.log('TOTAL=1 PASS=0 FAIL=1 CONSOLE_ERRORS=0');
  console.log('  ✗ runtime :: ' + String(e && e.stack || e));
  try { app.quit(); } catch(e2){}
});
