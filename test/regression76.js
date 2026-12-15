'use strict';
/* =========================================================
   regression76.js —— FX7.6 回归
   伴侣「换一位」真切换 / 节日与六种天气氛围句 / 归来面板空态清展开 /
   农场页睡觉后牵引 UI 刷新 / 历史层版本锁与旧契约不破坏。
   ========================================================= */
const { app, BrowserWindow } = require('electron');
const path = require('path'), os = require('os');
const wait = ms => new Promise(r => setTimeout(r, ms));
app.setPath('userData', path.join(os.tmpdir(), 'reg76-' + Date.now()));
const RESULTS = [];
const ok = (n, c, x) => RESULTS.push({ name:n, pass:!!c, extra:x===undefined?undefined:x });

app.whenReady().then(async () => {
  const win = new BrowserWindow({ width:480, height:760, show:false,
    webPreferences:{ contextIsolation:false, nodeIntegration:false } });
  const consoleErrors = [];
  win.webContents.on('console-message', (e, l, m) => {
    const s = String(m || '');
    if ((l===2 || l===3) && s.trim() && !/Security Warning|Not allowed|favicon|CSP/i.test(s)) consoleErrors.push(s);
  });
  await win.loadFile(path.join(__dirname, '..', 'index.html'));
  await wait(2400);

  const out = await win.webContents.executeJavaScript(`(function(){
    window.save=function(){};window.saveSoon=function(){};
    var R={},w=World.w(),pid=Object.keys(DATA.PETS)[0];
    R.version=String(DATA.FX76_VERSION||'');
    R.oldVersion=String(DATA.FX75_VERSION||'');
    R.collectTotal=DATA.collectTotal;
    R.initFx=FX76._init===true;R.initUi=UI76._init===true;
    R.wrapCan=!!FX73.canSwitch._fx76Wrapped;
    R.wrapSwitch=!!FX73.switchMate._fx76Wrapped;
    R.wrapMood=!!UI71.renderMood._fx76MoodWrapped;
    R.wrapPanel=!!UI72.render._fx76PanelWrapped;
    R.keep75=!!UI72.render._fx75Wrapped;

    /* === 切换：双恋人（山谷 + 歌姬）必须真的换人 === */
    w.fx38=w.fx38||{};w.fx38.lover=false;w.fx38.married=false;w.fx38.aff=0;
    w.partner=(DATA.ROMANCE&&DATA.ROMANCE[0]&&DATA.ROMANCE[0].id)||'kui';
    w.divaPartner=(DATA.DIVAS&&DATA.DIVAS[0]&&DATA.DIVAS[0].id)||'tianyi';
    w.romance=w.romance||{};w.romance[w.partner]={hearts:6};
    var page=document.getElementById('page-focus');
    var focus=document.querySelector('.tab[data-tab="focus"]');if(focus)focus.click();
    FX73.setOn(true);UI73.render();
    var stage=page.querySelector('[data-extra="fx73-stage"]');
    R.c1_button=!!stage.querySelector('[data-act="fx73Switch"]');
    R.c1_before=(FX73.who()||{}).kind;
    UI.actions.fx73Switch();
    R.c1_after=(FX73.who()||{}).kind;
    R.c1_pick=String(w._fx74Pick||'');
    R.c1_stageName=(stage.querySelector('.fx73-meta b')||{}).textContent||'';

    /* === 切换：彩蛋 + 山谷也应有按钮，三人依次轮换 === */
    w.fx38.lover=true;w.fx38.aff=90;
    UI73.render();
    R.c2_eggCanSwitch=FX73.canSwitch()===true;
    R.c2_eggButton=!!stage.querySelector('[data-act="fx73Switch"]');
    var seq=[];
    w._fx74Pick='egg';
    for(var i=0;i<3;i++){ UI.actions.fx73Switch();seq.push((FX73.who()||{}).kind); }
    R.c2_seq=seq.join(',');

    /* === 边界：只有一位恋人不给切换 === */
    w.fx38.lover=false;w.fx38.aff=0;w.divaPartner=null;
    R.c3_singleCan=FX73.canSwitch();
    R.c3_singleSwitch=FX73.switchMate();

    /* === 氛围句：节日按真实名字取，优先级高于天气 === */
    state.day=8;state.weather='sun';
    UI71.renderMood();
    var mood=document.querySelector('[data-extra="fx71-mood"]');
    R.f_fest=(mood.querySelector('.fx71-flavor')||{}).textContent||'';
    R.f_festName=(DATA.festival(8)||{}).name||'';
    R.f_allFest=Object.keys(DATA.FESTIVALS).map(function(k){return DATA.FESTIVALS[k].name;})
      .every(function(n){return !!((DATA.FX76_FLAVOR||{}).festival||{})[n];});
    R.f_noDeadKey=!Object.keys((DATA.FX71_FLAVOR||{}).festival||{}).some(function(k){return k==='spring'||k==='summer';}) ||
      !!((DATA.FX76_FLAVOR||{}).festival||{})['花舞节'];

    /* === 氛围句：六种缺失天气补齐，天气优先于时段 === */
    state.day=2;state.weather='fog';
    UI71.renderMood();
    R.w_fog=(mood.querySelector('.fx71-flavor')||{}).textContent||'';
    var all=DATA.WEATHERS.map(function(x){return x.id;});
    R.w_all=all.every(function(id){
      return !!((DATA.FX76_FLAVOR||{}).weather||{})[id] || !!((DATA.FX71_FLAVOR||{}).weather||{})[id];
    });
    R.w_generic=R.w_fog.indexOf('天刚亮')>=0||R.w_fog.indexOf('日头升高')>=0||R.w_fog.indexOf('快傍晚')>=0||R.w_fog.indexOf('夜深')>=0;

    /* === 归来面板：空档清掉展开态，下一件不自动摊开 === */
    w.pets={};w.pets[pid]={id:pid,name:'测试',produceAt:Date.now()-1000,skills:{speed:0},hungry:80};
    w.eggs=[];w.barrels=[];
    UI.renderWorld(true);
    var panel=document.querySelector('[data-extra="fx72-panel"]');
    panel.classList.remove('hidden');panel.classList.add('open');panel.classList.add('hot');
    UI72.render();
    w.pets={};UI72.render();
    R.p_openCleared=!panel.classList.contains('open')&&!panel.classList.contains('hot');
    R.p_empty=panel.classList.contains('hidden')&&!panel.innerHTML;
    w.pets={};w.pets[pid]={id:pid,name:'测试',produceAt:Date.now()-1000,skills:{speed:0},hungry:80};
    UI72.render();
    R.p_folded=!panel.classList.contains('open')&&!!panel.querySelector('.fx72-sum')&&!panel.querySelector('.fx72-list');

    /* === 农场页睡觉：牵引 UI 跟新的一天走 === */
    var farm=document.querySelector('.tab[data-tab="farm"]');if(farm)farm.click();
    state.day=9;w._fx71Visit={last:8,streak:2,best:2};
    var d0=UI76.diagnostics().dayRefreshes;
    Hooks.fire('newDay',{day:9});
    R.d_refresh=UI76.diagnostics().dayRefreshes-d0;
    R.d_streak=(mood.querySelector('.fx71-streak')||{}).textContent||'';
    R.d_visit=w._fx71Visit.streak;

    R.diag=FX76.diagnostics();R.uiDiag=UI76.diagnostics();
    R.pomoStill=typeof pomoTick==='function'&&typeof startTimer==='function';
    return R;
  })()`);

  if (out.fatal) ok('fatal', false, out.fatal);
  else {
    ok('A.version', out.version==='7.6.0', out.version); /* BUMP-KEEP 历史层版本锁，勿随版本升级 */
    ok('A.oldVersionKept', out.oldVersion==='7.5.0', out.oldVersion); /* BUMP-KEEP 历史层版本锁，勿随版本升级 */
    ok('A.initFx', out.initFx===true);
    ok('A.initUi', out.initUi===true);
    ok('hard.collect', out.collectTotal===294, out.collectTotal);
    ok('A.wraps', out.wrapCan&&out.wrapSwitch&&out.wrapMood&&out.wrapPanel&&out.keep75,
      {can:out.wrapCan,sw:out.wrapSwitch,mood:out.wrapMood,panel:out.wrapPanel,keep75:out.keep75});

    ok('M1.switchButton', out.c1_button===true);
    ok('M1.switchWorks', out.c1_before!==out.c1_after && out.c1_after==='npc', out.c1_before+'->'+out.c1_after);
    ok('M1.pickWritten', out.c1_pick==='npc', out.c1_pick);
    ok('M1.stageSynced', String(out.c1_stageName||'').length>0, out.c1_stageName);

    ok('M2.eggCanSwitch', out.c2_eggCanSwitch===true);
    ok('M2.eggButton', out.c2_eggButton===true);
    ok('M2.cyclesThree', out.c2_seq==='diva,npc,egg', out.c2_seq);

    ok('M3.singleNoSwitch', out.c3_singleCan===false && out.c3_singleSwitch===null,
      {can:out.c3_singleCan,sw:out.c3_singleSwitch});

    ok('F1.festivalLine', String(out.f_fest||'').indexOf('布条')>=0, out.f_fest);
    ok('F1.priority', String(out.f_fest||'').indexOf('太阳正好')<0, out.f_fest);
    ok('F1.allFestivals', out.f_allFest===true, out.f_allFest);
    ok('F1.noDeadSeasonKeys', out.f_noDeadKey===true, out.f_noDeadKey);

    ok('F2.fogLine', String(out.w_fog||'').indexOf('雾')>=0, out.w_fog);
    ok('F2.notGeneric', out.w_generic===false, out.w_fog);
    ok('F2.allWeather', out.w_all===true, out.w_all);

    ok('P1.openCleared', out.p_openCleared===true);
    ok('P1.emptyHidden', out.p_empty===true);
    ok('P2.nextFolded', out.p_folded===true, out.p_folded);

    ok('D1.dayRefreshed', out.d_refresh===1, out.d_refresh);
    ok('D1.streakCurrent', String(out.d_streak||'').indexOf('第 3 天')>=0, out.d_streak);
    ok('D1.visitCurrent', out.d_visit===3, out.d_visit);

    ok('diag.fxNoErrors', out.diag.errors===0, out.diag);
    ok('diag.uiNoErrors', out.uiDiag.errors===0, out.uiDiag);
    ok('old.pomoIntact', out.pomoStill===true);
  }
  ok('Z.consoleErrors', consoleErrors.length===0, consoleErrors.slice(0,3));
  const pass = RESULTS.filter(r=>r.pass).length, fail = RESULTS.length-pass;
  RESULTS.forEach(r => console.log((r.pass?'PASS':'FAIL')+' '+r.name+(r.pass?'':' :: '+JSON.stringify(r.extra))));
  console.log('TOTAL='+RESULTS.length+' PASS='+pass+' FAIL='+fail+' CONSOLE_ERRORS='+consoleErrors.length);
  app.exit(fail?1:0);
}).catch(e => { console.log('TOTAL=1 PASS=0 FAIL=1 FATAL='+e.stack); app.exit(1); });
