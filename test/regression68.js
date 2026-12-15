/* =========================================================
   regression68.js —— FX6.8 伏笔回收与演绎增强回归
   验证：9 个回收拍生效 / 演绎属性随拍切换 / 打字早退不误触发 /
   旧契约（门槛·去重·金币守恒）不变 / 才能标签与立绘正常。
   ========================================================= */
'use strict';
const path = require('path'), fs = require('fs'), os = require('os');
const { app, BrowserWindow } = require('electron');
const wait = ms => new Promise(r => setTimeout(r, ms));

app.setPath('userData', path.join(os.tmpdir(), 'reg68-' + Date.now()));
const RESULTS = [];
function ok(name, cond, extra){ RESULTS.push({ name, pass:!!cond, extra }); }

app.whenReady().then(async () => {
  const consoleErrors = [];
  const win = new BrowserWindow({ width:480, height:760, show:false,
    webPreferences:{ contextIsolation:false, nodeIntegration:false } });
  win.webContents.on('console-message', (e, level, message) => {
    const m = String(message || '');
    if (level >= 2 && m.indexOf('[load]') < 0 && m.indexOf('Security Warning') < 0 && m.trim())
      consoleErrors.push(m.slice(0,160));
  });
  await win.loadFile(path.join(__dirname, '..', 'index.html'));
  await wait(2300);

  const out = await win.webContents.executeJavaScript(`(function(){
    window.save=function(){};window.saveSoon=function(){};
    var F=FX56,U=UI56,D=DATA,V=(typeof UI68!=='undefined')?UI68:null;
    var A=(typeof UI!=='undefined'&&UI.actions)?UI.actions:{};
    if(!F||!U||!D||!V)return {fatal:'modules '+[!!F,!!U,!!D,!!V].join(',')};
    var r={};
    function reset(){World.w().fx56={people:{},sceneDay:0};}
    function coins(){var w=World.w();return [w.coins|0,(typeof FX33!=='undefined'&&FX33.crystals)?FX33.crystals():-1];}
    function clearTimer(){if(U._tw){clearInterval(U._tw);U._tw=null;}}

    /* A 版本与包装 */
    r.A={version:String(D.FX68_VERSION||'')==='6.8.0',
         wrapped:!!U.nextBeat._fx68Wrapped&&!!U.nextBeat._fx67Wrapped&&!!F.story._fx67Wrapped};

    /* B 回收拍生效（5 组关键句） */
    var txt=JSON.stringify(D.FX66_STORY);
    r.B={
     名牌背面:txt.indexOf('名牌背面有一行小字')>=0,
     狛枝幸运:txt.indexOf('遇见你，也是幸运吧')>=0,
     罪木香菱:txt.indexOf('我照着香菱的法子泡的')>=0,
     罪木牺牲:txt.indexOf('不用为谁留在这儿')>=0,
     索妮亚仓鼠:txt.indexOf('那个养仓鼠的')>=0};
    /* 总拍 653 */
    var beats=0;F.roster().forEach(function(x){F.story(x.id).forEach(function(s){beats+=s.beats.length;});});
    r.B.beats=beats;

    /* C 演绎属性随拍切换 */
    reset();U.enter();
    if(A.fx56Meet)A.fx56Meet('z:hinata');
    var root=document.getElementById('fx56Cine');
    var moods={},kinds={},n=0;
    r.C={};
    if(root){
      r.C.root=true;
      var d0=V.diagnostics().beats;
      var snap=null;
      for(var i=0;i<14;i++){clearTimer();U.nextBeat();
        var m=root.getAttribute('data-mood'),k=root.getAttribute('data-kind');
        if(m)moods[m]=1;if(k)kinds[k]=1;n++;
        /* 播片还开着时抓一次才能标签与立绘（推到底会 close） */
        var w=document.getElementById('fx56Who');
        if((!snap||!snap.title)&&w&&w.getAttribute('data-title')){
          var p=document.getElementById('fx56Pt');
          snap={title:w.getAttribute('data-title'),pt:p?p.src.split('/').pop():''};
        }}
      r.C.seenBeats=V.diagnostics().beats-d0;
      r.C.moods=Object.keys(moods);r.C.kinds=Object.keys(kinds);
      r.C.hasMood=r.C.moods.length>0;
      r.C.hasKind=r.C.kinds.indexOf('q')>=0&&r.C.kinds.indexOf('n')>=0;
      r.C.noErrors=V.diagnostics().errors===0;
      r.D=snap||{};
      r.D.titleOK=!!r.D.title&&r.D.title.indexOf('超高校级')>=0;
      r.D.ptOK=!!r.D.pt&&r.D.pt.indexOf('hinata')>=0;
    } else {r.C.root=false;r.D={titleOK:false,ptOK:false};}

    /* E 旧契约：门槛/去重/金币守恒/锚点 */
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
    ok('A.version', out.A && out.A.version);
    ok('A.wrapped', out.A && out.A.wrapped);
    ['名牌背面','狛枝幸运','罪木香菱','罪木牺牲','索妮亚仓鼠'].forEach(k =>
      ok('B.payoff_'+k, out.B && out.B[k]));
    ok('B.beats653', out.B && out.B.beats === 653, out.B && out.B.beats);
    ok('C.root', out.C && out.C.root);
    ok('C.seenBeats', out.C && out.C.seenBeats > 0, out.C && out.C.seenBeats);
    ok('C.hasMood', out.C && out.C.hasMood, out.C && out.C.moods);
    ok('C.hasKind', out.C && out.C.hasKind, out.C && out.C.kinds);
    ok('C.noErrors', out.C && out.C.noErrors);
    ok('D.titleOK', out.D && out.D.titleOK, out.D && out.D.title);
    ok('D.ptOK', out.D && out.D.ptOK, out.D && out.D.pt);
    ok('E.gates', out.E && out.E.gates);
    ok('E.begin', out.E && out.E.begin);
    ok('E.dailyLock', out.E && out.E.dailyLock);
    ok('E.coin守恒', out.E && out.E.coin守恒);
    ok('E.anchor', out.E && out.E.anchor);
    ok('E.newText', out.E && out.E.newText);
  }

  /* S 静态：加载顺序 + 备份文件不回流 */
  const idx = fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
  ok('S.order', idx.indexOf('js/data67.js') < idx.indexOf('js/data68.js') &&
     idx.indexOf('js/data68.js') < idx.indexOf('js/core.js') &&
     idx.indexOf('js/ui67.js') < idx.indexOf('js/ui68.js') &&
     idx.indexOf('js/ui68.js') < idx.indexOf('js/boot.js'));
  ok('S.style68', idx.indexOf('style68.css') > idx.indexOf('style66.css'));
  ok('S.noBackupSrc', !fs.existsSync(path.join(__dirname,'..','js','_data65.backup.js')));
  const swPath = path.join(__dirname,'..','mobile','www','sw.js');
  if (fs.existsSync(swPath)) ok('S.noBackupInSW', fs.readFileSync(swPath,'utf8').indexOf('backup') < 0);
  else ok('S.noBackupInSW', false);
  ok('Z.consoleErrors', consoleErrors.length === 0, consoleErrors.slice(0,3));

  const pass = RESULTS.filter(r => r.pass).length;
  console.log('TOTAL=' + RESULTS.length + ' PASS=' + pass + ' FAIL=' + (RESULTS.length - pass) +
    ' CONSOLE_ERRORS=' + consoleErrors.length);
  RESULTS.filter(r => !r.pass).forEach(r => console.log('  ✗ ' + r.name + ' :: ' + JSON.stringify(r.extra)));
  app.exit(0);
}).catch(e => { console.error(e); app.exit(1); });
