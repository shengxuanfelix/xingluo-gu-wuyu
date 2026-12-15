/* =========================================================
   regression67.js —— FX6.7 架构整合回归
   验证：单源化文本零退化 / 双 decorate 消除 / 缓存指纹 /
   异常可见 / 旧契约不变 / 备份文件不进包。
   ========================================================= */
'use strict';
const path = require('path');
const fs = require('fs');
const { app, BrowserWindow } = require('electron');
const os = require('os');
const wait = ms => new Promise(r => setTimeout(r, ms));

app.setPath('userData', path.join(os.tmpdir(), 'reg67-' + Date.now()));
const RESULTS = [];
function ok(name, cond, extra){ RESULTS.push({ name, pass:!!cond, extra }); }

app.whenReady().then(async () => {
  const consoleErrors = [];
  const win = new BrowserWindow({ width:480, height:760, show:false,
    webPreferences:{ contextIsolation:false, nodeIntegration:false } });
  win.webContents.on('console-message', (e, level, message) => {
    const m = String(message || '');
    /* 与 reg66 一致：过滤 [load] 与 Electron CSP 安全警告（环境噪音，非游戏错误）。 */
    if (level >= 2 && m.indexOf('[load]') < 0 && m.indexOf('Security Warning') < 0 && m.trim())
      consoleErrors.push(m.slice(0,160));
  });
  await win.loadFile(path.join(__dirname, '..', 'index.html'));
  await wait(2300);

  const out = await win.webContents.executeJavaScript(`(function(){
    window.save=function(){};window.saveSoon=function(){};
    var F=(typeof FX56!=='undefined')?FX56:null,U=(typeof UI56!=='undefined')?UI56:null;
    var G=(typeof FX67!=='undefined')?FX67:null,V=(typeof UI67!=='undefined')?UI67:null;
    var D=(typeof DATA!=='undefined')?DATA:null,GU=(typeof UI!=='undefined'&&UI.actions)?UI.actions:{};
    if(!F||!U||!G||!V||!D){return {fatal:'modules '+[!!F,!!U,!!G,!!V,!!D].join(',')};}
    var r={};
    function reset(){World.w().fx56={people:{},sceneDay:0};}
    function coins(){var w=World.w();return [w.coins|0,(typeof FX33!=='undefined'&&FX33.crystals)?FX33.crystals():-1];}
    function clearTimer(){if(U._tw){clearInterval(U._tw);U._tw=null;}}

    /* A 单源化：包装标记 + 文本零退化（逐人逐段逐拍） */
    r.A={};
    r.A.wrapped=!!F.story._fx67Wrapped&&!!U.nextBeat._fx67Wrapped;
    r.A.version=String(D.FX67_VERSION||'')==='6.7.0';
    var allSame=true,segTotal=0;
    F.roster().forEach(function(x){
      var a=G.story(x.id),b=F.story(x.id);
      a.forEach(function(sc,i){segTotal++;if(JSON.stringify(sc)!==JSON.stringify(b[i]))allSame=false;});
    });
    r.A.textZeroDiff=allSame;r.A.segTotal=segTotal;
    r.A.structure16=F.roster().every(function(x){var s=F.story(x.id);return s.length===5&&s.filter(function(y){return y.ending;}).length===1;});

    /* B 健康度：守卫零拒绝 / 零异常 / 零回退 / 缓存生效 */
    r.B=G.diagnostics();
    r.B.healthy=r.B.guardReject===0&&r.B.errors===0&&r.B.fallback===0&&r.B.built===16&&r.B.cacheHit>0;

    /* C 双 decorate 消除：连推 N 拍，decorate 调用数 == 拍数 */
    reset();U.enter();
    if(GU.fx56Meet)GU.fx56Meet('z:hinata');
    var d0=V.diagnostics().decorates;
    var N=8;
    for(var i=0;i<N;i++){clearTimer();U.nextBeat();}
    r.C={};r.C.calls=V.diagnostics().decorates-d0;r.C.expect=N;r.C.single=r.C.calls===r.C.expect;
    r.C.oldNeutralized=!!(typeof UI65!=='undefined'&&UI65.decorate._fx67Neutralized)&&
                       !!(typeof UI66!=='undefined'&&UI66.decorate._fx67Neutralized);

    /* D 演绎视觉：才能标签 + 立绘 */
    var who=document.getElementById('fx56Who'),pt=document.getElementById('fx56Pt');
    r.D={title:who?who.getAttribute('data-title'):null,pt:pt?pt.src.split('/').pop():''};
    r.D.titleOK=!!r.D.title&&r.D.title.indexOf('超高校级')>=0;
    r.D.ptOK=r.D.pt.indexOf('hinata')>=0;

    /* E 旧契约：门槛 / 去重 / 金币守恒 / 锚点 */
    reset();r.E={};
    r.E.gates=F.roster().every(function(x){var seq=F.story(x.id),cum=0;return seq.every(function(s){if(s.need>cum)return false;cum+=s.aff;return true;});});
    var c0=coins();
    var b1=F.begin('hinata',null,false,'meet');
    r.E.begin=b1.ok&&b1.seg==='h1'&&b1.beats.length>=6&&!!b1.choice;
    var ch=F.choose('hinata','h1','fill');
    var b2=F.begin('hinata',null,false,'meet');
    var c1=coins();
    r.E.dailyLock=ch.ok&&!b2.ok&&b2.msg===D.FX56B_TEXTS.locked;
    r.E.coin守恒=c0[0]===c1[0]&&c0[1]===c1[1];
    var h1=F.story('hinata')[0];
    r.E.anchor=h1.choice.opts.some(function(o){return o.id==='fill'&&o.after.some(function(b){return b.s&&b.s.indexOf('你写什么都行')>=0;});});
    r.E.newText=h1.beats.some(function(b){return b.s&&b.s.indexOf('你从山谷来')>=0;});
    return r;
  })()`);

  if (out && out.fatal) ok('runtime', false, out.fatal);
  else {
    ok('A.wrapped', out.A && out.A.wrapped);
    ok('A.version', out.A && out.A.version);
    ok('A.textZeroDiff', out.A && out.A.textZeroDiff, out.A && out.A.segTotal);
    ok('A.structure16', out.A && out.A.structure16);
    ok('B.healthy', out.B && out.B.healthy, out.B);
    ok('C.single', out.C && out.C.single, out.C && [out.C.calls, out.C.expect]);
    ok('C.oldNeutralized', out.C && out.C.oldNeutralized);
    ok('D.titleOK', out.D && out.D.titleOK, out.D && out.D.title);
    ok('D.ptOK', out.D && out.D.ptOK, out.D && out.D.pt);
    ok('E.gates', out.E && out.E.gates);
    ok('E.begin', out.E && out.E.begin);
    ok('E.dailyLock', out.E && out.E.dailyLock);
    ok('E.coin守恒', out.E && out.E.coin守恒);
    ok('E.anchor', out.E && out.E.anchor);
    ok('E.newText', out.E && out.E.newText);
  }

  /* S 静态：加载顺序 + 备份文件不进包 */
  const idx = fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
  ok('S.order', idx.indexOf('js/data66.js') < idx.indexOf('js/data67.js') &&
     idx.indexOf('js/data67.js') < idx.indexOf('js/core.js') &&
     idx.indexOf('js/world66.js') < idx.indexOf('js/world67.js') &&
     idx.indexOf('js/ui66.js') < idx.indexOf('js/ui67.js') &&
     idx.indexOf('js/ui67.js') < idx.indexOf('js/boot.js'));
  ok('S.noBackupSrc', !fs.existsSync(path.join(__dirname,'..','js','_data65.backup.js')));
  /* 检查源 www（APK 由它 copytree 同步）；APK 内的副本是上一次构建的旧快照。 */
  const swPath = path.join(__dirname,'..','mobile','www','sw.js');
  if (fs.existsSync(swPath)) ok('S.noBackupInSW', fs.readFileSync(swPath,'utf8').indexOf('backup') < 0);
  else ok('S.noBackupInSW', false);
  ok('S.wwwJs67', fs.existsSync(path.join(__dirname,'..','mobile','www','js','world67.js')));
  ok('Z.consoleErrors', consoleErrors.length === 0, consoleErrors.slice(0,3));

  const pass = RESULTS.filter(r => r.pass).length;
  console.log('TOTAL=' + RESULTS.length + ' PASS=' + pass + ' FAIL=' + (RESULTS.length - pass) +
    ' CONSOLE_ERRORS=' + consoleErrors.length);
  RESULTS.filter(r => !r.pass).forEach(r => console.log('  ✗ ' + r.name + ' :: ' + JSON.stringify(r.extra)));
  app.exit(0);
}).catch(e => { console.error(e); app.exit(1); });
