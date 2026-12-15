/* =========================================================
   regression65.js —— FX6.5 希望峰剧情深度扩展 · 播片回归
   验证扩展剧本运行时生效、才能标签显示、旧契约（门槛/去重/守恒/
   锚点）不变、七海红线零命中、控制台无错。隔离存档，save no-op。
   ========================================================= */
'use strict';
const { app, BrowserWindow } = require('electron');
const path = require('path');
const fs = require('fs');
const wait = ms => new Promise(r => setTimeout(r, ms));
const RESULTS = [];
function ok(name, cond, extra){ RESULTS.push({ name, pass:!!cond, extra }); }

app.whenReady().then(async () => {
  const win = new BrowserWindow({
    width:480, height:720, show:false,
    webPreferences:{ contextIsolation:false, nodeIntegration:false, partition:'reg65' }
  });
  const consoleErrors = [];
  win.webContents.on('console-message', (e,lvl,msg) => {
    if (lvl>=2){ const s=String(msg); if (s.indexOf('[load]')<0 && s.indexOf('Security Warning')<0) consoleErrors.push(s.slice(0,160)); }
  });
  await win.webContents.session.clearStorageData({ storages:['localstorage'] });
  await win.loadFile(path.join(__dirname,'..','index.html'));
  await wait(2600);

  const out = await win.webContents.executeJavaScript(`(function(){
    try {
      window.save=function(){};window.saveSoon=function(){};try{World.save=function(){}}catch(e){}
      var r={};
      var F=(typeof FX56!=='undefined')?FX56:null, U=(typeof UI56!=='undefined')?UI56:null;
      var X=(typeof FX65!=='undefined')?FX65:null, V=(typeof UI65!=='undefined')?UI65:null;
      var D=(typeof DATA!=='undefined')?DATA:null, GU=(typeof UI!=='undefined')?UI:null;
      var A=(GU&&GU.actions)?GU.actions:{};
      if(!F||!U||!X||!V||!D){r.fatal='modules '+[!!F,!!U,!!X,!!V,!!D].join(',');return r;}
      function reset(){var w=World.w();w.fx56={people:{},sceneDay:0};return w.fx56;}
      function coins(){var w=World.w();return [w.coins|0,(typeof FX33!=='undefined'&&FX33.crystals)?FX33.crystals():-1];}
      function clearTimer(){if(U._tw){clearInterval(U._tw);U._tw=null;}}

      /* A 扩展剧本生效 */
      r.A={};
      r.A.wrapped=!!F.story._fx65Wrapped && !!U.nextBeat._fx65Wrapped;
      r.A.version=String(D.FX65_VERSION||'')==='6.5.0';
      /* h1 开场旁白含山谷来客视角（新文本），且旧锚点在 */
      var h1=F.story('hinata')[0];
      r.A.newText=!!h1 && h1.beats.some(function(b){return b.s&&b.s.indexOf('你从山谷来')>=0;});
      r.A.anchor=F.story('hinata')[0].choice.opts.some(function(o){return o.id==='fill'&&o.after.some(function(b){return b.s&&b.s.indexOf('你写什么都行')>=0;});});
      r.A.structure16=F.roster().every(function(x){var s=F.story(x.id);return s.length===5&&s.filter(function(y){return y.ending;}).length===1;});
      /* 拍数扩展：至少一人比旧剧本拍多 */
      var old=D.FX56B_STORY;
      r.A.expanded=F.roster().some(function(x){
        var e=F.story(x.id),o=old[x.id];
        return e.reduce(function(a,s){return a+s.beats.length;},0)>o.reduce(function(a,s){return a+s.beats.length;},0);
      });

      /* B 旧契约：门槛/去重/守恒不变 */
      reset();
      r.B={};
      r.B.gates=F.roster().every(function(x){var seq=F.story(x.id),cum=0;return seq.every(function(s){if(s.need>cum)return false;cum+=s.aff;return true;});});
      var c0=coins();
      var b1=F.begin('hinata',null,false,'meet');
      r.B.begin=b1.ok&&b1.seg==='h1'&&b1.beats.length>=6&&!!b1.choice&&b1.beats[0].t==='n';
      var ch=F.choose('hinata','h1','fill');
      var b2=F.begin('hinata',null,false,'meet');
      var c1=coins();
      r.B.dailyLock=ch.ok&&!b2.ok&&b2.msg===D.FX56B_TEXTS.locked;
      r.B.coin0=c0[0]===c1[0]&&c0[1]===c1[1];

      /* C 播片才能标签 */
      reset();clearTimer();r.C={};
      U.enter();
      if(A.fx56Meet) A.fx56Meet('z:hinata');
      r.C.mounted=!!document.getElementById('fx56Cine');
      /* 推进到第一条台词 */
      var guard=0;
      while(guard++<8){clearTimer();var who=document.getElementById('fx56Who');if(who&&who.getAttribute('data-title'))break;U.nextBeat();}
      var who=document.getElementById('fx56Who');
      r.C.title=!!who&&!!who.getAttribute('data-title')&&who.getAttribute('data-title').indexOf('超高校级')>=0;
      /* 旁白行不带才能标签 */
      clearTimer();
      for(var k=0;k<20;k++){var t=document.getElementById('fx56Txt');if(t&&t.className.indexOf('narr')>=0)break;U.nextBeat();}
      var who2=document.getElementById('fx56Who');
      r.C.narrNoTitle=!!who2&&!who2.getAttribute('data-title');
      if(U.close)U.close(false);

      /* D 七海红线：文本零禁词 + 呼应词 */
      r.D={};
      var ct=JSON.stringify(F.story('chiaki'));
      r.D.noBan=!/绝望|贾巴沃克岛|学级裁判|结婚|婚姻/.test(ct);
      r.D.echo=/第三台/.test(ct)&&/音量键/.test(ct);

      reset();
      return r;
     } catch(err){ return {fatal:String(err&&err.message||err),stack:String(err&&err.stack||'').slice(0,240)}; }
   })()`);

  if (out && out.fatal) ok('runtime', false, out.fatal + ' | ' + (out.stack||''));
  else {
    ok('A.wrapped', out.A && out.A.wrapped);
    ok('A.version', out.A && out.A.version);
    ok('A.newText', out.A && out.A.newText);
    ok('A.anchor', out.A && out.A.anchor);
    ok('A.structure16', out.A && out.A.structure16);
    ok('A.expanded', out.A && out.A.expanded);
    ok('B.gates', out.B && out.B.gates);
    ok('B.begin', out.B && out.B.begin);
    ok('B.dailyLock', out.B && out.B.dailyLock);
    ok('B.coin0', out.B && out.B.coin0);
    ok('C.mounted', out.C && out.C.mounted);
    ok('C.title', out.C && out.C.title, out.C && out.C.title);
    ok('C.narrNoTitle', out.C && out.C.narrNoTitle);
    ok('D.noBan', out.D && out.D.noBan);
    ok('D.echo', out.D && out.D.echo);
  }

  const root = path.join(__dirname,'..');
  const idx = fs.readFileSync(path.join(root,'index.html'),'utf8');
  ok('S.order', idx.indexOf('js/data65.js') < idx.indexOf('js/core.js') &&
     idx.indexOf('js/world65.js') > idx.indexOf('js/world56.js') &&
     idx.indexOf('js/world65.js') < idx.indexOf('js/ui56.js') &&
     idx.indexOf('js/ui65.js') > idx.indexOf('js/ui56.js') &&
     idx.indexOf('js/ui65.js') < idx.indexOf('js/boot.js'));
  const css = fs.readFileSync(path.join(root,'style65.css'),'utf8');
  ok('S.cssClean', !/!important|@keyframes|opacity|animation|transition|transform|is-full/.test(css));
  ok('Z.consoleErrors', consoleErrors.length===0, consoleErrors.slice(0,3));

  const pass = RESULTS.filter(x=>x.pass).length;
  const fail = RESULTS.length - pass;
  console.log('TOTAL=' + RESULTS.length + ' PASS=' + pass + ' FAIL=' + fail + ' CONSOLE_ERRORS=' + consoleErrors.length);
  RESULTS.filter(x=>!x.pass).forEach(x=>console.log('  ✗ ' + x.name + (x.extra!==undefined?' :: '+JSON.stringify(x.extra):'')));
  app.quit();
}).catch(e => {
  console.log('TOTAL=1 PASS=0 FAIL=1 CONSOLE_ERRORS=0');
  console.log('  ✗ runtime :: ' + String(e&&e.stack||e));
  try{app.quit();}catch(e2){}
});
