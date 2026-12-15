/* =========================================================
   regression61.js —— FX6.1 希望峰 / Lab 界面深化
   被测 data61 / ui61 / style61
   A 段标题勘误  B 完成态推荐按钮  C 地点人数  D 上次见面
   E 会议已见人数  F 播片切页  G 静态  Z 控制台
   ---------------------------------------------------------
   隔离：临时 userData + 清 localstorage + save no-op。
   版本断言用当前层常量 === pkg.version，历史层不锁死。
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

app.setPath('userData', path.join(os.tmpdir(), 'reg61-' + Date.now()));

app.whenReady().then(async () => {
  const win = new BrowserWindow({
    width: 480, height: 720, show: false, useContentSize: true,
    webPreferences: { contextIsolation: false, nodeIntegration: false, partition: 'reg61' }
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
      var U=UI, U56=UI56, U57=UI57, U58=UI58, U61=UI61, D=DATA;
      if(!U||!U56||!U57||!U58||!U61||!D) return {fatal:'modules '+[!!U,!!U56,!!U57,!!U58,!!U61,!!D].join(',')};
      function clearTimer(){if(U56._tw){clearInterval(U56._tw);U56._tw=null;}}
      function closeCine(){clearTimer();try{if(document.getElementById('fx56Cine'))U56.close(false);}catch(e){}try{if(document.getElementById('fx57Cine'))U57.close(false);}catch(e){}}
      function coins(){return [state.coins|0,(typeof FX33!=='undefined'&&FX33.crystals)?FX33.crystals():-1];}

      out.version = D.FX61_VERSION === '6.1.0';
      out.c0 = coins();

      /* A. 段标题勘误：h1 的占位 label 在 mount 后应显示可读标题 */
      out.A = {};
      try {
        var fixed = U61.fixLabel({ id:'hinata', seg:'h1', label:'空标签', beats:[] });
        out.A.h1 = fixed.label;
        var keep = U61.fixLabel({ id:'hinata', seg:'h2', label:'赶时间的人', beats:[] });
        out.A.h2 = keep.label;
        out.A.fixTable = !!D.FX61_SEG_LABEL && D.FX61_SEG_LABEL.h1 === '名牌还空着';
      } catch(e){ out.A.err = String(e&&e.message||e); }

      /* B. 走完线的人推荐卡改为「重读」 */
      out.B = {};
      try {
        var w=World.w(); w.fx56={people:{},sceneDay:0}; w.fx58={filter:'all',boardDay:0,readBoard:[]};
        var F56=FX56, F58=FX58, f=F56.ensure();
        /* 所有人填满 seen，推荐仍返回 2 人，但按钮应为重读 */
        F56.roster().forEach(function(r){var seq=F56.story(r.id);var p=f.people[r.id];p.seen=seq.map(function(s){return String(s.id);});p.afford=10;});
        var html=U58.planHTML();
        out.B.recCount=(F58.recommend()||[]).length;
        out.B.hasReplay=html.indexOf('data-act="fx56Replay"')>=0;
        out.B.hasGo=html.indexOf('data-act="fx58Meet"')>=0;
        out.B.replayText=html.indexOf('>重读</button>')>=0;
      } catch(e){ out.B.err = String(e&&e.message||e); }

      /* C. 地点 chip 显示在场人数 */
      out.C = {};
      try {
        var nav=U58.navHTML();
        out.C.hasCount=/教室 · \\d/.test(nav)||/全部 · \\d/.test(nav);
        out.C.allCount=FX58?FX58.roster().length:0;
      } catch(e){ out.C.err = String(e&&e.message||e); }

      /* D. 上次见面行：垫高天数，保证「昨天」有正数含义 */
      out.D = {};
      try {
        if(state.day<3) state.day=5;
        var d=World.w().fx56.people.hinata;
        d.lastMeet=0; out.D.none=U61.lastLine('hinata');
        d.lastMeet=state.day; out.D.today=U61.lastLine('hinata');
        d.lastMeet=state.day-1; out.D.yest=U61.lastLine('hinata');
        d.lastMeet=state.day-3; out.D.ago=U61.lastLine('hinata');
        var card=U58.cardHTML(F56.roster()[0]);
        out.D.inCard=card.indexOf('fx61-last')>=0;
      } catch(e){ out.D.err = String(e&&e.message||e); }

      /* E. 会议已见人数 */
      out.E = {};
      try {
        var w2=World.w(); w2.fx57={people:{},sceneDay:0,meeting:{seen:false,marks:{}}};
        var f57=FX57.ensure();
        FX57.roster().slice(0,2).forEach(function(r){
          var seq=FX57.story?FX57.story(r.id):[];
          var sid=seq.length?String(seq[0].id):'';
          f57.people[r.id]={seen:sid?[sid]:[],afford:2,marks:{},lastMeet:0,metDay:0};
        });
        var expected=0;
        FX57.roster().forEach(function(r){var pp=f57.people[r.id];if(pp&&Array.isArray(pp.seen)&&pp.seen.length)expected++;});
        var mh=U57.meetingHTML();
        out.E.badge=mh.indexOf('fx61-mt-seen')>=0;
        var mm=mh.match(/已见 (\\d)\\/(\\d)/);
        out.E.text=mm?('已见 '+mm[1]+'/'+mm[2]):mh.replace(/<[^>]+>/g,' ').replace(/\\s+/g,' ').trim().slice(0,120);
        out.E.expected='已见 '+expected+'/'+FX57.roster().length;
      } catch(e){ out.E.err = String(e&&e.message||e); }

      /* F. 播片开着时切页签先收起播片（先清空进度，避免被 B 步骤的填满状态挡住） */
      out.F = {};
      try {
        closeCine();
        var wf=World.w(); wf.fx56={people:{},sceneDay:0};
        U.actions.fx56Go();
        U.actions.fx56Meet('z:hinata');
        out.F.mounted=!!document.getElementById('fx56Cine');
        var tab=document.querySelector('.tab[data-tab="farm"]');
        if(tab) tab.click();
        out.F.closed=!document.getElementById('fx56Cine');
      } catch(e){ out.F.err = String(e&&e.message||e); }
      closeCine();

      out.G = {
        init:!!(U61._init&&U61._init.label&&U61._init.plan&&U61._init.nav&&U61._init.cards&&U61._init.meeting&&U61._init.tab),
        zero:(function(){var c=coins();return c[0]===out.c0[0]&&c[1]===out.c0[1];})(),
        tables:D.SCENES.length===25&&D.NPCS.length===20&&typeof ITEM_LIST!=='undefined'&&ITEM_LIST.length===383
      };
      return out;
    } catch(err){ return {fatal:String(err&&err.stack||err),stack:String(err&&err.stack||'').slice(0,300)}; }
  })()`);

  if (out && out.fatal){
    ok('runtime', false, out.fatal + ' | ' + (out.stack || ''));
  } else {
    ok('V.version', out.version, out.version ? '' : VER);
    ok('A.h1Fixed', out.A && out.A.h1 === '名牌还空着', out.A && out.A.h1);
    ok('A.keepOther', out.A && out.A.h2 === '赶时间的人', out.A && out.A.h2);
    ok('A.fixTable', out.A && out.A.fixTable);
    ok('B.recommendStill', out.B && out.B.recCount === 2, out.B && out.B.recCount);
    ok('B.hasReplay', out.B && out.B.hasReplay);
    ok('B.noGo', out.B && out.B.hasGo === false);
    ok('B.replayText', out.B && out.B.replayText);
    ok('C.hasCount', out.C && out.C.hasCount, out.C && out.C.err);
    ok('D.none', out.D && out.D.none && out.D.none.indexOf('还没见过') >= 0, out.D && out.D.none);
    ok('D.today', out.D && out.D.today && out.D.today.indexOf('今天见过') >= 0, out.D && out.D.today);
    ok('D.yest', out.D && out.D.yest && out.D.yest.indexOf('昨天见过') >= 0, out.D && out.D.yest);
    ok('D.ago', out.D && out.D.ago && out.D.ago.indexOf('天前') >= 0, out.D && out.D.ago);
    ok('D.inCard', out.D && out.D.inCard);
    ok('E.badge', out.E && out.E.badge);
    ok('E.text', out.E && out.E.text === out.E.expected, (out.E && out.E.text) + ' vs ' + (out.E && out.E.expected));
    ok('F.mounted', out.F && out.F.mounted);
    ok('F.closedOnTab', out.F && out.F.closed);
    ok('G.init', out.G && out.G.init);
    ok('G.zeroResource', out.G && out.G.zero);
    ok('G.tables', out.G && out.G.tables);
  }

  const idx = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  ok('S.mountOrder', idx.indexOf('js/data61.js') < idx.indexOf('js/core.js') &&
     idx.indexOf('js/ui61.js') > idx.indexOf('js/ui60.js') &&
     idx.indexOf('js/ui61.js') < idx.indexOf('js/boot.js') &&
     idx.lastIndexOf('style61.css') > idx.lastIndexOf('style60.css'));
  const css = fs.readFileSync(path.join(ROOT, 'style61.css'), 'utf8');
  ok('S.cssClean', !/!important|@keyframes|opacity|animation|transition|transform|is-full/.test(css));
  ok('S.pkgStyle', Array.isArray(PKG.build.files) && PKG.build.files.indexOf('style61.css') >= 0);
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
