/* =========================================================
   regression62.js —— FX6.2 按钮可见性与布局
   被测 data62 / style62
   A 卡片按钮不被裁切  B 场景栏分两行且滑动区够宽  C 播片提示不裁切
   D 功能保持（chip 归属/数量、按钮可点、资源零变动）  E 静态  Z 控制台
   ---------------------------------------------------------
   几何可见性断言是本次重点：历史回归只查 DOM 存在，漏掉了按钮被裁切。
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

app.setPath('userData', path.join(os.tmpdir(), 'reg62-' + Date.now()));

app.whenReady().then(async () => {
  const win = new BrowserWindow({
    width: 480, height: 760, show: false, useContentSize: true,
    webPreferences: { contextIsolation: false, nodeIntegration: false, partition: 'reg62' }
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
      var U=UI,D=DATA,F56=FX56;
      if(!U||!D||!F56) return {fatal:'modules'};
      function coins(){return [state.coins|0,(typeof FX33!=='undefined'&&FX33.crystals)?FX33.crystals():-1];}
      function g(el){if(!el)return null;var r=el.getBoundingClientRect();return {t:Math.round(r.top),h:Math.round(r.height),b:Math.round(r.bottom),l:Math.round(r.left),w:Math.round(r.width)};}

      out.version = D.FX62_VERSION === '6.2.0';
      out.c0 = coins();

      try{U.actions.fx56Go()}catch(e){}

      /* A. 角色卡按钮完整在卡内（几何可见） */
      out.A={};
      try {
        var card=document.querySelector('.fx58-card');
        var acts=card?card.querySelector('.fx56-acts'):null;
        var btns=acts?Array.prototype.slice.call(acts.querySelectorAll('.fx56-btn')):[];
        var cb=card?card.getBoundingClientRect():null;
        out.A.cardH=cb?Math.round(cb.height):0;
        out.A.actsOverflow=cb&&acts?Math.round(acts.getBoundingClientRect().bottom-cb.bottom):null;
        out.A.btnOverflowCount=btns.filter(function(b){return b.getBoundingClientRect().bottom>cb.bottom+1;}).length;
        out.A.btnCount=btns.length;
        // 全部 16 张卡按钮都在卡内
        var all=Array.prototype.slice.call(document.querySelectorAll('.fx58-card'));
        out.A.allIn=all.every(function(c){var ab=c.querySelector('.fx56-acts');if(!ab)return true;return ab.getBoundingClientRect().bottom<=c.getBoundingClientRect().bottom+1;});
      } catch(e){ out.A.err=String(e&&e.message||e); }

      /* B. 场景栏分两行、滑动区够宽 */
      out.B={};
      try {
        var bar=document.getElementById('sceneBar');
        var row=document.querySelector('.fx17-bar-row');
        var chips=Array.prototype.slice.call(row?row.querySelectorAll(':scope > .scene-chip'):[]);
        var ys=chips.map(function(c){return Math.round(c.getBoundingClientRect().top);});
        var barY=bar?Math.round(bar.getBoundingClientRect().top):-1;
        out.B.barW=bar?Math.round(bar.getBoundingClientRect().width):0;
        out.B.rowH=row?Math.round(row.getBoundingClientRect().height):0;
        // 主滑动区在第一行、常驻 chip 在第二行：两者 y 不同即分层成功
        out.B.chipLineCount=new Set(ys).size;
        out.B.barAndChipSeparate=ys.length>0 && ys.every(function(y){return Math.abs(y-barY)>=20;});
        out.B.chipCount=chips.length;
        out.B.barChips=bar?bar.querySelectorAll('.scene-chip').length:0;
        out.B.barCanScroll=bar?(bar.scrollWidth>bar.clientWidth):false;
      } catch(e){ out.B.err=String(e&&e.message||e); }

      /* C. 播片提示不裁切、不溢出视口 */
      out.C={};
      try {
        var F=FX56;
        F.ensure().people.hinata={};
        U.actions.fx56Meet('z:hinata');
        var cine=document.getElementById('fx56Cine');
        var tip=cine?cine.querySelector('.fx56-tip'):null;
        var box=cine?cine.querySelector('.fx56-box'):null;
        out.C.mounted=!!cine;
        out.C.tipInBox=tip&&box?Math.round(tip.getBoundingClientRect().bottom-box.getBoundingClientRect().bottom):null;
        out.C.cineOverflow=cine?Math.round(cine.getBoundingClientRect().bottom-window.innerHeight):null;
        out.C.tipText=tip?tip.textContent:'';
        if(cine&&UI56._tw){clearInterval(UI56._tw);UI56._tw=null;}
        if(cine)UI56.close(false);
      } catch(e){ out.C.err=String(e&&e.message||e); }

      /* D. 功能保持 */
      out.D={};
      try {
        var w=World.w();
        out.D.chip56=!!document.querySelector('.fx56-chip');
        out.D.chip38=!!document.querySelector('.fx38-chip');
        out.D.chip41=!!document.querySelector('.fx17-bar-row .fx41-chip');
        out.D.pageFarm=!!document.querySelector('.tab[data-tab="farm"]');
        // 卡片按钮仍能打开播片
        var b0=document.querySelector('.fx56-card[data-fx56-id="hinata"] .fx56-btn[data-act="fx56Meet"]');
        if(b0)b0.click();
        out.D.btnOpens=!!document.getElementById('fx56Cine');
        if(document.getElementById('fx56Cine')){if(UI56._tw){clearInterval(UI56._tw);UI56._tw=null;}UI56.close(false);}
        var c1=coins();
        out.D.zero=c1[0]===out.c0[0]&&c1[1]===out.c0[1];
        out.D.tables=D.SCENES.length===25&&D.NPCS.length===20&&typeof ITEM_LIST!=='undefined'&&ITEM_LIST.length===383;
      } catch(e){ out.D.err=String(e&&e.message||e); }

      // 复位存档
      try{World.w().fx56={people:{},sceneDay:0};}catch(e){}
      return out;
    } catch(err){ return {fatal:String(err&&err.stack||err)}; }
  })()`);

  if (out && out.fatal){
    ok('runtime', false, out.fatal);
  } else {
    ok('V.version', out.version, out.version ? '' : VER);
    ok('A.cardNotClipped', out.A && out.A.actsOverflow !== null && out.A.actsOverflow <= 1, out.A && out.A.actsOverflow);
    ok('A.noBtnOverflow', out.A && out.A.btnOverflowCount === 0, out.A && out.A.btnOverflowCount);
    ok('A.buttonsPresent', out.A && out.A.btnCount >= 2, out.A && out.A.btnCount);
    ok('A.allCardsIn', out.A && out.A.allIn === true);
    ok('B.barWide', out.B && out.B.barW >= 300, out.B && out.B.barW);
    ok('B.twoLines', out.B && out.B.barAndChipSeparate === true, out.B && ('bar/chip y差 ' + out.B.barAndChipSeparate));
    ok('B.chipsKept', out.B && out.B.chipCount === 7, out.B && out.B.chipCount);
    ok('B.barChipsCapped', out.B && out.B.barChips <= 9, out.B && out.B.barChips);
    ok('C.mounted', out.C && out.C.mounted);
    ok('C.tipNotClipped', out.C && out.C.tipInBox !== null && out.C.tipInBox <= 0, out.C && out.C.tipInBox);
    ok('C.noViewportOverflow', out.C && out.C.cineOverflow !== null && out.C.cineOverflow <= 0, out.C && out.C.cineOverflow);
    ok('D.chip56', out.D && out.D.chip56);
    ok('D.chip38', out.D && out.D.chip38);
    ok('D.chip41', out.D && out.D.chip41);
    ok('D.farmTab', out.D && out.D.pageFarm);
    ok('D.btnStillWorks', out.D && out.D.btnOpens);
    ok('D.zeroResource', out.D && out.D.zero);
    ok('D.tables', out.D && out.D.tables);
  }

  const idx = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  ok('S.mountOrder', idx.indexOf('js/data62.js') < idx.indexOf('js/core.js') &&
     idx.lastIndexOf('style62.css') > idx.lastIndexOf('style61.css'));
  const css = fs.readFileSync(path.join(ROOT, 'style62.css'), 'utf8');
  ok('S.cssClean', !/!important|@keyframes|opacity|animation|transition|transform|is-full/.test(css));
  ok('S.pkgStyle', Array.isArray(PKG.build.files) && PKG.build.files.indexOf('style62.css') >= 0);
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
