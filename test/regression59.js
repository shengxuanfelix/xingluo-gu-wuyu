/* =========================================================
   regression59.js —— FX5.9「希望峰内容勘误」
   被测 data59 / world59
   A 脏档 seen 自愈  B 结局好感对齐  C 资源与硬表守恒  Z 控制台
   ---------------------------------------------------------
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

app.setPath('userData', path.join(os.tmpdir(), 'reg59-' + Date.now()));

app.whenReady().then(async () => {
  const win = new BrowserWindow({
    width: 480, height: 720, show: false, useContentSize: true,
    webPreferences: { contextIsolation: false, nodeIntegration: false, partition: 'reg59' }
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
      var r={};
      var D=DATA, F56=FX56, F57=FX57, H56=UI56, H57=UI57, F59=FX59;
      if(!D||!F56||!F57||!H56||!H57||!F59) return {fatal:'modules '+[!!D,!!F56,!!F57,!!H56,!!H57,!!F59].join(',')};
      function coins(){return [state.coins|0,(typeof FX33!=='undefined'&&FX33.crystals)?FX33.crystals():-1];}
      function reset56(){var w=World.w();w.fx56={people:{},sceneDay:0};w.fx58={filter:'all',readBoard:[],boardDay:0};return w;}
      function reset57(){var w=World.w();w.fx57={people:{},sceneDay:0,meeting:{seen:false,marks:{}}};return w;}
      function finalAfford(F,id){
        reset56();
        F.story(id).forEach(function(s){
          if(s.choice&&s.choice.opts&&s.choice.opts.length) F.choose(id,s.id,s.choice.opts[0].id);
          else F.settle(id,s.id);
        });
        return F.afford(id);
      }

      r.version = D.FX59_VERSION === '5.9.0';

      /* A 脏档：希望峰 */
      reset56();
      var c0=coins();
      var p=F56.ensure().people.hinata;
      p.seen=[1,null,'h1','h1',''];p.afford=2;
      var h=H56.cardHTML(F56.roster()[0]);
      r.A={};
      r.A.seen=F56.ensure().people.hinata.seen.slice();
      r.A.progress1=h.indexOf('1/5')>=0;
      r.A.progress5=h.indexOf('5/5')>=0;
      r.A.next=(F56.nextScene('hinata')||{}).id;
      r.A.cardCard=F56.ensure().people.hinata.seen.length===1;

      /* A 脏档：Lab（同根因） */
      reset57();
      var p57=F57.ensure().people.okarin;
      p57.seen=[1,null,'o1','o1',''];p57.afford=2;
      var h57=H57.cardHTML(F57.roster()[0]);
      r.A2={};
      r.A2.seen=F57.ensure().people.okarin.seen.slice();
      r.A2.progress1=h57.indexOf('1/5')>=0;
      r.A2.cleared=h57.indexOf('fx57-prog-done')>=0;
      r.A2.next=(F57.nextScene('okarin')||{}).id;

      /* B 结局好感对齐 */
      r.B={};
      r.B.mioda=finalAfford(F56,'mioda');
      r.B.chiaki=finalAfford(F56,'chiaki');
      r.B.hinata=finalAfford(F56,'hinata');
      reset56();reset57();
      var c1=coins();
      r.B.zero=c0[0]===c1[0]&&c0[1]===c1[1];
      r.B.wrap=!!(F56.ensure._fx59Wrapped&&F57.ensure._fx59Wrapped&&F59._init&&F59._init.hopepeak&&F59._init.lab);

      /* C 硬表守恒 */
      r.C={tables:D.SCENES.length===25&&D.NPCS.length===20&&typeof ITEM_LIST!=='undefined'&&ITEM_LIST.length===383,
           story:Object.keys(D.FX56B_STORY).length===16};
      reset56();reset57();
      return r;
    } catch(err){ return {fatal:String(err&&err.stack||err),stack:String(err&&err.stack||'').slice(0,300)}; }
  })()`);

  if (out && out.fatal){
    ok('runtime', false, out.fatal + ' | ' + (out.stack || ''));
  } else {
    ok('V.version', out.version);
    ok('A.hopepeakSeenClean', out.A && out.A.seen.length === 1 && out.A.seen[0] === 'h1', out.A && out.A.seen);
    ok('A.hopepeakProgress', out.A && out.A.progress1 && !out.A.progress5, out.A);
    ok('A.hopepeakNext', out.A && out.A.next === 'h2', out.A && out.A.next);
    ok('A2.labSeenClean', out.A2 && out.A2.seen.length === 1 && out.A2.seen[0] === 'o1', out.A2 && out.A2.seen);
    ok('A2.labProgress', out.A2 && out.A2.progress1 && !out.A2.cleared, out.A2);
    ok('A2.labNext', out.A2 && out.A2.next === 'o2', out.A2 && out.A2.next);
    ok('B.miodaAfford', out.B && out.B.mioda === 10, out.B && out.B.mioda);
    ok('B.chiakiAfford', out.B && out.B.chiaki === 10, out.B && out.B.chiaki);
    ok('B.hinataAfford', out.B && out.B.hinata === 10, out.B && out.B.hinata);
    ok('B.zeroResource', out.B && out.B.zero);
    ok('B.wraps', out.B && out.B.wrap);
    ok('C.tables', out.C && out.C.tables);
    ok('C.story16', out.C && out.C.story);
  }

  const idx = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  ok('S.mountOrder', idx.indexOf('js/data59.js') < idx.indexOf('js/core.js') &&
     idx.indexOf('js/world59.js') < idx.indexOf('js/ui46.js') &&
     idx.indexOf('js/data59.js') > idx.indexOf('js/data58.js'));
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
