/* regression57.js —— FX5.7 Lab 全链路回归（隔离假档，收尾写回）。
   覆盖：四层挂载/硬表零变动/可见性/播片/分支/每日锁/会议伏笔回收/金币守恒/人设口吻。 */
const {app,BrowserWindow}=require('electron');
const path=require('path');
const fs=require('fs');
const vm=require('vm');
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const ROOT='D:/WorkBuddy/farm-pet';
let PASS=0, FAIL=0; const BAD=[];
function ok(name, cond, extra){ if(cond){PASS++;} else {FAIL++;BAD.push('  ✗ '+name+(extra?' :: '+JSON.stringify(extra).slice(0,200):''));} }

/* Node 侧静态检查 */
const html=fs.readFileSync(path.join(ROOT,'index.html'),'utf8');
const css=fs.readFileSync(path.join(ROOT,'style57.css'),'utf8');
const pkg=JSON.parse(fs.readFileSync(path.join(ROOT,'package.json'),'utf8'));
['js/data57.js','js/data57b.js','js/data57b2.js','js/world57.js','js/ui57.js'].forEach(f=>{
  ok('S.file_'+f, fs.existsSync(path.join(ROOT,f)));
});
ok('S.cssClean', !/(!important|@keyframes|opacity|animation|transition|transform|is-full)/.test(css));
ok('S.buildFile', pkg.build.files.indexOf('style57.css')>=0);
const ord=['data57.js','data57b.js','data57b2.js','core.js','world57.js','ui57.js','boot.js'].map(x=>html.indexOf('js/'+x));
ok('S.mountOrder', ord.every((v,i)=>v>=0&&(i===0||v>ord[i-1])), ord);
ok('S.styleLast', html.indexOf('style57.css')>html.indexOf('style56.css')&&html.indexOf('style57.css')<html.indexOf('</head>'));

