/* =========================================================
   regression69.js —— FX6.9 文本精修回归
   验证：20 处改稿生效 / 伪金句与翻译情绪已清除 / 逻辑链自洽 /
   旧契约（门槛·去重·金币守恒）/ 伏笔回收拍保留 / 播片正常。
   ========================================================= */
'use strict';
const path = require('path'), fs = require('fs'), os = require('os');
const { app, BrowserWindow } = require('electron');
const wait = ms => new Promise(r => setTimeout(r, ms));

app.setPath('userData', path.join(os.tmpdir(), 'reg69-' + Date.now()));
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
    var F=FX56,U=UI56,D=DATA,A=(typeof UI!=='undefined'&&UI.actions)?UI.actions:{};
    if(!F||!U||!D)return {fatal:'modules'};
    var r={},all=JSON.stringify(D.FX66_STORY);
    function reset(){World.w().fx56={people:{},sceneDay:0};}
    function coins(){var w=World.w();return [w.coins|0,(typeof FX33!=='undefined'&&FX33.crystals)?FX33.crystals():-1];}

    /* A 版本 */
    r.A={version:String(D.FX69_VERSION||'')==='6.9.0'};

    /* B 改写后文本到位 */
    r.B={
      十神挑刺: all.indexOf('你那杯也没喝完')>=0,
      罪木推杯: all.indexOf('她把水杯推过来，杯沿正对着你')>=0,
      索妮亚追问: all.indexOf('一个人走那么远，路上吃什么')>=0,
      索妮亚拂屑: all.indexOf('替你拂掉袖口上一片草屑')>=0,
      澪田拨弦: all.indexOf('她把吉他抱起来，拨了一下空弦')>=0,
      终里握手: all.indexOf('五指张开又握住')>=0,
      名牌动作: all.indexOf('手指压在那行字上')>=0,
      小泉拍照: all.indexOf('你拍照的时候，手是稳的')>=0};
    /* C 伪金句/翻译情绪已清除 */
    r.C={
      no金句: all.indexOf('随便的人，活得久')<0,
      no顿悟: all.indexOf('原来可以不用一个人扛')<0,
      no翻译: all.indexOf('像这个理由已经够了')<0 && all.indexOf('把话压回去')<0,
      no空赞: all.indexOf('风尘仆仆')<0 && all.indexOf('那很勇敢')<0};

    /* D 逻辑链与伏笔 */
    var h5=F.story('hinata').find(function(s){return s.id==='h5';});
    r.D={};
    r.D.名牌链=h5.beats.some(function(b){return b.s&&b.s.indexOf('夹层里空着')>=0;})&&
               h5.beats.some(function(b){return b.s&&b.s.indexOf('名牌背面有一行小字')>=0;});
    r.D.伏笔保留=['遇见你，也是幸运吧','我照着香菱的法子泡的','不用为谁留在这儿','那个养仓鼠的']
        .every(function(s){return all.indexOf(s)>=0;});
    var beats=0;F.roster().forEach(function(x){F.story(x.id).forEach(function(s){beats+=s.beats.length;});});
    r.D.beats=beats;

    /* E 旧契约 */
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

    /* F 播片正常（含改过的台词） */
    reset();U.enter();if(A.fx56Meet)A.fx56Meet('z:hinata');
    var root=document.getElementById('fx56Cine');
    r.F={mounted:!!root};
    if(root){var n=0,w=document.getElementById('fx56Who'),pt=document.getElementById('fx56Pt');
      for(var i=0;i<6;i++){if(U._tw){clearInterval(U._tw);U._tw=null;}
        var who=document.getElementById('fx56Who');
        if(who&&who.getAttribute('data-title')&&!r.F.title){r.F.title=who.getAttribute('data-title');
          r.F.pt=pt?pt.src.split('/').pop():'';}
        U.nextBeat();n++;}
      r.F.titleOK=!!r.F.title&&r.F.title.indexOf('超高校级')>=0;
      r.F.ptOK=!!r.F.pt&&r.F.pt.indexOf('hinata')>=0;}
    return r;
  })()`);

  if (out && out.fatal) ok('runtime', false, out.fatal);
  else {
    ok('A.version', out.A && out.A.version);
    Object.keys(out.B||{}).forEach(k => ok('B.'+k, out.B[k]));
    Object.keys(out.C||{}).forEach(k => ok('C.'+k, out.C[k]));
    ok('D.名牌链', out.D && out.D.名牌链);
    ok('D.伏笔保留', out.D && out.D.伏笔保留);
    ok('D.beats653', out.D && out.D.beats === 653, out.D && out.D.beats);
    ok('E.gates', out.E && out.E.gates);
    ok('E.begin', out.E && out.E.begin);
    ok('E.dailyLock', out.E && out.E.dailyLock);
    ok('E.coin守恒', out.E && out.E.coin守恒);
    ok('E.anchor', out.E && out.E.anchor);
    ok('F.mounted', out.F && out.F.mounted);
    ok('F.titleOK', out.F && out.F.titleOK, out.F && out.F.title);
    ok('F.ptOK', out.F && out.F.ptOK, out.F && out.F.pt);
  }

  /* S 静态 */
  const idx = fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
  ok('S.order', idx.indexOf('js/data68.js') < idx.indexOf('js/data69.js') &&
     idx.indexOf('js/data69.js') < idx.indexOf('js/core.js'));
  ok('Z.consoleErrors', consoleErrors.length === 0, consoleErrors.slice(0,3));

  const pass = RESULTS.filter(r => r.pass).length;
  console.log('TOTAL=' + RESULTS.length + ' PASS=' + pass + ' FAIL=' + (RESULTS.length - pass) +
    ' CONSOLE_ERRORS=' + consoleErrors.length);
  RESULTS.filter(r => !r.pass).forEach(r => console.log('  ✗ ' + r.name + ' :: ' + JSON.stringify(r.extra)));
  app.exit(0);
}).catch(e => { console.error(e); app.exit(1); });
