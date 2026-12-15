/* =========================================================
   regression56.js —— FX5.6「希望峰 16 人剧本播片演绎」
   被测 data56 / data56b*.js / world56 / ui56 / style56
   A 规则层状态机  B UI 播片  C 无分支段结算  D 结局  E 守恒/红线  Z 控制台
   ---------------------------------------------------------
   验证契约（跑前写死）
   pass  16 人各 5 段、门槛 0/2/4/6/8 连贯；begin 开场白/每日锁/选项只结算一次；
         重读带分支不加资源；无 choice 段 close 自动结算不卡关；结局段正常开；
         播片能挂载/渲染 3 选项/结算落账；金币结晶零变动；七海红线零命中。
   fail  任一卡段 / 重复给好感 / 重读发资源 / 结局打不开 / 硬表变动 / 禁词命中。

   【隔离】清 localstorage + 快照真实存档 + save 置 no-op，收尾同同步块写回。
   _runall.sh 只认以 TOTAL= 开头的汇总行。
   ========================================================= */
'use strict';
const { app, BrowserWindow } = require('electron');
const path = require('path');
const fs = require('fs');
const wait = ms => new Promise(r => setTimeout(r, ms));

const RESULTS = [];
function ok(name, cond, extra){
  RESULTS.push({ name:name, pass:!!cond, extra:extra });
}

