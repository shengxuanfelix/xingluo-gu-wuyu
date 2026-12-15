/* FX5.7 Lab 可见性 + 演绎探针（隔离假档，收尾写回）。 */
const {app,BrowserWindow}=require('electron');
const path=require('path');
const fs=require('fs');
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const ROOT='D:/WorkBuddy/farm-pet';

app.whenReady().then(async()=>{
  const win=new BrowserWindow({width:480,height:720,show:false,
    webPreferences:{contextIsolation:false,nodeIntegration:false,partition:'labprobe'}});
  const errs=[];
  win.webContents.on('console-message',(e,lvl,msg)=>{ if(lvl>=2) errs.push(String(msg).slice(0,120)); });
  try{ await win.webContents.session.clearStorageData({storages:['localstorage']}); }catch(e){}
  await win.loadFile(path.join(ROOT,'index.html')); await wait(2500);

  const res=await win.webContents.executeJavaScript(`(function(){
    var r={};
    function save0(){ try{ window.save=function(){};window.saveSoon=function(){};World.save=function(){}; }catch(e){} }
    save0();
    var F=(typeof FX57!=='undefined')?FX57:null;
    var U=(typeof UI57!=='undefined')?UI57:null;
    var GU=(typeof UI!=='undefined')?UI:null;
    if(!F||!U||!GU){ r.fatal='modules missing'; return r; }
    function reset(){ var w=World.w(); w.fx57={people:{},sceneDay:0,meeting:{seen:false,marks:{}}}; return F.ensure(); }
    function tick(n){ for(var i=0;i<n;i++){ if(U._tw){clearInterval(U._tw);U._tw=null;} if(!document.getElementById('fx57Cine'))break; U.nextBeat(); } }
    var c0=state.coins, x0=(typeof FX33!=='undefined'&&FX33.crystals)?FX33.crystals():0;

    /* A 模块与挂载 */
    r.A={};
    r.A.modules=!!(F&&U);
    r.A.roster=F.roster().length;
    r.A.stories=['okarin','mayuri','darwin','kurisu','meeting'].filter(k=>F.story(k).length>0).length;
    r.A.wrap=(function(){ var prev=GU.renderScene; return !!(GU.renderScene&&GU.renderScene._fx57Wrapped && GU.renderScene._fx56Wrapped); })();
    r.A.hardTables=(function(){ var D=DATA; return D.SCENES.length===25&&D.NPCS.length===20&&D.ROMANCE.length===8&&Object.keys(D.ITEMS).length===383&&D.collectTotal===294; })();

    /* B 可见性：进入 Lab 页看到 4 卡 + 会议锁 + 返回 */
    r.B={}; reset();
    U.enter();
    var body=document.getElementById('sceneBody');
    var cards=body?body.querySelectorAll('.fx57-card'):[];
    r.B.entered=(function(){try{return World.w().scene==='lab';}catch(e){return false;}})();
    r.B.cardCount=cards.length;
    r.B.imgCount=body?body.querySelectorAll('.fx57-img').length:0;
    r.B.hasMeeting=!!(body&&body.querySelector('.fx57-meeting'));
    r.B.meetingLockedAtStart=(function(){var b=body&&body.querySelector('.fx57-meet-btn');return !!(b&&b.disabled);})();
    r.B.hasBack=!!(body&&body.querySelector('[data-act="fx57Back"]'));

    /* C 播片：冈部第一段，逐字到分支，选 cover，好感+1段落账 */
    r.C={}; (function(){var ff=reset(); ff.people.okarin.afford=2;})();
    var opened=U.open('okarin','meet',false,'o2');
    r.C.opened=opened;
    r.C.cineMounted=!!document.getElementById('fx57Cine');
    r.C.introShown=(function(){var t=document.getElementById('fx57Txt');return !!(t&&t.textContent.indexOf('推开门')>=0||t.getAttribute('data-full')&&t.getAttribute('data-full').indexOf('推开门')>=0);})();
    tick(90);
    r.C.choiceShown=!!(document.getElementById('fx57Choices')&&document.getElementById('fx57Choices').querySelector('.fx57-opt'));
    r.C.optCount=document.getElementById('fx57Choices')?document.getElementById('fx57Choices').querySelectorAll('.fx57-opt').length:0;
    var ACT=(GU&&GU.actions)?GU.actions:{};
    if(ACT.fx57Pick) ACT.fx57Pick('z:take');
    tick(12);
    var f1=F.ensure();
    r.C.persona={seen:f1.people.okarin.seen.slice(),mark:f1.people.okarin.marks['o2'],afford:f1.people.okarin.afford};
    r.C.closed=!document.getElementById('fx57Cine');

    /* D 每日锁：同日再约被挡 */
    r.D={};
    var again=F.begin('mayuri',null,false,'meet');
    reset();
    var m1=F.begin('mayuri',null,false,'meet');
    var m1ok=m1.ok; var mseg=m1.seg;
    if(m1ok){ F.settle('mayuri',mseg); }
    var m2=F.begin('mayuri',null,false,'meet');
    r.D.firstOk=m1ok; r.D.sameDayBlocked=(m2.ok===false);
    r.D.nextSceneAfter=(F.nextScene('mayuri')||{}).id;

    /* E 会议：四人各过一段后解锁，播三幕、选 keep，记 seen */
    r.E={}; reset();
    r.E.lockedBefore=F.meeting().ok===false;
    ['okarin','mayuri','darwin','kurisu'].forEach(function(id){ var b=F.begin(id,null,false,'meet'); if(b.ok){ if(b.choice) F.choose(id,b.seg,'take'); else F.settle(id,b.seg); } });
    r.E.ready=F.meetingReady();
    U.enter();
    var om=U.openMeeting();
    r.E.meetingOpened=om;
    r.E.meetingBeats=U._beats?U._beats.length:0;
    tick(100);
    r.E.meetingChoice=!!(document.getElementById('fx57Choices')&&document.getElementById('fx57Choices').querySelector('.fx57-opt'));
    if(ACT.fx57Pick) ACT.fx57Pick('z:keep');
    r.E.meetingSeen=F.ensure().meeting.seen;
    r.E.meetingAgain=F.meeting().ok===false;

    /* F 守恒：金币结晶零变动 */
    r.F={};
    r.F.coinSame=(state.coins===c0);
    r.F.crystalSame=((typeof FX33!=='undefined'&&FX33.crystals)?FX33.crystals():0)===x0;

    reset();
    return r;
  })()`);

  const summary={
    fatal:res.fatal||null,
    A:res.A, B:res.B, C:res.C, D:res.D, E:res.E, F:res.F,
    consoleErrors:errs.length
  };
  console.log('LABPROBE '+JSON.stringify(summary));
  app.quit();
});
