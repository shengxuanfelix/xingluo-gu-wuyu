'use strict';
/* FX7.5 回归：去收跳转 / 伴侣模式滚动 / 彩蛋+剧院恋人重心 / 历史契约 */
const { app, BrowserWindow } = require('electron');
const path=require('path'),os=require('os');
const wait=ms=>new Promise(r=>setTimeout(r,ms));
app.setPath('userData',path.join(os.tmpdir(),'reg74-'+Date.now()));
const RESULTS=[];const ok=(n,c,x)=>RESULTS.push({name:n,pass:!!c,extra:x===undefined?undefined:x});
app.whenReady().then(async()=>{
  const win=new BrowserWindow({width:480,height:760,show:false,webPreferences:{contextIsolation:false,nodeIntegration:false}});
  const consoleErrors=[];
  win.webContents.on('console-message',(e,l,m)=>{
    const s=String(m||'');
    if((l===2||l===3)&&s.trim()&&!/Security Warning|Not allowed|favicon|CSP/i.test(s)) consoleErrors.push(s);
  });
  await win.loadFile(path.join(__dirname,'..','index.html'));await wait(2400);
  const out=await win.webContents.executeJavaScript(`(function(){
    window.save=function(){};window.saveSoon=function(){};
    var R={version:String(DATA.FX74_VERSION||''),collectTotal:DATA.collectTotal};
    R.initFx=FX74._init===true;R.initUi=UI74._init===true;
    R.wraps={
      pp:!!(typeof PartnerPresence!=='undefined'&&PartnerPresence.who._fx74Wrapped),
      ln:!!(typeof PartnerPresence!=='undefined'&&PartnerPresence.line._fx74Wrapped),
      go:!!UI.action._fx74GoWrapped,
      av:!!UI73.avatarHTML._fx74AvatarWrapped,
      sc:!!UI73.render._fx74ScrollWrapped
    };
    var w=World.w();

    /* === 修复1：FX72 面板「去收」跳转 === */
    var pid=Object.keys(DATA.PETS)[0];
    w.pets={};w.pets[pid]={id:pid,name:'测试',produceAt:Date.now()-1000,skills:{speed:0},hungry:80};
    w.eggs=[];w.barrels=[];
    UI.renderWorld(true);
    var panel=document.querySelector('[data-extra="fx72-panel"]');
    if(panel){panel.classList.remove('hidden');UI.actions.fx72Toggle&&UI.actions.fx72Toggle();}
    var goBtn=panel?panel.querySelector('.fx72-row.ready[data-id="pethome"]'):null;
    R.goBtnFound=!!goBtn;
    var farm=document.querySelector('.tab[data-tab="farm"]');if(farm&&!farm.classList.contains('active'))farm.click();
    var g0=UI74.diagnostics().goFixes;
    if(goBtn)goBtn.click();
    R.tabAfter=document.querySelector('.tab.active').getAttribute('data-tab');
    R.sceneAfter=w.scene;
    R.goDelta=UI74.diagnostics().goFixes-g0;

    /* === 修复2：滚动标记 === */
    var focus=document.querySelector('.tab[data-tab="focus"]');if(focus)focus.click();
    FX73.setOn(true);UI73.render();
    var page=document.getElementById('page-focus');
    R.scrollClass=page.classList.contains('fx74-mate-open');
    R.overflow=getComputedStyle(page).overflowY;
    FX73.setOn(false);UI73.render();
    R.scrollOff=!page.classList.contains('fx74-mate-open');

    /* === 修复3a：彩蛋恋人 === */
    w.partner=null;w.divaPartner=null;w.presencePick='';
    w.fx38=w.fx38||{};w.fx38.lover=true;w.fx38.married=false;w.fx38.aff=90;
    var egg=FX74.eggWho();
    R.eggKind=egg?egg.kind:'';R.eggName=egg?egg.name:'';R.eggStatus=egg?egg.status:'';
    R.viaPresence=(PartnerPresence.who()||{}).kind;
    R.viaFx73=(FX73.who()||{}).kind;
    FX73.setOn(true);UI73.render();
    var stage=page.querySelector('[data-extra="fx73-stage"]');
    R.eggImg=!!stage.querySelector('.fx74-egg-img');
    R.eggImgSrc=(stage.querySelector('.fx74-egg-img')||{}).getAttribute?stage.querySelector('.fx74-egg-img').getAttribute('src'):'';
    var sp0=FX74.diagnostics().speaks;
    UI.actions.fx73Talk();
    R.eggSpeakDelta=FX74.diagnostics().speaks-sp0;
    R.eggBubble=(stage.querySelector('.fx73-bubble')||{}).textContent||'';

    /* === 修复3b：剧院歌姬仍可用 === */
    w.fx38.lover=false;w.fx38.aff=0;
    var did=(DATA.DIVAS&&DATA.DIVAS[0]&&DATA.DIVAS[0].id)||'tianyi';
    w.divaPartner=did;w.presencePick='diva';
    R.divaKind=(FX73.who()||{}).kind;
    UI73.render();
    R.divaSvg=!!stage.querySelector('.dva');

    /* === 修复3c：重心——彩蛋优先于歌姬 === */
    w.fx38.lover=true;w.fx38.aff=90;
    R.centerKind=(FX73.who()||{}).kind;

    /* === 边界：无恋人不崩 === */
    w.fx38.lover=false;w.fx38.married=false;w.fx38.aff=0;w.divaPartner=null;w.presencePick='';
    R.noMate=!FX73.hasMate();
    UI73.render();
    stage=page.querySelector('[data-extra="fx73-stage"]');
    R.noMateHint=(stage.textContent||'').indexOf('还没有恋人')>=0;

    R.fxDiag=FX74.diagnostics();R.uiDiag=UI74.diagnostics();
    R.pomoStill=typeof pomoTick==='function'&&typeof startTimer==='function';
    return R;
  })()`);

  if(out.fatal) ok('fatal',false,out.fatal);
  else{
    ok('A.version',out.version==='7.4.0',out.version); /* BUMP-KEEP 历史层版本锁，勿随版本升级 */
    ok('A.initFx',out.initFx===true);
    ok('A.initUi',out.initUi===true);
    ok('hard.collect',out.collectTotal===294,out.collectTotal);
    ok('M1.wraps',Object.keys(out.wraps||{}).every(k=>out.wraps[k]===true),out.wraps);
    ok('G1.goBtnFound',out.goBtnFound===true);
    ok('G1.tabSwitched',out.tabAfter==='world',out.tabAfter);
    ok('G1.sceneSet',out.sceneAfter==='pethome',out.sceneAfter);
    ok('G1.goFixed',out.goDelta===1,out.goDelta);
    ok('S1.scrollOn',out.scrollClass===true);
    ok('S1.overflowAuto',out.overflow==='auto',out.overflow);
    ok('S1.scrollOff',out.scrollOff===true);
    ok('E1.eggKind',out.eggKind==='egg',out.eggKind);
    ok('E1.eggName',out.eggName==='七海千秋',out.eggName);
    ok('E1.eggStatus',out.eggStatus==='恋人',out.eggStatus);
    ok('E1.viaPresence',out.viaPresence==='egg',out.viaPresence);
    ok('E1.viaFx73',out.viaFx73==='egg',out.viaFx73);
    ok('E2.eggImg',out.eggImg===true);
    ok('E2.eggImgSrc',String(out.eggImgSrc||'').indexOf('chiaki')>=0,out.eggImgSrc);
    ok('E3.eggSpeak',out.eggSpeakDelta===1,out.eggSpeakDelta);
    ok('E3.eggBubble',String(out.eggBubble||'').length>0,String(out.eggBubble||'').slice(0,30));
    ok('D1.divaKind',out.divaKind==='diva',out.divaKind);
    ok('D1.divaSvg',out.divaSvg===true);
    ok('W1.centerEgg',out.centerKind==='egg',out.centerKind);
    ok('B1.noMate',out.noMate===true);
    ok('B1.noMateHint',out.noMateHint===true);
    ok('old.pomoIntact',out.pomoStill===true);
    ok('diag.fxNoErrors',out.fxDiag.errors===0,out.fxDiag);
    ok('diag.uiNoErrors',out.uiDiag.errors===0,out.uiDiag);
  }
  ok('Z.consoleErrors',consoleErrors.length===0,consoleErrors.slice(0,3));
  const pass=RESULTS.filter(r=>r.pass).length,fail=RESULTS.length-pass;
  RESULTS.forEach(r=>console.log((r.pass?'PASS':'FAIL')+' '+r.name+(r.pass?'':' :: '+JSON.stringify(r.extra))));
  console.log('TOTAL='+RESULTS.length+' PASS='+pass+' FAIL='+fail+' CONSOLE_ERRORS='+consoleErrors.length);
  app.exit(fail?1:0);
}).catch(e=>{console.error(e);app.exit(1);});