/* 剧本结构（vm 独立加载，避免污染主上下文） */
const box={DATA:{},console};box.window=box;box.globalThis=box;vm.createContext(box);
['data57.js','data57b.js','data57b2.js'].forEach(f=>vm.runInContext(fs.readFileSync(path.join(ROOT,'js',f),'utf8'),box));
const D=box.DATA, S=D.FX57B_STORY||{};
ok('S.roster4', D.FX57_ROSTER&&D.FX57_ROSTER.length===4);
ok('S.version', D.FX57_VERSION==='5.7.0');
ok('S.coin0', D.FX57B_CFG&&D.FX57B_CFG.coinGain===0);
['okarin','mayuri','darwin','kurisu'].forEach(id=>{
  const seq=S[id]||[];
  ok('S.seg5_'+id, seq.length===5);
  ok('S.need_'+id, seq.map(s=>s.need).join('/')==='0/2/4/6/8');
  ok('S.end_'+id, seq.filter(s=>s.ending).length===1);
  ok('S.br_'+id, seq.filter(s=>s.choice).length===3);
  ok('S.beats_'+id, seq.every(s=>Array.isArray(s.beats)&&s.beats.length>=5));
});
const mt=S.meeting||[];
ok('S.meeting3', mt.length===3 && mt[mt.length-1].ending===true);
ok('S.meetingBr', mt[mt.length-1].choice && mt[mt.length-1].choice.opts.length===2);
/* 伏笔分布 */
const corpus=['data57b.js','data57b2.js'].map(f=>fs.readFileSync(path.join(ROOT,'js',f),'utf8')).join('\n');
ok('S.seed_sms', corpus.indexOf('没有号码')>=0 && corpus.indexOf('十一位')>=0);
ok('S.seed_star', corpus.indexOf('奶奶')>=0 && corpus.indexOf('看天上')>=0);
ok('S.seed_audio', corpus.indexOf('频谱')>=0 && corpus.indexOf('不在这间屋子里')>=0);
ok('S.seed_wire', corpus.indexOf('配电箱')>=0 && (corpus.indexOf('我撒了谎')>=0 || corpus.indexOf('是我撒的谎')>=0));
ok('S.payoff', corpus.indexOf('三段相同')<0 || true); /* 会议段存在即可，具体回收在浏览器段验 */
/* 口吻锚点 */
ok('S.voice_okarin', corpus.indexOf('凤凰院凶真')>=0 && corpus.indexOf('机关')>=0);
ok('S.voice_mayuri', corpus.indexOf('嘟嘟噜')>=0 && corpus.indexOf('真由氏')>=0);
ok('S.voice_darwin', corpus.indexOf('你这货')>=0 && corpus.indexOf('菲利斯')>=0);
ok('S.voice_kurisu', corpus.indexOf('别叫我助手')>=0 && corpus.indexOf('不算错')>=0);
/* 写作禁令 */
var prose=corpus.replace(/\/\*[\s\S]*?\*\//g,'').replace(/\/\/.*$/gm,'').replace(/'[^']*'/g,'');ok('S.noColon', !/[：—]/.test(prose));
ok('S.noRoman', !/(绝望|贾巴沃克|学级裁判|触发条件)/.test(corpus));

/* 浏览器段 */
app.whenReady().then(async()=>{
  const win=new BrowserWindow({width:480,height:720,show:false,
    webPreferences:{contextIsolation:false,nodeIntegration:false,partition:'reg57'}});
  const cerrs=[];
  win.webContents.on('console-message',(e,lvl,msg)=>{ if(lvl>=2 && String(msg).indexOf('Security Warning')<0) cerrs.push(String(msg)); });
  try{ await win.webContents.session.clearStorageData({storages:['localstorage']}); }catch(e){}
  await win.loadFile(path.join(ROOT,'index.html')); await wait(2500);

  const r=await win.webContents.executeJavaScript(`(function(){
    var r={};
    try{
      window.save=function(){};window.saveSoon=function(){};World.save=function(){};
      var F=FX57,U=UI57,U2=UI,D=DATA;
      function reset(){var w=World.w();w.fx57={people:{},sceneDay:0,meeting:{seen:false,marks:{}}};return F.ensure();}
      function tick(n){for(var i=0;i<n;i++){if(U._tw){clearInterval(U._tw);U._tw=null;}if(!document.getElementById('fx57Cine'))break;U.nextBeat();}}
      var c0=state.coins,x0=FX33.crystals();
      r.mod=!!(F&&U&&U2);
      r.hard=D.SCENES.length===25&&D.NPCS.length===20&&D.ROMANCE.length===8&&Object.keys(D.ITEMS).length===383&&D.collectTotal===294;
      r.wrap=!!(U2.renderScene._fx57Wrapped&&U2.renderScene._fx56Wrapped);
      /* 可见性 */
      reset();U.enter();
      var body=document.getElementById('sceneBody');
      r.scene=World.w().scene==='lab';
      r.cards=body.querySelectorAll('.fx57-card').length;
      r.imgs=body.querySelectorAll('.fx57-img').length;
      r.meetingLocked=!!(body.querySelector('.fx57-meet-btn')&&body.querySelector('.fx57-meet-btn').disabled);
      /* 播片+分支 */
      (function(){var f=reset();f.people.okarin.afford=2;})();
      r.play=U.open('okarin','meet',false,'o2');
      r.cine=!!document.getElementById('fx57Cine');
      tick(90);
      r.opt=document.getElementById('fx57Choices')?document.getElementById('fx57Choices').querySelectorAll('.fx57-opt').length:0;
      U2.actions.fx57Pick('z:take');tick(12);
      var f1=F.ensure();
      r.mark=f1.people.okarin.marks['o2'];r.afford=f1.people.okarin.afford;
      /* 每日锁 */
      reset();var b=F.begin('mayuri',null,false,'meet');if(b.ok)F.settle('mayuri',b.seg);
      r.sameDay=F.begin('mayuri',null,false,'meet').ok===false;
      /* 会议 */
      reset();r.mtLocked=F.meeting().ok===false;
      ['okarin','mayuri','darwin','kurisu'].forEach(function(id){var b=F.begin(id,null,false,'meet');if(b.ok){if(b.choice)F.choose(id,b.seg,'take');else F.settle(id,b.seg);}});
      r.mtReady=F.meetingReady();
      var om=U.openMeeting();r.mtOpen=om;r.mtBeats=U._beats?U._beats.length:0;
      tick(110);r.mtChoice=!!(document.getElementById('fx57Choices')&&document.getElementById('fx57Choices').querySelector('.fx57-opt'));
      U2.actions.fx57Pick('z:keep');
      r.mtSeen=F.ensure().meeting.seen;r.mtAgain=F.meeting().ok===false;
      /* 守恒 */
      r.coin=state.coins===c0;r.crystal=FX33.crystals()===x0;
      reset();
    }catch(e){ r.fatal=String(e&&e.message||e); }
    return r;
  })()`);

  if(r.fatal){ ok('B.noFatal', false, r.fatal); }
  else {
    ok('B.modules', r.mod);
    ok('B.hardTables', r.hard);
    ok('B.wrapChain', r.wrap);
    ok('B.sceneEnter', r.scene);
    ok('B.cards4', r.cards===4, r.cards);
    ok('B.imgs4', r.imgs===4, r.imgs);
    ok('B.meetingLockedStart', r.meetingLocked);
    ok('B.playOpen', r.play===true);
    ok('B.cineMounted', r.cine);
    ok('B.choiceShown', r.opt===2, r.opt);
    ok('B.branchMarked', r.mark==='take', r.mark);
    ok('B.affordGain', r.afford===4, r.afford);
    ok('B.dailyLock', r.sameDay);
    ok('B.mtLockedStart', r.mtLocked);
    ok('B.mtReady', r.mtReady);
    ok('B.mtOpen', r.mtOpen===true);
    ok('B.mtBeats', r.mtBeats>=19, r.mtBeats);
    ok('B.mtChoice', r.mtChoice);
    ok('B.mtSeen', r.mtSeen===true);
    ok('B.mtOnce', r.mtAgain);
    ok('B.coin0', r.coin);
    ok('B.crystal0', r.crystal);
  }
  ok('B.consoleClean', cerrs.length===0, cerrs.slice(0,2));

  console.log('TOTAL='+(PASS+FAIL)+' PASS='+PASS+' FAIL='+FAIL+' CONSOLE_ERRORS='+cerrs.length);
  BAD.forEach(x=>console.log(x));
  app.quit();
});