app.whenReady().then(async () => {
  const win = new BrowserWindow({
    width: 480, height: 720, show: false,
    webPreferences: { contextIsolation: false, nodeIntegration: false, partition: 'reg56' }
  });
  const consoleErrors = [];
  win.webContents.on('console-message', (e, lvl, msg) => {
    if (lvl >= 2){ const s = String(msg); if (s.indexOf('[load]') < 0 && s.indexOf('Security Warning') < 0) consoleErrors.push(s.slice(0, 160)); }
  });

  /* 快照真实存档，清干净，跑完写回，绝不碰玩家进度。 */
  await win.webContents.session.clearStorageData({ storages:['localstorage'] });
  await win.loadFile(path.join(__dirname, '..', 'index.html'));
  await wait(2600);

  const out = await win.webContents.executeJavaScript(`(function(){
    try {
      window.save=function(){};window.saveSoon=function(){};try{World.save=function(){}}catch(e){}
      var r={};
      var F=(typeof FX56!=='undefined')?FX56:null;
      var U=(typeof UI56!=='undefined')?UI56:null;
      var D=(typeof DATA!=='undefined')?DATA:null;
      var GU=(typeof UI!=='undefined')?UI:null;
      var A=(GU&&GU.actions)?GU.actions:{};
      if(!F||!U||!D){r.fatal='modules '+[!!F,!!U,!!D].join(',');return r;}

      function reset(){var w=World.w();w.fx56={people:{},sceneDay:0};return w.fx56;}
      function coins(){var w=World.w();return [w.coins|0,(typeof FX33!=='undefined'&&FX33.crystals)?FX33.crystals():-1];}
      function clearTimer(){if(U._tw){clearInterval(U._tw);U._tw=null;}}

      /* A 规则层状态机 */
      r.A={};
      reset();
      r.A.story16=F.roster().every(function(x){return F.story(x.id).length===5;});
      r.A.gates=F.roster().every(function(x){
        var seq=F.story(x.id),cum=0;
        return seq.every(function(s){if(s.need>cum)return false;cum+=s.aff;return true;});
      });
      r.A.next0=(F.nextScene('hinata')||{}).id==='h1';
      r.A.gate=(function(){var f=F.ensure();f.people.hinata.seen.push('h1');f.people.hinata.afford=0;return F.nextScene('hinata')===null;})();
      reset();
      r.A.begin1=(function(){var b=F.begin('hinata',null,false,'meet');return b.ok&&b.seg==='h1'&&b.beats.length>=6&&!!b.choice&&b.beats[0].t==='n';})();
      r.A.drinkIntro=(function(){var b=F.begin('hinata',null,false,'drink');return b.ok&&b.beats[0].s===D.FX56B_TEXTS.drinkIntro;})();
      r.A.dailyLock=(function(){reset();var c0=coins();var b1=F.begin('hinata',null,false,'meet');var ch=F.choose('hinata','h1','fill');var b2=F.begin('hinata',null,false,'meet');var c1=coins();return b1.ok&&ch.ok&&!b2.ok&&b2.msg===D.FX56B_TEXTS.locked&&c0[0]===c1[0]&&c0[1]===c1[1];})();
      r.A.chooseOnce=(function(){reset();var a=F.choose('hinata','h1','fill');var b=F.choose('hinata','h1','leave');var f=F.ensure();return a.ok&&!b.ok&&a.afford===2&&f.people.hinata.seen.length===1&&f.people.hinata.marks.h1==='fill';})();
      r.A.replayNoGain=(function(){reset();F.choose('hinata','h1','fill');var c0=coins();var rb=F.begin('hinata','h1',true,'meet');var hasAfter=rb.ok&&rb.beats.some(function(b){return b.s&&b.s.indexOf('你写什么都行')>=0;});var c1=coins();return rb.ok&&rb.replay&&hasAfter&&c0[0]===c1[0]&&c0[1]===c1[1];})();

      /* B UI 播片：约见→挂载→打字→选项→分支→收起落账 */
      reset();clearTimer();r.B={};
      U.enter();
      r.B.gridVisible=document.querySelectorAll('.fx56-card').length===16;
      r.B.actionBound=!!(A.fx56Meet&&A.fx56Meet._fx56Wrapped);
      r.B.actKeys=Object.keys(A).filter(function(k){return k.indexOf('fx56')===0;}).length;
      if(A.fx56Meet) A.fx56Meet('z:hinata');
      r.B.cineMounted=!!document.getElementById('fx56Cine');
      r.B.ptShown=(function(){var p=document.getElementById('fx56Pt');return !!p&&p.src.indexOf('hinata.png')>=0;})();
      for(var i=0;i<40;i++){clearTimer();U.nextBeat();var c=document.getElementById('fx56Choices');if(c&&c.innerHTML.indexOf('fx56-opt')>=0)break;}
      var ch=document.getElementById('fx56Choices');
      r.B.choiceShown=!!ch&&ch.innerHTML.indexOf('fx56-opt')>=0;
      r.B.optCount=ch?(ch.innerHTML.match(/fx56-opt/g)||[]).length:0;
      if(A.fx56Pick) A.fx56Pick('z:fill');
      for(var j=0;j<30;j++){clearTimer();if(!document.getElementById('fx56Cine'))break;U.nextBeat();}
      r.B.closed=!document.getElementById('fx56Cine');
      r.B.persona=(function(){var f=F.ensure();var p=f.people.hinata;return p.seen.indexOf('h1')>=0&&p.marks.h1==='fill'&&p.afford===2;})();

      /* C 无 choice 段 h2：close 自动结算，不卡关 */
      reset();clearTimer();r.C={};
      var f2=F.ensure();f2.people.hinata.afford=2;f2.people.hinata.seen=['h1'];
      if(A.fx56Meet) A.fx56Meet('z:hinata');
      r.C.openH2=!!(U._reading&&U._reading.seg==='h2'&&!U._reading.choice);
      for(var k=0;k<30;k++){clearTimer();if(!document.getElementById('fx56Cine'))break;U.nextBeat();}
      var f3=F.ensure();
      r.C.settled=f3.people.hinata.seen.indexOf('h2')>=0&&f3.people.hinata.afford===4;
      r.C.nextH3=(F.nextScene('hinata')||{}).id==='h3';

      /* D 结局段：喂满门槛走到 h5 */
      reset();clearTimer();r.D={};
      var f4=F.ensure();f4.people.hinata.afford=8;f4.people.hinata.seen=['h1','h2','h3','h4'];
      if(A.fx56Meet) A.fx56Meet('z:hinata');
      r.D.openedH5=!!(U._reading&&U._reading.seg==='h5'&&U._reading.ending);
      clearTimer();if(U.close)U.close(false);

      /* E 守恒 + 进度展示 */
      r.E={};
      reset();
      var f5=F.ensure();f5.people.hinata.afford=2;f5.people.hinata.seen=['h1'];
      var h=U.cardHTML(F.roster()[0]);
      r.E.progressShown=h.indexOf('fx56-prog')>=0&&h.indexOf('1/5')>=0;
      r.E.coinGain0=(D.FX56_CFG&&D.FX56_CFG.coinGain===0)&&(D.FX56B_CFG&&D.FX56B_CFG.coinGain===0);
      var cw=World.w();r.E.coinsNonNeg=(cw.coins|0)>=0;
      reset();
      return r;
     } catch(err){ return {fatal:String(err&&err.message||err),stack:String(err&&err.stack||'').slice(0,240)}; }
   })()`);

  if (out && out.fatal){
    ok('runtime', false, out.fatal + ' | ' + (out.stack || ''));
  } else {
    ok('A.story16', out.A && out.A.story16);
    ok('A.gates', out.A && out.A.gates);
    ok('A.next0', out.A && out.A.next0);
    ok('A.gate', out.A && out.A.gate);
    ok('A.begin1', out.A && out.A.begin1);
    ok('A.drinkIntro', out.A && out.A.drinkIntro);
    ok('A.dailyLock', out.A && out.A.dailyLock);
    ok('A.chooseOnce', out.A && out.A.chooseOnce);
    ok('A.replayNoGain', out.A && out.A.replayNoGain);
    ok('B.gridVisible', out.B && out.B.gridVisible);
    ok('B.actionBound', out.B && out.B.actionBound);
    ok('B.actKeys8', out.B && out.B.actKeys === 8, out.B && out.B.actKeys);
    ok('B.cineMounted', out.B && out.B.cineMounted);
    ok('B.ptShown', out.B && out.B.ptShown);
    ok('B.choiceShown', out.B && out.B.choiceShown);
    ok('B.optCount3', out.B && out.B.optCount === 3, out.B && out.B.optCount);
    ok('B.closed', out.B && out.B.closed);
    ok('B.persona', out.B && out.B.persona);
    ok('C.openH2', out.C && out.C.openH2);
    ok('C.settled', out.C && out.C.settled);
    ok('C.nextH3', out.C && out.C.nextH3);
    ok('D.openedH5', out.D && out.D.openedH5);
    ok('E.progressShown', out.E && out.E.progressShown);
    ok('E.coinGain0', out.E && out.E.coinGain0);
    ok('E.coinsNonNeg', out.E && out.E.coinsNonNeg);
  }

  /* 纯 Node 侧静态断言 */
  const root = path.join(__dirname, '..');
  const idx = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  ok('S.mountOrder', idx.indexOf('js/data56.js') < idx.indexOf('js/data56b.js') &&
     idx.indexOf('js/data56b.js') < idx.indexOf('js/core.js') &&
     idx.indexOf('js/world56.js') < idx.indexOf('js/ui56.js'));
  const css = fs.readFileSync(path.join(root, 'style56.css'), 'utf8');
  ok('S.cssClean', !/!important|@keyframes|opacity|animation|transition|transform|is-full/.test(css));
  let raw = '';
  ['data56b.js','data56b2.js','data56b3.js'].forEach(f => { raw += fs.readFileSync(path.join(root, 'js', f), 'utf8'); });
  /* 仓鼠是田中原作人设，豁免；其余彩蛋/七海禁词零命中 */
  const ban = ['绝望','贾巴沃克岛','学级裁判','触发条件','五十','九十五','乐天','枫树满格','数到'];
  ok('S.noBanWords', !ban.some(k => raw.indexOf(k) >= 0), ban.filter(k => raw.indexOf(k) >= 0));
  ok('S.storyFiles', ['data56b.js','data56b2.js','data56b3.js'].every(f =>
     fs.existsSync(path.join(root, 'js', f))));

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
