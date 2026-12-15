/* =========================================================
   regression58.js —— FX5.8「希望峰走廊整理」
   被测 data58 / world58 / ui58 / style58
   A 入口修复  B 场景内容  C 角色互动  D 规则守恒  E 静态契约  Z 控制台
   ---------------------------------------------------------
   验证契约：
   从农场页带弹层点希望峰入口，必须收起弹层、切到世界页、16 人全在册；
   页面无旧展示标签，地点筛选可用，四段新内容都在 DOM；
   点击角色按钮能打开播片且金币结晶不变。
   隔离：临时 userData + 清 localstorage + save no-op，不碰真实存档。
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

app.setPath('userData', path.join(os.tmpdir(), 'reg58-' + Date.now()));

app.whenReady().then(async () => {
  const win = new BrowserWindow({
    width: 480, height: 720, show: false, useContentSize: true,
    webPreferences: { contextIsolation: false, nodeIntegration: false, partition: 'reg58' }
  });
  const consoleErrors = [];
  win.webContents.on('console-message', (e, lvl, msg) => {
    if (lvl >= 2){
      const s = String(msg);
      if (!/Security Warning|ERR_FILE_NOT_FOUND|Failed to load resource|portraits\//i.test(s))
        consoleErrors.push(s.slice(0, 200));
    }
  });
  try { await win.webContents.session.clearStorageData({ storages:['localstorage'] }); } catch(e){}
  await win.loadFile(path.join(ROOT, 'index.html'));
  await wait(2400);

  const out = await win.webContents.executeJavaScript(`(function(){
    try {
      window.save=function(){};window.saveSoon=function(){};try{World.save=function(){}}catch(e){}
      var r={};
      var D=(typeof DATA!=='undefined')?DATA:null;
      var F=(typeof FX58!=='undefined')?FX58:null;
      var F56=(typeof FX56!=='undefined')?FX56:null;
      var H=(typeof UI56!=='undefined')?UI56:null;
      var U=(typeof UI!=='undefined')?UI:null;
      if(!D||!F||!F56||!H||!U) return {fatal:'modules '+[!!D,!!F,!!F56,!!H,!!U].join(',')};
      function sheets(){return document.querySelectorAll('.sheet:not(.hidden)').length;}
      function coins(){return [state.coins|0,(typeof FX33!=='undefined'&&FX33.crystals)?FX33.crystals():-1];}
      function clearTimer(){if(H._tw){clearInterval(H._tw);H._tw=null;}}
      function closeCine(){clearTimer();if(H.close)try{H.close(false);}catch(e){};}

      r.version = D.FX58_VERSION === '5.8.0';
      r.legacyTag = D.FX56_TEXTS && D.FX56_TEXTS.builtTag === '';
      r.sheetBefore = sheets();

      /* A 入口：模拟从农场页直接点场景 chip */
      var chip=document.querySelector('.fx56-chip');
      r.A={chip:!!chip};
      if(chip) chip.click();
      r.A.tab=(function(){var t=document.querySelector('.tab.active');return t?t.dataset.tab:'';})();
      r.A.scene=(typeof World!=='undefined'&&World.w)?World.w().scene:'';
      r.A.sheetAfter=sheets();
      r.A.enterWrap=!!(H.enter&&H.enter._fx58Wrapped);
      r.A.labEnterWrap=!!(typeof UI57!=='undefined'&&UI57.enter&&UI57.enter._fx58Wrapped);
      r.A.openWrap=!!(H.open&&H.open._fx58Wrapped);

      /* B 页面内容 */
      var body=document.getElementById('sceneBody');
      var ids=F56.roster().map(function(x){return x.id;});
      r.B={};
      r.B.cards=document.querySelectorAll('.fx56-card').length;
      r.B.devTag=body?body.innerHTML.indexOf('已有立绘')>=0:true;
      r.B.sections=['fx58-hero','fx58-board','fx58-plan','fx58-nav','fx58-grid'].every(function(c){return !!document.querySelector('.'+c);});
      r.B.filters=document.querySelectorAll('.fx58-chip').length;
      r.B.notes=document.querySelectorAll('.fx58-note').length;
      r.B.planCards=document.querySelectorAll('.fx58-plan-card').length;
      r.B.allIds=ids.every(function(id){return !!document.querySelector('.fx56-card[data-fx56-id="'+id+'"]');});
      r.B.allButtons=ids.every(function(id){
        var card=document.querySelector('.fx56-card[data-fx56-id="'+id+'"]');
        return !!card && !!card.querySelector('.fx56-btn[data-act="fx56Meet"][data-id="z:'+id+'"]') &&
          !!card.querySelector('.fx56-btn[data-act="fx56Drink"][data-id="z:'+id+'"]');
      });
      r.B.sceneWrap=!!(H.sceneHTML&&H.sceneHTML._fx58Wrapped);
      r.B.actionWraps=['fx58Filter','fx58Board','fx58Meet'].every(function(k){return !!(U.actions[k]&&U.actions[k]._fx58Wrapped);});

      /* 筛选：音乐室固定 3 人，筛选后按钮仍完整 */
      var musicBtn=document.querySelector('.fx58-chip[data-id="f:music"]');
      if(musicBtn) musicBtn.click();
      r.B.filterCount=document.querySelectorAll('.fx56-card').length;
      r.B.filterIds=Array.prototype.slice.call(document.querySelectorAll('.fx56-card')).map(function(x){return x.getAttribute('data-fx56-id');});
      var allBtn=document.querySelector('.fx58-chip[data-id="f:all"]');
      if(allBtn) allBtn.click();
      r.B.backAll=document.querySelectorAll('.fx56-card').length;

      /* C 真点角色按钮：首人和末人各走一次 */
      r.C={};
      closeCine();
      var c0=coins();
      var first=document.querySelector('.fx56-card[data-fx56-id="hinata"] .fx56-btn[data-act="fx56Meet"]');
      if(first) first.click();
      r.C.firstMounted=!!document.getElementById('fx56Cine');
      r.C.firstReading=!!(H._reading&&H._reading.id==='hinata');
      r.C.firstSheets=sheets();
      closeCine();
      var last=document.querySelector('.fx56-card[data-fx56-id="owari"] .fx56-btn[data-act="fx56Meet"]');
      if(last) last.click();
      r.C.lastMounted=!!document.getElementById('fx56Cine');
      r.C.lastReading=!!(H._reading&&H._reading.id==='owari');
      closeCine();
      var c1=coins();
      r.C.zero=c0[0]===c1[0]&&c0[1]===c1[1];

      /* 顺路的人入口也能约见 */
      var quick=document.querySelector('.fx58-plan-card .fx58-btn-mini');
      if(quick) quick.click();
      r.C.quickMounted=!!document.getElementById('fx56Cine');
      closeCine();

      /* D 规则：确定性、非法筛选拒绝、账本不脏 */
      r.D={};
      var b1=F.board(7).join('|'), b2=F.board(7).join('|');
      r.D.board=!!b1&&b1===b2&&F.board(7).length===3;
      r.D.music=F.people('music').length===3;
      var before=F.filter();
      r.D.reject=!F.setFilter('bogus')&&F.filter()===before;
      F.setFilter('all');
      var ledger=(function(){var w=World.w();return w&&w.fx58?w.fx58:null;})();
      r.D.ledger=!!ledger&&ledger.filter==='all';
      r.D.hard=(D.SCENES.length===25&&D.NPCS.length===20&&typeof ITEM_LIST!=='undefined'&&ITEM_LIST.length===383);

      return r;
    } catch(err){ return {fatal:String(err&&err.stack||err),stack:String(err&&err.stack||'').slice(0,300)}; }
  })()`);

  if (out && out.fatal){
    ok('runtime', false, out.fatal + ' | ' + (out.stack || ''));
  } else {
    ok('V.version', out.version);
    ok('V.legacyTagRetired', out.legacyTag);
    ok('A.chipFound', out.A && out.A.chip);
    ok('A.tabWorld', out.A && out.A.tab === 'world', out.A && out.A.tab);
    ok('A.sceneHopepeak', out.A && out.A.scene === 'hopepeak', out.A && out.A.scene);
    ok('A.sheetClosed', out.A && out.A.sheetAfter === 0, out.A && out.A.sheetAfter);
    ok('A.wraps', out.A && out.A.enterWrap && out.A.labEnterWrap && out.A.openWrap);
    ok('B.cards16', out.B && out.B.cards === 16, out.B && out.B.cards);
    ok('B.noDevTag', out.B && !out.B.devTag);
    ok('B.sections', out.B && out.B.sections);
    ok('B.filters7', out.B && out.B.filters === 7, out.B && out.B.filters);
    ok('B.notes3', out.B && out.B.notes === 3, out.B && out.B.notes);
    ok('B.plan2', out.B && out.B.planCards === 2, out.B && out.B.planCards);
    ok('B.allIds', out.B && out.B.allIds);
    ok('B.allButtons', out.B && out.B.allButtons);
    ok('B.wraps', out.B && out.B.sceneWrap && out.B.actionWraps);
    ok('B.filterMusic3', out.B && out.B.filterCount === 3, out.B && out.B.filterIds);
    ok('B.filterBack16', out.B && out.B.backAll === 16, out.B && out.B.backAll);
    ok('C.firstInteractive', out.C && out.C.firstMounted && out.C.firstReading);
    ok('C.firstNoSheet', out.C && out.C.firstSheets === 0, out.C && out.C.firstSheets);
    ok('C.lastInteractive', out.C && out.C.lastMounted && out.C.lastReading);
    ok('C.quickInteractive', out.C && out.C.quickMounted);
    ok('C.zeroResource', out.C && out.C.zero);
    ok('D.boardDeterministic', out.D && out.D.board);
    ok('D.placeFilter', out.D && out.D.music);
    ok('D.rejectBadFilter', out.D && out.D.reject);
    ok('D.ledgerClean', out.D && out.D.ledger);
    ok('D.hardTables', out.D && out.D.hard);
  }

  const idx = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  ok('S.mountOrder', idx.indexOf('js/data58.js') < idx.indexOf('js/core.js') &&
     idx.indexOf('js/world58.js') < idx.indexOf('js/ui58.js') &&
     idx.indexOf('js/ui58.js') < idx.indexOf('js/boot.js'));
  ok('S.cssLast', idx.indexOf('style58.css') > idx.indexOf('style57.css'));
  ok('S.pkgStyle', Array.isArray(PKG.build.files) && PKG.build.files.indexOf('style58.css') >= 0);
  const css = fs.readFileSync(path.join(ROOT, 'style58.css'), 'utf8');
  ok('S.cssClean', !/!important|@keyframes|opacity|animation|transition|transform|is-full/.test(css));
  const ui = fs.readFileSync(path.join(ROOT, 'js', 'ui58.js'), 'utf8');
  ok('S.prefixIds', ui.indexOf("data-id=\"f:") >= 0 && ui.indexOf('data-id="' + '"') < 0);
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
