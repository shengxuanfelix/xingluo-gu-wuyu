/* =========================================================
   regression60.js —— FX6.0 全游戏界面体验
   被测 data60 / ui60 / style60
   A 播片退出与提示  B 来信展开态  C 完成态按钮  D 会议下一步  E 静态  Z 控制台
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

app.setPath('userData', path.join(os.tmpdir(), 'reg60-' + Date.now()));

app.whenReady().then(async () => {
  const win = new BrowserWindow({
    width: 480, height: 720, show: false, useContentSize: true,
    webPreferences: { contextIsolation: false, nodeIntegration: false, partition: 'reg60' }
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
      var U=UI, U55=UI55, U56=UI56, U57=UI57, U58=UI58, U60=UI60, D=DATA;
      if(!U||!U55||!U56||!U57||!U58||!U60||!D) return {fatal:'modules '+[!!U,!!U55,!!U56,!!U57,!!U58,!!U60,!!D].join(',')};
      function clearTimer(){if(U56._tw){clearInterval(U56._tw);U56._tw=null;}}
      function coins(){return [state.coins|0,(typeof FX33!=='undefined'&&FX33.crystals)?FX33.crystals():-1];}
      function closeCine(){clearTimer();try{if(document.getElementById('fx56Cine'))U56.close(false);}catch(e){}try{if(document.getElementById('fx57Cine'))U57.close(false);}catch(e){}}
      function esc(){var e=new KeyboardEvent('keydown',{key:'Escape',code:'Escape',bubbles:true});document.dispatchEvent(e);}

      out.version = D.FX60_VERSION === '6.0.0';
      out.c0 = coins();

      /* A 播片提示与 ESC */
      out.A={};
      try { U.actions.fx56Go(); } catch(e){}
      try { U.actions.fx56Meet('z:hinata'); } catch(e){}
      out.A.mounted = !!document.getElementById('fx56Cine');
      out.A.tipTyping = (document.querySelector('.fx56-tip')||{}).textContent||'';
      if(document.getElementById('fx56Cine')) document.getElementById('fx56Cine').click();
      out.A.tipReady = (document.querySelector('.fx56-tip')||{}).textContent||'';
      esc();
      out.A.escClosed = !document.getElementById('fx56Cine');
      /* Lab 播片 ESC */
      try { U.actions.fx56Go(); } catch(e){}
      try { U.actions.fx57Go(); } catch(e){}
      try { U.actions.fx57Meet('z:okarin'); } catch(e){}
      out.A.labMounted = !!document.getElementById('fx57Cine');
      esc();
      out.A.labEscClosed = !document.getElementById('fx57Cine');
      closeCine();

      /* B 来信展开态跨重绘 */
      out.B={};
      var host=document.createElement('div');host.id='uxHost';document.body.appendChild(host);
      try { host.innerHTML=UI22.prepCard(); } catch(e){}
      var card=document.getElementById('fx55Card');
      out.B.card=!!card;
      if(card){
        try { U.actions.fx55Open('z:open'); } catch(e){}
        out.B.opened=card.classList.contains('fx55-open');
        try { host.innerHTML=UI22.prepCard(); } catch(e){}
        var again=document.getElementById('fx55Card');
        out.B.persisted=!!again&&again.classList.contains('fx55-open');
        try { U.actions.fx55Fold('z:fold'); } catch(e){}
      }

      /* C 完成态按钮：只留重读 */
      out.C={};
      try {
        var w=World.w();w.fx56={people:{},sceneDay:0};
        var seq=FX56.story('hinata'),p=FX56.ensure().people.hinata;
        p.seen=seq.map(function(s){return String(s.id);});p.afford=10;
        var h=U58.cardHTML(FX56.roster()[0]);
        out.C.noMeet=h.indexOf('data-act="fx56Meet"')<0;
        out.C.noDrink=h.indexOf('data-act="fx56Drink"')<0;
        out.C.hasReplay=h.indexOf('data-act="fx56Replay"')>=0;
        out.C.cleared=h.indexOf('fx56-prog-done')>=0;
      } catch(e){ out.C.err=String(e&&e.message||e); }

      /* D 会议下一步 */
      out.D={};
      try {
        var w2=World.w();w2.fx57={people:{},sceneDay:0,meeting:{seen:false,marks:{}}};
        var mh=U57.meetingHTML();
        out.D.gap=mh.indexOf('还差')>=0||mh.indexOf('差 ')>=0;
        out.D.go=mh.indexOf('data-act="fx57Meet"')>=0&&mh.indexOf('fx57-meet-go')>=0;
        out.D.keepsDisabled=mh.indexOf('fx57-meet-btn')>=0;
        var goBtn=mh.indexOf('fx57-meet-go')>=0?true:false;
        if(goBtn){
          var match=mh.match(/data-id="z:([a-z]+)"/);
          if(match){ try{U.actions.fx57Meet('z:'+match[1]);}catch(e){} }
        }
        out.D.goOpens=!!document.getElementById('fx57Cine');
        closeCine();
      } catch(e){ out.D.err=String(e&&e.message||e); }

      /* E 守恒与包装 */
      out.E={};
      var c1=coins();
      out.E.zero=c1[0]===out.c0[0]&&c1[1]===out.c0[1];
      out.E.wraps=!!(U56.nextBeat._fx60Wrapped&&U57.nextBeat._fx60Wrapped&&U57.meetingHTML._fx60Wrapped&&U58.cardHTML._fx60Wrapped);
      out.E.tables=D.SCENES.length===25&&D.NPCS.length===20&&typeof ITEM_LIST!=='undefined'&&ITEM_LIST.length===383;
      out.E.init=!!(U60._init&&U60._init.esc&&U60._init.meeting&&U60._init.letter&&U60._init.done);
      try { host.parentNode&&host.parentNode.removeChild(host); } catch(e){}
      var w3=World.w();w3.fx56={people:{},sceneDay:0};w3.fx57={people:{},sceneDay:0,meeting:{seen:false,marks:{}}};
      return out;
    } catch(err){ return {fatal:String(err&&err.stack||err),stack:String(err&&err.stack||'').slice(0,300)}; }
  })()`);

  if (out && out.fatal){
    ok('runtime', false, out.fatal + ' | ' + (out.stack || ''));
  } else {
    ok('V.version', out.version);
    ok('A.cineMounted', out.A && out.A.mounted);
    ok('A.tipTyping', out.A && out.A.tipTyping === '点一下显示全文', out.A && out.A.tipTyping);
    ok('A.tipReady', out.A && out.A.tipReady === '点一下继续', out.A && out.A.tipReady);
    ok('A.escClose', out.A && out.A.escClosed);
    ok('A.labMounted', out.A && out.A.labMounted);
    ok('A.labEscClose', out.A && out.A.labEscClosed);
    ok('B.cardExists', out.B && out.B.card);
    ok('B.opened', out.B && out.B.opened);
    ok('B.persisted', out.B && out.B.persisted);
    ok('C.noMeet', out.C && out.C.noMeet);
    ok('C.noDrink', out.C && out.C.noDrink);
    ok('C.hasReplay', out.C && out.C.hasReplay);
    ok('C.cleared', out.C && out.C.cleared);
    ok('D.gapShown', out.D && out.D.gap);
    ok('D.goButton', out.D && out.D.go && out.D.keepsDisabled);
    ok('D.goOpens', out.D && out.D.goOpens);
    ok('E.zeroResource', out.E && out.E.zero);
    ok('E.wraps', out.E && out.E.wraps);
    ok('E.tables', out.E && out.E.tables);
    ok('E.init', out.E && out.E.init);
  }

  const idx = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  ok('S.mountOrder', idx.indexOf('js/data60.js') < idx.indexOf('js/core.js') &&
     idx.indexOf('js/ui60.js') > idx.indexOf('js/ui58.js') &&
     idx.indexOf('js/ui60.js') < idx.indexOf('js/boot.js') &&
     idx.lastIndexOf('style60.css') > idx.lastIndexOf('style58.css'));
  const css = fs.readFileSync(path.join(ROOT, 'style60.css'), 'utf8');
  ok('S.cssClean', !/!important|@keyframes|opacity|animation|transition|transform|is-full/.test(css));
  ok('S.cssFocus', css.indexOf(':focus-visible') >= 0);
  ok('S.pkgStyle', Array.isArray(PKG.build.files) && PKG.build.files.indexOf('style60.css') >= 0);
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
